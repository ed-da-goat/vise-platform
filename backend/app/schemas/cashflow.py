"""Pydantic schemas for the cash management engine."""

import uuid
from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict


class CashStatus(BaseModel):
    """Current cash position vs target bands."""

    portfolio_id: str
    cash_balance: float
    cash_pct: float
    target_pct: float
    min_pct: float
    max_pct: float
    status: str  # below_min, below_target, on_target, above_target, above_max
    shortfall_or_excess: float


class CashRaiseRequest(BaseModel):
    """Request to raise cash by selling holdings."""

    amount: float


class CashInvestRequest(BaseModel):
    """Request to invest excess cash."""

    amount: float


class CashTradePreview(BaseModel):
    """Preview of proposed trades for cash raise or invest."""

    trades: list[dict]
    total_amount: float
    estimated_tax_impact: float


class CashFlowEventCreate(BaseModel):
    """Request to create a new scheduled cash flow event."""

    flow_type: str  # distribution, contribution, fee, dividend, interest
    amount: float
    frequency: Optional[str] = "one_time"
    next_date: Optional[date] = None
    is_recurring: bool = False


class CashFlowEventResponse(BaseModel):
    """Response for a stored cash flow event."""

    id: uuid.UUID
    portfolio_id: uuid.UUID
    flow_type: str
    amount: float
    frequency: str
    next_date: Optional[date] = None
    is_recurring: bool
    status: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
