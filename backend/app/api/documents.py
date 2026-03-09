import os
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.base import Document, DocType, Client
from app.schemas.common import DocumentResponse

router = APIRouter(prefix="/api/documents", tags=["documents"])

UPLOAD_DIR = Path(__file__).resolve().parent.parent.parent / "uploads"


@router.post("/upload", response_model=DocumentResponse, status_code=201)
async def upload_document(
    file: UploadFile = File(...),
    client_id: uuid.UUID = Form(...),
    doc_type: str = Form("other"),
    db: Session = Depends(get_db),
):
    # Verify client exists
    client = db.query(Client).filter(Client.id == client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    # Ensure upload directory exists
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

    # Generate unique filename to avoid collisions
    file_ext = os.path.splitext(file.filename or "")[1]
    stored_name = f"{uuid.uuid4()}{file_ext}"
    file_path = UPLOAD_DIR / stored_name

    # Write file
    contents = await file.read()
    with open(file_path, "wb") as f:
        f.write(contents)

    doc = Document(
        id=uuid.uuid4(),
        client_id=client_id,
        doc_type=DocType(doc_type),
        filename=file.filename or stored_name,
        file_path=str(file_path),
        file_type=file.content_type,
        file_size=len(contents),
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)

    return DocumentResponse.model_validate(doc)


@router.get("/{document_id}", response_model=DocumentResponse)
def get_document(document_id: uuid.UUID, db: Session = Depends(get_db)):
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    return DocumentResponse.model_validate(doc)
