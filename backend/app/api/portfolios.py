import uuid
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload

from app.db.database import get_db
from app.models.base import (
    Portfolio,
    Holding,
    TargetAllocation,
    PortfolioType,
    PortfolioSource,
    PortfolioStatus,
    AssetClass,
    RiskProfile,
)
from app.schemas.portfolios import (
    PortfolioCreate,
    PortfolioUpdate,
    PortfolioResponse,
    PortfolioListResponse,
    HoldingCreate,
    HoldingResponse,
    ConstructionRequest,
    ConstructionResponse,
)
from app.portfolio.engine import generate_target_allocation

router = APIRouter(prefix="/api/portfolios", tags=["portfolios"])


@router.get("/", response_model=PortfolioListResponse)
def list_portfolios(
    client_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    portfolio_type: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    query = db.query(Portfolio).options(joinedload(Portfolio.holdings))

    if client_id:
        query = query.filter(Portfolio.client_id == client_id)

    if status:
        query = query.filter(Portfolio.status == status)

    if portfolio_type:
        query = query.filter(Portfolio.portfolio_type == portfolio_type)

    total = query.count()
    items = (
        query.order_by(Portfolio.created_at.desc())
        .offset((page - 1) * per_page)
        .limit(per_page)
        .all()
    )

    # Deduplicate due to joinedload producing repeated rows in count
    seen = set()
    unique_items = []
    for item in items:
        if item.id not in seen:
            seen.add(item.id)
            unique_items.append(item)

    return PortfolioListResponse(
        items=[PortfolioResponse.model_validate(p) for p in unique_items],
        total=total,
    )


@router.get("/{portfolio_id}", response_model=PortfolioResponse)
def get_portfolio(portfolio_id: uuid.UUID, db: Session = Depends(get_db)):
    portfolio = (
        db.query(Portfolio)
        .options(joinedload(Portfolio.holdings))
        .filter(Portfolio.id == portfolio_id)
        .first()
    )
    if not portfolio:
        raise HTTPException(status_code=404, detail="Portfolio not found")
    return PortfolioResponse.model_validate(portfolio)


@router.post("/", response_model=PortfolioResponse, status_code=201)
def create_portfolio(payload: PortfolioCreate, db: Session = Depends(get_db)):
    portfolio = Portfolio(
        id=uuid.uuid4(),
        name=payload.name,
        portfolio_type=PortfolioType(payload.portfolio_type) if payload.portfolio_type else PortfolioType.current,
        source=PortfolioSource.manual,
        status=PortfolioStatus.draft,
        total_value=payload.total_value,
        cash_balance=payload.cash_balance,
        target_cash_pct=payload.target_cash_pct,
        as_of_date=payload.as_of_date,
        risk_profile=RiskProfile(payload.risk_profile) if payload.risk_profile else None,
        factor_tilts=payload.factor_tilts,
        restrictions=payload.restrictions,
        esg_preferences=payload.esg_preferences,
        benchmark=payload.benchmark or "SPY",
    )

    if payload.client_id:
        portfolio.client_id = uuid.UUID(payload.client_id)

    db.add(portfolio)
    db.flush()

    # Add holdings if provided
    if payload.holdings:
        for h in payload.holdings:
            holding = Holding(
                id=uuid.uuid4(),
                portfolio_id=portfolio.id,
                ticker=h.ticker,
                security_name=h.security_name,
                asset_class=AssetClass(h.asset_class),
                sub_class=h.sub_class,
                quantity=h.quantity,
                price=h.price,
                market_value=h.market_value,
                cost_basis=h.cost_basis,
                unrealized_gain_loss=h.unrealized_gain_loss,
                weight_pct=h.weight_pct,
                target_weight_pct=h.target_weight_pct,
                expense_ratio=h.expense_ratio,
                sector=h.sector,
                is_locked=h.is_locked,
                purchase_date=h.purchase_date,
            )
            db.add(holding)

    # Add target allocations if provided
    if payload.target_allocations:
        for ta in payload.target_allocations:
            alloc = TargetAllocation(
                id=uuid.uuid4(),
                portfolio_id=portfolio.id,
                asset_class=AssetClass(ta.asset_class),
                sub_class=ta.sub_class,
                target_pct=ta.target_pct,
                min_pct=ta.min_pct,
                max_pct=ta.max_pct,
            )
            db.add(alloc)

    db.commit()
    db.refresh(portfolio)

    # Reload with holdings
    portfolio = (
        db.query(Portfolio)
        .options(joinedload(Portfolio.holdings))
        .filter(Portfolio.id == portfolio.id)
        .first()
    )
    return PortfolioResponse.model_validate(portfolio)


@router.put("/{portfolio_id}", response_model=PortfolioResponse)
def update_portfolio(
    portfolio_id: uuid.UUID,
    payload: PortfolioUpdate,
    db: Session = Depends(get_db),
):
    portfolio = db.query(Portfolio).filter(Portfolio.id == portfolio_id).first()
    if not portfolio:
        raise HTTPException(status_code=404, detail="Portfolio not found")

    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if field == "portfolio_type" and value is not None:
            value = PortfolioType(value)
        elif field == "risk_profile" and value is not None:
            value = RiskProfile(value)
        elif field == "status" and value is not None:
            value = PortfolioStatus(value)
        setattr(portfolio, field, value)

    db.commit()
    db.refresh(portfolio)

    portfolio = (
        db.query(Portfolio)
        .options(joinedload(Portfolio.holdings))
        .filter(Portfolio.id == portfolio.id)
        .first()
    )
    return PortfolioResponse.model_validate(portfolio)


@router.delete("/{portfolio_id}", status_code=204)
def delete_portfolio(portfolio_id: uuid.UUID, db: Session = Depends(get_db)):
    portfolio = db.query(Portfolio).filter(Portfolio.id == portfolio_id).first()
    if not portfolio:
        raise HTTPException(status_code=404, detail="Portfolio not found")

    db.delete(portfolio)
    db.commit()
    return None


@router.post("/{portfolio_id}/holdings", response_model=list[HoldingResponse], status_code=201)
def bulk_add_holdings(
    portfolio_id: uuid.UUID,
    holdings: list[HoldingCreate],
    db: Session = Depends(get_db),
):
    portfolio = db.query(Portfolio).filter(Portfolio.id == portfolio_id).first()
    if not portfolio:
        raise HTTPException(status_code=404, detail="Portfolio not found")

    created = []
    for h in holdings:
        holding = Holding(
            id=uuid.uuid4(),
            portfolio_id=portfolio_id,
            ticker=h.ticker,
            security_name=h.security_name,
            asset_class=AssetClass(h.asset_class),
            sub_class=h.sub_class,
            quantity=h.quantity,
            price=h.price,
            market_value=h.market_value,
            cost_basis=h.cost_basis,
            unrealized_gain_loss=h.unrealized_gain_loss,
            weight_pct=h.weight_pct,
            target_weight_pct=h.target_weight_pct,
            expense_ratio=h.expense_ratio,
            sector=h.sector,
            is_locked=h.is_locked,
            purchase_date=h.purchase_date,
        )
        db.add(holding)
        created.append(holding)

    db.commit()
    for h in created:
        db.refresh(h)

    return [HoldingResponse.model_validate(h) for h in created]


@router.get("/{portfolio_id}/holdings", response_model=list[HoldingResponse])
def list_holdings(portfolio_id: uuid.UUID, db: Session = Depends(get_db)):
    portfolio = db.query(Portfolio).filter(Portfolio.id == portfolio_id).first()
    if not portfolio:
        raise HTTPException(status_code=404, detail="Portfolio not found")

    holdings = (
        db.query(Holding)
        .filter(Holding.portfolio_id == portfolio_id)
        .order_by(Holding.market_value.desc())
        .all()
    )
    return [HoldingResponse.model_validate(h) for h in holdings]


@router.post("/construct", response_model=ConstructionResponse)
def construct_portfolio(payload: ConstructionRequest):
    """
    Compute target allocation for a given risk profile and parameters.
    Does NOT save anything to the database - purely computational.
    """
    try:
        allocations = generate_target_allocation(
            risk_profile=payload.risk_profile,
            factor_tilts=payload.factor_tilts,
            restrictions=payload.restrictions,
            esg_preferences=payload.esg_preferences,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    return ConstructionResponse(
        risk_profile=payload.risk_profile,
        target_allocations=allocations,
        factor_tilts=payload.factor_tilts,
        restrictions=payload.restrictions,
    )
