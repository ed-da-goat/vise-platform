import uuid
from datetime import datetime, date
from typing import Optional

from pydantic import BaseModel, ConfigDict


# ─── Holdings ───────────────────────────────────────────────────────────────


class HoldingBase(BaseModel):
    ticker: Optional[str] = None
    security_name: str
    asset_class: str
    sub_class: Optional[str] = None
    quantity: Optional[float] = None
    price: Optional[float] = None
    market_value: float
    cost_basis: Optional[float] = None
    unrealized_gain_loss: Optional[float] = None
    weight_pct: Optional[float] = None
    target_weight_pct: Optional[float] = None
    expense_ratio: Optional[float] = None
    sector: Optional[str] = None
    is_locked: bool = False
    purchase_date: Optional[date] = None
    holding_period: Optional[str] = None


class HoldingCreate(HoldingBase):
    pass


class HoldingResponse(HoldingBase):
    id: uuid.UUID
    portfolio_id: uuid.UUID
    drift_pct: Optional[float] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# ─── Target Allocations ────────────────────────────────────────────────────


class TargetAllocationCreate(BaseModel):
    asset_class: str
    sub_class: Optional[str] = None
    target_pct: float
    min_pct: Optional[float] = None
    max_pct: Optional[float] = None


class TargetAllocationResponse(BaseModel):
    id: uuid.UUID
    portfolio_id: uuid.UUID
    asset_class: str
    sub_class: Optional[str] = None
    target_pct: float
    min_pct: Optional[float] = None
    max_pct: Optional[float] = None

    model_config = ConfigDict(from_attributes=True)


# ─── Portfolios ─────────────────────────────────────────────────────────────


class PortfolioBase(BaseModel):
    name: str
    portfolio_type: Optional[str] = "current"
    total_value: Optional[float] = None
    cash_balance: Optional[float] = None
    target_cash_pct: Optional[float] = None
    as_of_date: Optional[date] = None
    risk_profile: Optional[str] = None
    factor_tilts: Optional[dict] = None
    restrictions: Optional[dict] = None
    esg_preferences: Optional[dict] = None
    benchmark: Optional[str] = "SPY"


class PortfolioCreate(PortfolioBase):
    client_id: Optional[str] = None
    holdings: Optional[list[HoldingCreate]] = None
    target_allocations: Optional[list[TargetAllocationCreate]] = None


class PortfolioUpdate(BaseModel):
    name: Optional[str] = None
    portfolio_type: Optional[str] = None
    total_value: Optional[float] = None
    cash_balance: Optional[float] = None
    target_cash_pct: Optional[float] = None
    as_of_date: Optional[date] = None
    risk_profile: Optional[str] = None
    factor_tilts: Optional[dict] = None
    restrictions: Optional[dict] = None
    esg_preferences: Optional[dict] = None
    benchmark: Optional[str] = None
    status: Optional[str] = None


class PortfolioResponse(PortfolioBase):
    id: uuid.UUID
    client_id: Optional[uuid.UUID] = None
    status: str
    source: str
    created_by: Optional[uuid.UUID] = None
    created_at: datetime
    updated_at: datetime
    holdings: list[HoldingResponse] = []

    model_config = ConfigDict(from_attributes=True)


class PortfolioListResponse(BaseModel):
    items: list[PortfolioResponse]
    total: int


# ─── Model Portfolios ──────────────────────────────────────────────────────


class ModelPortfolioCreate(BaseModel):
    name: str
    description: Optional[str] = None
    risk_profile: str
    target_allocations: dict
    holdings: Optional[list] = None
    factor_tilts: Optional[dict] = None
    benchmark: Optional[str] = "SPY"


class ModelPortfolioResponse(BaseModel):
    id: uuid.UUID
    name: str
    description: Optional[str] = None
    risk_profile: Optional[str] = None
    target_allocations: Optional[dict] = None
    holdings: Optional[list] = None
    factor_tilts: Optional[dict] = None
    benchmark: Optional[str] = None
    is_active: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# ─── Construction Request ──────────────────────────────────────────────────


class ConstructionRequest(BaseModel):
    risk_profile: str
    factor_tilts: Optional[dict] = None
    restrictions: Optional[dict] = None
    esg_preferences: Optional[dict] = None


class ConstructionResponse(BaseModel):
    risk_profile: str
    target_allocations: list[dict]
    factor_tilts: Optional[dict] = None
    restrictions: Optional[dict] = None
