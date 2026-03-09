"""
Tax-Loss Harvesting API endpoints.

Provides TLH scanning, harvesting, summary, and wash sale tracking
for portfolio tax management.
"""

import uuid
from datetime import date, datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import extract

from app.db.database import get_db
from app.models.base import (
    Portfolio,
    Holding,
    Trade,
    TLHWashSaleWindow,
    TLHEvent,
    TLHReplacementPair,
    TradeTypeEnum,
    TradeReason,
    TradeStatus,
)
from app.rebalancer.tlh import (
    scan_tlh_opportunities,
    find_replacement,
    check_wash_sale,
    execute_tlh,
    calculate_tax_savings,
)
from app.schemas.tlh import (
    TLHOpportunity,
    TLHScanResult,
    TLHExecuteRequest,
    TLHExecuteResult,
    TLHSummary,
    WashSaleWindow,
)

router = APIRouter(prefix="/api/portfolios", tags=["tlh"])


def _get_portfolio_with_holdings(portfolio_id: uuid.UUID, db: Session) -> Portfolio:
    """Load a portfolio with holdings, or 404."""
    portfolio = (
        db.query(Portfolio)
        .options(joinedload(Portfolio.holdings))
        .filter(Portfolio.id == portfolio_id)
        .first()
    )
    if not portfolio:
        raise HTTPException(status_code=404, detail="Portfolio not found")
    return portfolio


def _get_active_wash_windows(portfolio_id: uuid.UUID, db: Session) -> list[TLHWashSaleWindow]:
    """Return active wash sale windows for the portfolio."""
    today = date.today()
    return (
        db.query(TLHWashSaleWindow)
        .filter(
            TLHWashSaleWindow.portfolio_id == portfolio_id,
            TLHWashSaleWindow.window_end >= today,
        )
        .all()
    )


def _get_db_replacement_pairs(db: Session) -> list[TLHReplacementPair]:
    """Load all active TLH replacement pairs from the database."""
    return (
        db.query(TLHReplacementPair)
        .filter(TLHReplacementPair.is_active == True)  # noqa: E712
        .all()
    )


# ─── GET /{id}/tlh/scan ──────────────────────────────────────────────────────


@router.get("/{portfolio_id}/tlh/scan", response_model=TLHScanResult)
def tlh_scan(
    portfolio_id: uuid.UUID,
    threshold: float = 100.0,
    db: Session = Depends(get_db),
):
    """
    Scan portfolio for tax-loss harvesting opportunities.

    Returns holdings with unrealized losses exceeding the threshold,
    along with suggested replacement securities.
    """
    portfolio = _get_portfolio_with_holdings(portfolio_id, db)

    # Get active wash sale windows to exclude recently sold tickers
    wash_windows = _get_active_wash_windows(portfolio_id, db)
    db_pairs = _get_db_replacement_pairs(db)

    # Scan for opportunities
    raw_opportunities = scan_tlh_opportunities(
        holdings=portfolio.holdings,
        threshold=threshold,
    )

    # Enrich with replacement info and filter out wash-sale-blocked tickers
    opportunities: list[TLHOpportunity] = []
    total_harvestable = 0.0
    total_savings = 0.0

    for opp in raw_opportunities:
        ticker = opp["ticker"]

        # Check if this ticker's replacement is blocked by wash sale
        replacement = find_replacement(
            ticker=ticker,
            asset_class=opp["asset_class"],
            db_pairs=db_pairs,
        )

        # If replacement is blocked by wash sale, still show but note it
        replacement_ticker = None
        replacement_name = None
        if replacement:
            is_blocked = check_wash_sale(
                ticker=replacement["replacement_ticker"],
                portfolio_id=str(portfolio_id),
                wash_windows=wash_windows,
            )
            if not is_blocked:
                replacement_ticker = replacement["replacement_ticker"]
                replacement_name = replacement["replacement_name"]

        abs_loss = abs(opp["unrealized_loss"])
        total_harvestable += abs_loss
        total_savings += opp["potential_tax_savings"]

        opportunities.append(
            TLHOpportunity(
                holding_id=opp["holding_id"],
                ticker=ticker,
                security_name=opp["security_name"],
                asset_class=opp["asset_class"],
                market_value=opp["market_value"],
                cost_basis=opp["cost_basis"],
                unrealized_loss=opp["unrealized_loss"],
                holding_period=opp["holding_period"],
                potential_tax_savings=opp["potential_tax_savings"],
                replacement_ticker=replacement_ticker,
                replacement_name=replacement_name,
            )
        )

    return TLHScanResult(
        portfolio_id=str(portfolio_id),
        opportunities=opportunities,
        total_harvestable=round(total_harvestable, 2),
        estimated_total_savings=round(total_savings, 2),
    )


# ─── POST /{id}/tlh/harvest ──────────────────────────────────────────────────


@router.post("/{portfolio_id}/tlh/harvest", response_model=TLHExecuteResult)
def tlh_harvest(
    portfolio_id: uuid.UUID,
    payload: TLHExecuteRequest,
    db: Session = Depends(get_db),
):
    """
    Execute tax-loss harvesting for a specific holding.

    Sells the loss position, buys the replacement, creates a wash sale window,
    and records a TLHEvent.
    """
    portfolio = _get_portfolio_with_holdings(portfolio_id, db)

    # Find the holding
    holding = (
        db.query(Holding)
        .filter(
            Holding.id == uuid.UUID(payload.holding_id),
            Holding.portfolio_id == portfolio_id,
        )
        .first()
    )
    if not holding:
        raise HTTPException(status_code=404, detail="Holding not found in this portfolio")

    # Verify the holding has a loss
    unrealized_gl = float(holding.unrealized_gain_loss or 0)
    cost_basis = float(holding.cost_basis or 0)
    market_value = float(holding.market_value or 0)

    if unrealized_gl == 0 and cost_basis > 0:
        unrealized_gl = market_value - cost_basis

    if unrealized_gl >= 0:
        raise HTTPException(
            status_code=400,
            detail="Holding does not have an unrealized loss to harvest.",
        )

    # Check wash sale on the ticker being sold
    wash_windows = _get_active_wash_windows(portfolio_id, db)
    if check_wash_sale(holding.ticker, str(portfolio_id), wash_windows):
        raise HTTPException(
            status_code=400,
            detail=f"Ticker {holding.ticker} is within a wash sale window. Cannot harvest.",
        )

    # Find replacement
    db_pairs = _get_db_replacement_pairs(db)

    asset_class_str = (
        str(holding.asset_class.value) if hasattr(holding.asset_class, "value")
        else str(holding.asset_class)
    )

    if payload.replacement_ticker:
        replacement_info = {
            "replacement_ticker": payload.replacement_ticker,
            "replacement_name": f"{payload.replacement_ticker} (user-selected)",
        }
    else:
        replacement_info = find_replacement(
            ticker=holding.ticker,
            asset_class=asset_class_str,
            db_pairs=db_pairs,
        )
        if not replacement_info:
            raise HTTPException(
                status_code=400,
                detail=f"No replacement security found for {holding.ticker}. "
                       "Specify a replacement_ticker manually.",
            )

    # Check wash sale on the replacement ticker
    if check_wash_sale(
        replacement_info["replacement_ticker"],
        str(portfolio_id),
        wash_windows,
    ):
        raise HTTPException(
            status_code=400,
            detail=f"Replacement ticker {replacement_info['replacement_ticker']} "
                   "is within a wash sale window.",
        )

    # Generate trades
    result = execute_tlh(holding, replacement_info)

    now = datetime.now(timezone.utc)
    today = date.today()
    wash_end = today + timedelta(days=30)

    # Create sell trade
    sell_trade = Trade(
        id=uuid.uuid4(),
        portfolio_id=portfolio_id,
        holding_id=holding.id,
        trade_type=TradeTypeEnum.sell,
        ticker=holding.ticker,
        security_name=holding.security_name,
        quantity=holding.quantity,
        price=holding.price,
        total_value=holding.market_value,
        reason=TradeReason.tlh,
        realized_gain_loss=unrealized_gl,
        tax_impact=result["tax_savings"],
        status=TradeStatus.executed,
        executed_at=now,
    )
    db.add(sell_trade)

    # Create buy trade for replacement
    buy_trade = Trade(
        id=uuid.uuid4(),
        portfolio_id=portfolio_id,
        holding_id=None,
        trade_type=TradeTypeEnum.buy,
        ticker=replacement_info["replacement_ticker"],
        security_name=replacement_info["replacement_name"],
        quantity=holding.quantity,
        price=holding.price,
        total_value=holding.market_value,
        reason=TradeReason.tlh,
        replacement_for=sell_trade.id,
        status=TradeStatus.executed,
        executed_at=now,
    )
    db.add(buy_trade)

    # Create wash sale window for the sold ticker
    wash_window = TLHWashSaleWindow(
        id=uuid.uuid4(),
        portfolio_id=portfolio_id,
        ticker=holding.ticker,
        sold_date=today,
        window_end=wash_end,
        replacement_ticker=replacement_info["replacement_ticker"],
        trade_id=sell_trade.id,
    )
    db.add(wash_window)

    # Record TLH event
    abs_loss = abs(unrealized_gl)
    tlh_event = TLHEvent(
        id=uuid.uuid4(),
        portfolio_id=portfolio_id,
        losses_harvested=abs_loss,
        estimated_tax_savings=result["tax_savings"],
        positions_harvested=1,
        replacement_positions=1,
    )
    db.add(tlh_event)

    # Update the holding: replace ticker with replacement, reset cost basis
    holding.ticker = replacement_info["replacement_ticker"]
    holding.security_name = replacement_info["replacement_name"]
    holding.cost_basis = holding.market_value  # New cost basis = current market value
    holding.unrealized_gain_loss = 0
    holding.purchase_date = today

    db.commit()

    return TLHExecuteResult(
        sell_trade=result["sell_trade"],
        buy_trade=result["buy_trade"],
        loss_harvested=result["loss_harvested"],
        tax_savings=result["tax_savings"],
        wash_window_end=result["wash_window_end"],
    )


# ─── GET /{id}/tlh/summary ───────────────────────────────────────────────────


@router.get("/{portfolio_id}/tlh/summary", response_model=TLHSummary)
def tlh_summary(
    portfolio_id: uuid.UUID,
    db: Session = Depends(get_db),
):
    """
    Year-to-date TLH summary for a portfolio.

    Returns total losses harvested, estimated tax savings,
    number of positions harvested, and recent harvest events.
    """
    portfolio = db.query(Portfolio).filter(Portfolio.id == portfolio_id).first()
    if not portfolio:
        raise HTTPException(status_code=404, detail="Portfolio not found")

    current_year = date.today().year

    # Query TLH events for current year
    ytd_events = (
        db.query(TLHEvent)
        .filter(
            TLHEvent.portfolio_id == portfolio_id,
            extract("year", TLHEvent.created_at) == current_year,
        )
        .order_by(TLHEvent.created_at.desc())
        .all()
    )

    total_harvested = sum(float(e.losses_harvested or 0) for e in ytd_events)
    total_savings = sum(float(e.estimated_tax_savings or 0) for e in ytd_events)
    total_positions = sum(int(e.positions_harvested or 0) for e in ytd_events)

    recent = []
    for e in ytd_events[:10]:  # Last 10 events
        recent.append({
            "id": str(e.id),
            "losses_harvested": float(e.losses_harvested or 0),
            "estimated_tax_savings": float(e.estimated_tax_savings or 0),
            "positions_harvested": int(e.positions_harvested or 0),
            "created_at": e.created_at.isoformat() if e.created_at else None,
        })

    return TLHSummary(
        portfolio_id=str(portfolio_id),
        total_harvested_ytd=round(total_harvested, 2),
        estimated_savings_ytd=round(total_savings, 2),
        positions_harvested=total_positions,
        recent_harvests=recent,
    )


# ─── GET /{id}/tlh/wash-sales ────────────────────────────────────────────────


@router.get("/{portfolio_id}/tlh/wash-sales", response_model=list[WashSaleWindow])
def tlh_wash_sales(
    portfolio_id: uuid.UUID,
    active_only: bool = True,
    db: Session = Depends(get_db),
):
    """
    List wash sale windows for a portfolio.

    By default, returns only active (not yet expired) windows.
    Set active_only=False to include expired windows.
    """
    portfolio = db.query(Portfolio).filter(Portfolio.id == portfolio_id).first()
    if not portfolio:
        raise HTTPException(status_code=404, detail="Portfolio not found")

    query = db.query(TLHWashSaleWindow).filter(
        TLHWashSaleWindow.portfolio_id == portfolio_id,
    )

    if active_only:
        query = query.filter(TLHWashSaleWindow.window_end >= date.today())

    windows = query.order_by(TLHWashSaleWindow.window_end.desc()).all()

    return [WashSaleWindow.model_validate(w) for w in windows]
