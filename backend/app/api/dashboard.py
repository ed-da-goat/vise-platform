from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.db.database import get_db
from app.models.base import Client, ClientStatus, Portfolio, Proposal, ActivityLog
from app.schemas.common import DashboardStats, ActivityLogResponse

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/stats", response_model=DashboardStats)
def get_dashboard_stats(db: Session = Depends(get_db)):
    total_clients = (
        db.query(func.count(Client.id))
        .filter(Client.status == ClientStatus.active)
        .scalar()
    ) or 0

    total_aum = (
        db.query(func.coalesce(func.sum(Client.total_aum), 0))
        .filter(Client.status == ClientStatus.active)
        .scalar()
    ) or 0.0

    total_portfolios = db.query(func.count(Portfolio.id)).scalar() or 0
    total_proposals = db.query(func.count(Proposal.id)).scalar() or 0

    return DashboardStats(
        total_clients=total_clients,
        total_aum=float(total_aum),
        total_portfolios=total_portfolios,
        total_proposals=total_proposals,
    )


@router.get("/activity", response_model=list[ActivityLogResponse])
def get_recent_activity(db: Session = Depends(get_db)):
    logs = (
        db.query(ActivityLog)
        .options(joinedload(ActivityLog.user))
        .order_by(ActivityLog.created_at.desc())
        .limit(30)
        .all()
    )
    return [ActivityLogResponse.model_validate(log) for log in logs]
