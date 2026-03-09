import uuid
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.base import Client, ClientStatus, EntityType, ClientType, ActivityLog, Document
from app.schemas.clients import (
    ClientCreate,
    ClientUpdate,
    ClientResponse,
    ClientListResponse,
)
from app.schemas.common import ActivityLogResponse, DocumentResponse

router = APIRouter(prefix="/api/clients", tags=["clients"])


@router.get("/", response_model=ClientListResponse)
def list_clients(
    q: Optional[str] = Query(None, description="Search first_name, last_name, company_name"),
    entity_type: Optional[str] = Query(None),
    client_type: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    query = db.query(Client)

    # Exclude archived by default unless explicitly requested
    if status:
        query = query.filter(Client.status == status)
    else:
        query = query.filter(Client.status != ClientStatus.archived)

    if q:
        search = f"%{q}%"
        query = query.filter(
            or_(
                Client.first_name.ilike(search),
                Client.last_name.ilike(search),
                Client.company_name.ilike(search),
            )
        )

    if entity_type:
        query = query.filter(Client.entity_type == entity_type)

    if client_type:
        query = query.filter(Client.client_type == client_type)

    total = query.count()
    items = (
        query.order_by(Client.last_name, Client.first_name)
        .offset((page - 1) * per_page)
        .limit(per_page)
        .all()
    )

    return ClientListResponse(
        items=[ClientResponse.model_validate(c) for c in items],
        total=total,
        page=page,
        per_page=per_page,
    )


@router.get("/{client_id}", response_model=ClientResponse)
def get_client(client_id: uuid.UUID, db: Session = Depends(get_db)):
    client = db.query(Client).filter(Client.id == client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return ClientResponse.model_validate(client)


@router.post("/", response_model=ClientResponse, status_code=201)
def create_client(payload: ClientCreate, db: Session = Depends(get_db)):
    client = Client(
        id=uuid.uuid4(),
        first_name=payload.first_name,
        last_name=payload.last_name,
        email=payload.email,
        phone=payload.phone,
        company_name=payload.company_name,
        entity_type=EntityType(payload.entity_type),
        client_type=ClientType(payload.client_type),
        status=ClientStatus.active,
        address_line1=payload.address_line1,
        city=payload.city,
        state=payload.state,
        zip=payload.zip,
        notes=payload.notes,
        tags=payload.tags,
    )
    db.add(client)
    db.commit()
    db.refresh(client)
    return ClientResponse.model_validate(client)


@router.put("/{client_id}", response_model=ClientResponse)
def update_client(
    client_id: uuid.UUID,
    payload: ClientUpdate,
    db: Session = Depends(get_db),
):
    client = db.query(Client).filter(Client.id == client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if field == "entity_type" and value is not None:
            value = EntityType(value)
        elif field == "client_type" and value is not None:
            value = ClientType(value)
        elif field == "status" and value is not None:
            value = ClientStatus(value)
        setattr(client, field, value)

    db.commit()
    db.refresh(client)
    return ClientResponse.model_validate(client)


@router.delete("/{client_id}", status_code=204)
def delete_client(client_id: uuid.UUID, db: Session = Depends(get_db)):
    client = db.query(Client).filter(Client.id == client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    client.status = ClientStatus.archived
    db.commit()
    return None


@router.get("/{client_id}/activities", response_model=list[ActivityLogResponse])
def list_client_activities(
    client_id: uuid.UUID,
    db: Session = Depends(get_db),
):
    client = db.query(Client).filter(Client.id == client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    logs = (
        db.query(ActivityLog)
        .filter(ActivityLog.client_id == client_id)
        .order_by(ActivityLog.created_at.desc())
        .limit(50)
        .all()
    )
    return [ActivityLogResponse.model_validate(log) for log in logs]


@router.get("/{client_id}/documents", response_model=list[DocumentResponse])
def list_client_documents(
    client_id: uuid.UUID,
    db: Session = Depends(get_db),
):
    client = db.query(Client).filter(Client.id == client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    docs = (
        db.query(Document)
        .filter(Document.client_id == client_id)
        .order_by(Document.created_at.desc())
        .all()
    )
    return [DocumentResponse.model_validate(doc) for doc in docs]
