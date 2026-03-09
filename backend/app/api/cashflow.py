"""
Cash management API endpoints.

Provides cash status, raise/invest previews, and cash flow event management
for portfolio cash management.
"""

import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from app.db.database import get_db
from app.models.base import (
    Portfolio,
    CashFlowEvent,
    FlowType,
    Frequency,
    CashFlowStatus,
)
from app.cashflow.engine import (
    check_cash_status,
    generate_cash_raise_trades,
    generate_cash_invest_trades,
)
from app.schemas.cashflow import (
    CashStatus,
    CashRaiseRequest,
    CashInvestRequest,
    CashTradePreview,
    CashFlowEventCreate,
    CashFlowEventResponse,
)

router = APIRouter(prefix="/api/portfolios", tags=["cashflow"])


def _get_portfolio(portfolio_id: uuid.UUID, db: Session) -> Portfolio:
    """Load a portfolio or 404."""
    portfolio = db.query(Portfolio).filter(Portfolio.id == portfolio_id).first()
    if not portfolio:
        raise HTTPException(status_code=404, detail="Portfolio not found")
    return portfolio


def _get_portfolio_with_deps(portfolio_id: uuid.UUID, db: Session) -> Portfolio:
    """Load a portfolio with holdings and target allocations, or 404."""
    portfolio = (
        db.query(Portfolio)
        .options(
            joinedload(Portfolio.holdings),
            joinedload(Portfolio.target_allocations),
        )
        .filter(Portfolio.id == portfolio_id)
        .first()
    )
    if not portfolio:
        raise HTTPException(status_code=404, detail="Portfolio not found")
    return portfolio


# ─── GET /{id}/cash/status ────────────────────────────────────────────────────


@router.get("/{portfolio_id}/cash/status", response_model=CashStatus)
def cash_status(
    portfolio_id: uuid.UUID,
    db: Session = Depends(get_db),
):
    """
    Return the current cash position vs target bands.

    Shows cash balance, current cash percentage, target percentage,
    min/max bands, status indicator, and shortfall/excess amount.
    """
    portfolio = _get_portfolio(portfolio_id, db)
    result = check_cash_status(portfolio)

    return CashStatus(
        portfolio_id=str(portfolio_id),
        **result,
    )


# ─── POST /{id}/cash/raise ───────────────────────────────────────────────────


@router.post("/{portfolio_id}/cash/raise", response_model=CashTradePreview)
def cash_raise(
    portfolio_id: uuid.UUID,
    payload: CashRaiseRequest,
    db: Session = Depends(get_db),
):
    """
    Preview sell trades to raise a specified cash amount.

    Prioritizes selling positions with losses (tax benefit), then overweight
    positions, then positions with the smallest tax impact.
    """
    if payload.amount <= 0:
        raise HTTPException(status_code=400, detail="Amount must be positive.")

    portfolio = _get_portfolio_with_deps(portfolio_id, db)
    total_value = float(portfolio.total_value or 0)

    if total_value <= 0:
        raise HTTPException(status_code=400, detail="Portfolio has no value.")

    if not portfolio.holdings:
        raise HTTPException(status_code=400, detail="Portfolio has no holdings to sell.")

    trades = generate_cash_raise_trades(
        holdings=portfolio.holdings,
        amount=payload.amount,
        total_value=total_value,
    )

    if not trades:
        raise HTTPException(
            status_code=400,
            detail="Could not generate sell trades. Holdings may be locked or below minimum trade size.",
        )

    total_amount = sum(t["total_value"] for t in trades)
    estimated_tax_impact = sum(t.get("tax_impact", 0) for t in trades)

    return CashTradePreview(
        trades=trades,
        total_amount=round(total_amount, 2),
        estimated_tax_impact=round(estimated_tax_impact, 2),
    )


# ─── POST /{id}/cash/invest ──────────────────────────────────────────────────


@router.post("/{portfolio_id}/cash/invest", response_model=CashTradePreview)
def cash_invest(
    portfolio_id: uuid.UUID,
    payload: CashInvestRequest,
    db: Session = Depends(get_db),
):
    """
    Preview buy trades to invest excess cash toward target allocation.

    Distributes cash to the most underweight asset classes first.
    """
    if payload.amount <= 0:
        raise HTTPException(status_code=400, detail="Amount must be positive.")

    portfolio = _get_portfolio_with_deps(portfolio_id, db)
    total_value = float(portfolio.total_value or 0)
    cash_balance = float(portfolio.cash_balance or 0)

    if payload.amount > cash_balance:
        raise HTTPException(
            status_code=400,
            detail=f"Requested amount ${payload.amount:,.2f} exceeds "
                   f"available cash ${cash_balance:,.2f}.",
        )

    if not portfolio.holdings:
        raise HTTPException(status_code=400, detail="Portfolio has no holdings to invest into.")

    if not portfolio.target_allocations:
        raise HTTPException(
            status_code=400,
            detail="Portfolio has no target allocations. Set targets before investing.",
        )

    trades = generate_cash_invest_trades(
        holdings=portfolio.holdings,
        amount=payload.amount,
        target_allocations=portfolio.target_allocations,
        total_value=total_value,
    )

    if not trades:
        raise HTTPException(
            status_code=400,
            detail="Could not generate buy trades. Portfolio may already be at target allocation.",
        )

    total_amount = sum(t["total_value"] for t in trades)

    return CashTradePreview(
        trades=trades,
        total_amount=round(total_amount, 2),
        estimated_tax_impact=0.0,  # Buys have no tax impact
    )


# ─── GET /{id}/cash/flows ────────────────────────────────────────────────────


@router.get("/{portfolio_id}/cash/flows", response_model=list[CashFlowEventResponse])
def list_cash_flows(
    portfolio_id: uuid.UUID,
    db: Session = Depends(get_db),
):
    """List all scheduled and executed cash flow events for a portfolio."""
    portfolio = _get_portfolio(portfolio_id, db)

    events = (
        db.query(CashFlowEvent)
        .filter(CashFlowEvent.portfolio_id == portfolio_id)
        .order_by(CashFlowEvent.created_at.desc())
        .all()
    )

    return [CashFlowEventResponse.model_validate(e) for e in events]


# ─── POST /{id}/cash/flows ───────────────────────────────────────────────────


@router.post("/{portfolio_id}/cash/flows", response_model=CashFlowEventResponse, status_code=201)
def create_cash_flow(
    portfolio_id: uuid.UUID,
    payload: CashFlowEventCreate,
    db: Session = Depends(get_db),
):
    """
    Create a new cash flow event (distribution or contribution).

    Validates flow_type and frequency against allowed enum values.
    """
    portfolio = _get_portfolio(portfolio_id, db)

    # Validate flow_type
    try:
        flow_type = FlowType(payload.flow_type)
    except ValueError:
        valid = [ft.value for ft in FlowType]
        raise HTTPException(
            status_code=400,
            detail=f"Invalid flow_type '{payload.flow_type}'. Must be one of: {valid}",
        )

    # Validate frequency
    try:
        frequency = Frequency(payload.frequency)
    except ValueError:
        valid = [f.value for f in Frequency]
        raise HTTPException(
            status_code=400,
            detail=f"Invalid frequency '{payload.frequency}'. Must be one of: {valid}",
        )

    if payload.amount <= 0:
        raise HTTPException(status_code=400, detail="Amount must be positive.")

    event = CashFlowEvent(
        id=uuid.uuid4(),
        portfolio_id=portfolio_id,
        flow_type=flow_type,
        amount=payload.amount,
        frequency=frequency,
        next_date=payload.next_date,
        is_recurring=payload.is_recurring,
        status=CashFlowStatus.scheduled,
    )
    db.add(event)
    db.commit()
    db.refresh(event)

    return CashFlowEventResponse.model_validate(event)
