import uuid

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.base import Workflow, WorkflowRun, TriggerType, WorkflowRunStatus
from app.schemas.workflows import (
    WorkflowCreate,
    WorkflowUpdate,
    WorkflowResponse,
    WorkflowRunResponse,
)
from app.services.workflow_engine import execute_workflow

router = APIRouter(prefix="/api/workflows", tags=["workflows"])


@router.get("/", response_model=list[WorkflowResponse])
def list_workflows(db: Session = Depends(get_db)):
    workflows = (
        db.query(Workflow)
        .order_by(Workflow.created_at.desc())
        .all()
    )
    return [WorkflowResponse.model_validate(w) for w in workflows]


@router.get("/runs/recent", response_model=list[WorkflowRunResponse])
def list_recent_runs(
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    runs = (
        db.query(WorkflowRun)
        .order_by(WorkflowRun.started_at.desc())
        .limit(limit)
        .all()
    )
    return [WorkflowRunResponse.model_validate(r) for r in runs]


@router.get("/{workflow_id}", response_model=WorkflowResponse)
def get_workflow(workflow_id: uuid.UUID, db: Session = Depends(get_db)):
    workflow = db.query(Workflow).filter(Workflow.id == workflow_id).first()
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")
    return WorkflowResponse.model_validate(workflow)


@router.post("/", response_model=WorkflowResponse, status_code=201)
def create_workflow(payload: WorkflowCreate, db: Session = Depends(get_db)):
    workflow = Workflow(
        id=uuid.uuid4(),
        name=payload.name,
        description=payload.description,
        trigger_type=TriggerType(payload.trigger_type),
        trigger_config=payload.trigger_config,
        steps=[s.model_dump() for s in payload.steps],
        is_active=True,
    )
    db.add(workflow)
    db.commit()
    db.refresh(workflow)
    return WorkflowResponse.model_validate(workflow)


@router.put("/{workflow_id}", response_model=WorkflowResponse)
def update_workflow(
    workflow_id: uuid.UUID,
    payload: WorkflowUpdate,
    db: Session = Depends(get_db),
):
    workflow = db.query(Workflow).filter(Workflow.id == workflow_id).first()
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")

    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if field == "trigger_type" and value is not None:
            value = TriggerType(value)
        elif field == "steps" and value is not None:
            value = [s if isinstance(s, dict) else s.model_dump() for s in value]
        setattr(workflow, field, value)

    db.commit()
    db.refresh(workflow)
    return WorkflowResponse.model_validate(workflow)


@router.delete("/{workflow_id}", status_code=204)
def delete_workflow(workflow_id: uuid.UUID, db: Session = Depends(get_db)):
    workflow = db.query(Workflow).filter(Workflow.id == workflow_id).first()
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")

    workflow.is_active = False
    db.commit()
    return None


@router.post("/{workflow_id}/run")
def run_workflow(workflow_id: uuid.UUID, db: Session = Depends(get_db)):
    workflow = db.query(Workflow).filter(Workflow.id == workflow_id).first()
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")

    result = execute_workflow(str(workflow_id), db)
    return result


@router.get("/{workflow_id}/runs", response_model=list[WorkflowRunResponse])
def list_workflow_runs(
    workflow_id: uuid.UUID,
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    workflow = db.query(Workflow).filter(Workflow.id == workflow_id).first()
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")

    runs = (
        db.query(WorkflowRun)
        .filter(WorkflowRun.workflow_id == workflow_id)
        .order_by(WorkflowRun.started_at.desc())
        .limit(limit)
        .all()
    )
    return [WorkflowRunResponse.model_validate(r) for r in runs]
