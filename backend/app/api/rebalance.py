"""
Rebalance API endpoints.

Provides drift analysis, rebalance preview, execution, and history
for portfolio rebalancing.
"""

import uuid
from datetime import date, datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from app.db.database import get_db
from app.models.base import (
    Portfolio,
    Holding,
    TargetAllocation,
    Trade,
    RebalanceEvent,
    TLHWashSaleWindow,
    TradeTypeEnum,
    TradeReason,
    TradeStatus,
    RebalanceTrigger,
    AssetClass,
)
from app.rebalancer.drift import calculate_drift, calculate_portfolio_drift_score
from app.rebalancer.engine import generate_rebalance_trades, calculate_total_turnover
from app.schemas.rebalance import (
    DriftResult,
    TradePreview,
    RebalancePreview,
    ExecuteRequest,
    RebalanceEventResponse,
    DriftResponse,
)

router = APIRouter(prefix="/api/portfolios", tags=["rebalance"])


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


def _get_active_wash_sale_tickers(portfolio_id: uuid.UUID, db: Session) -> list[str]:
    """Return tickers with active wash sale windows for the portfolio."""
    today = date.today()
    windows = (
        db.query(TLHWashSaleWindow)
        .filter(
            TLHWashSaleWindow.portfolio_id == portfolio_id,
            TLHWashSaleWindow.window_end >= today,
        )
        .all()
    )
    return [w.ticker for w in windows]


def _compute_drift(portfolio: Portfolio) -> tuple[list[dict], float]:
    """Compute drift results and score for a portfolio."""
    drift_results = calculate_drift(
        holdings=portfolio.holdings,
        target_allocations=portfolio.target_allocations,
    )
    drift_score = calculate_portfolio_drift_score(drift_results)
    return drift_results, drift_score


# ─── POST /{id}/rebalance/preview ──────────────────────────────────────────


@router.post("/{portfolio_id}/rebalance/preview", response_model=RebalancePreview)
def rebalance_preview(portfolio_id: uuid.UUID, db: Session = Depends(get_db)):
    """
    Compute drift and generate proposed trades WITHOUT executing.

    Returns a RebalancePreview with drift analysis, proposed trades, and turnover.
    """
    portfolio = _get_portfolio_with_deps(portfolio_id, db)

    if not portfolio.target_allocations:
        raise HTTPException(
            status_code=400,
            detail="Portfolio has no target allocations. Set targets before rebalancing.",
        )

    drift_results, drift_score = _compute_drift(portfolio)

    total_value = float(portfolio.total_value or 0)
    cash_balance = float(portfolio.cash_balance or 0)

    wash_sale_tickers = _get_active_wash_sale_tickers(portfolio_id, db)

    proposed_trades = generate_rebalance_trades(
        portfolio_id=str(portfolio_id),
        holdings=portfolio.holdings,
        target_allocations=portfolio.target_allocations,
        total_value=total_value,
        cash_balance=cash_balance,
        min_trade_size=100.0,
        wash_sale_tickers=wash_sale_tickers,
    )

    total_turnover = calculate_total_turnover(proposed_trades, total_value)

    return RebalancePreview(
        portfolio_id=str(portfolio_id),
        drift_results=[DriftResult(**d) for d in drift_results],
        proposed_trades=[TradePreview(**t) for t in proposed_trades],
        total_turnover=total_turnover,
        drift_score=drift_score,
    )


# ─── POST /{id}/rebalance/execute ─────────────────────────────────────────


@router.post("/{portfolio_id}/rebalance/execute", response_model=RebalanceEventResponse)
def rebalance_execute(
    portfolio_id: uuid.UUID,
    payload: ExecuteRequest,
    db: Session = Depends(get_db),
):
    """
    Execute a rebalance: create Trade records, update holdings, create RebalanceEvent.

    Accepts optional trade_indices to allow partial execution.
    If trade_indices is None, all proposed trades are executed.
    """
    portfolio = _get_portfolio_with_deps(portfolio_id, db)

    if not portfolio.target_allocations:
        raise HTTPException(
            status_code=400,
            detail="Portfolio has no target allocations.",
        )

    drift_results, _ = _compute_drift(portfolio)

    total_value = float(portfolio.total_value or 0)
    cash_balance = float(portfolio.cash_balance or 0)

    wash_sale_tickers = _get_active_wash_sale_tickers(portfolio_id, db)

    proposed_trades = generate_rebalance_trades(
        portfolio_id=str(portfolio_id),
        holdings=portfolio.holdings,
        target_allocations=portfolio.target_allocations,
        total_value=total_value,
        cash_balance=cash_balance,
        min_trade_size=100.0,
        wash_sale_tickers=wash_sale_tickers,
    )

    if not proposed_trades:
        raise HTTPException(status_code=400, detail="No trades to execute.")

    # Filter to selected trades if indices provided
    if payload.trade_indices is not None:
        selected = []
        for idx in payload.trade_indices:
            if 0 <= idx < len(proposed_trades):
                selected.append(proposed_trades[idx])
        trades_to_execute = selected
    else:
        trades_to_execute = proposed_trades

    if not trades_to_execute:
        raise HTTPException(status_code=400, detail="No valid trades selected.")

    # Validate trigger type
    try:
        trigger = RebalanceTrigger(payload.trigger_type)
    except ValueError:
        trigger = RebalanceTrigger.manual

    now = datetime.now(timezone.utc)
    turnover = calculate_total_turnover(trades_to_execute, total_value)

    # Create RebalanceEvent
    event = RebalanceEvent(
        id=uuid.uuid4(),
        portfolio_id=portfolio_id,
        trigger_type=trigger,
        pre_drift_summary={"drift_results": drift_results},
        trades_proposed=len(proposed_trades),
        trades_executed=len(trades_to_execute),
        total_turnover=turnover,
        status=TradeStatus.executed,
        executed_at=now,
    )
    db.add(event)

    # Create Trade records and update holdings
    holdings_map: dict[str, Holding] = {}
    for h in portfolio.holdings:
        if h.ticker:
            holdings_map[h.ticker.upper()] = h

    for t in trades_to_execute:
        trade_type = TradeTypeEnum(t["trade_type"])

        # Find the matching holding for linking
        holding = holdings_map.get(t["ticker"].upper())

        trade = Trade(
            id=uuid.uuid4(),
            portfolio_id=portfolio_id,
            holding_id=holding.id if holding else None,
            trade_type=trade_type,
            ticker=t["ticker"],
            security_name=t.get("security_name"),
            quantity=t["quantity"],
            price=t["price"],
            total_value=t["total_value"],
            reason=TradeReason.rebalance,
            status=TradeStatus.executed,
            executed_at=now,
        )
        db.add(trade)

        # Update holding quantities and market values
        if holding:
            current_qty = float(holding.quantity or 0)
            current_mv = float(holding.market_value or 0)

            if trade_type == TradeTypeEnum.sell:
                new_qty = max(current_qty - t["quantity"], 0)
                new_mv = max(current_mv - t["total_value"], 0)
            else:  # buy
                new_qty = current_qty + t["quantity"]
                new_mv = current_mv + t["total_value"]

            holding.quantity = new_qty
            holding.market_value = new_mv

    # Update portfolio cash balance
    sell_proceeds = sum(
        t["total_value"] for t in trades_to_execute if t["trade_type"] == "sell"
    )
    buy_costs = sum(
        t["total_value"] for t in trades_to_execute if t["trade_type"] == "buy"
    )
    new_cash = cash_balance + sell_proceeds - buy_costs
    portfolio.cash_balance = max(new_cash, 0)

    # Recalculate holding weight percentages
    new_total = sum(float(h.market_value or 0) for h in portfolio.holdings)
    if new_total > 0:
        for h in portfolio.holdings:
            h.weight_pct = round(float(h.market_value or 0) / new_total * 100, 4)

    db.commit()
    db.refresh(event)

    return RebalanceEventResponse.model_validate(event)


# ─── GET /{id}/rebalances ─────────────────────────────────────────────────


@router.get("/{portfolio_id}/rebalances", response_model=list[RebalanceEventResponse])
def list_rebalance_events(portfolio_id: uuid.UUID, db: Session = Depends(get_db)):
    """List rebalance history for a portfolio, most recent first."""
    portfolio = db.query(Portfolio).filter(Portfolio.id == portfolio_id).first()
    if not portfolio:
        raise HTTPException(status_code=404, detail="Portfolio not found")

    events = (
        db.query(RebalanceEvent)
        .filter(RebalanceEvent.portfolio_id == portfolio_id)
        .order_by(RebalanceEvent.created_at.desc())
        .all()
    )

    return [RebalanceEventResponse.model_validate(e) for e in events]


# ─── GET /{id}/drift ──────────────────────────────────────────────────────


@router.get("/{portfolio_id}/drift", response_model=DriftResponse)
def get_drift(portfolio_id: uuid.UUID, db: Session = Depends(get_db)):
    """Return drift analysis without generating trades."""
    portfolio = _get_portfolio_with_deps(portfolio_id, db)

    if not portfolio.target_allocations:
        raise HTTPException(
            status_code=400,
            detail="Portfolio has no target allocations.",
        )

    drift_results, drift_score = _compute_drift(portfolio)

    return DriftResponse(
        portfolio_id=str(portfolio_id),
        drift_results=[DriftResult(**d) for d in drift_results],
        drift_score=drift_score,
    )
