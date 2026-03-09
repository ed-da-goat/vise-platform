"""Pydantic schemas for the rebalancing engine."""

import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict


class DriftResult(BaseModel):
    """Drift analysis for a single asset class."""

    asset_class: str
    current_pct: float
    target_pct: float
    drift_pct: float
    status: str  # aligned, warning, critical


class TradePreview(BaseModel):
    """A single proposed trade from the rebalance engine."""

    trade_type: str  # buy or sell
    ticker: str
    security_name: str
    quantity: float
    price: float
    total_value: float
    reason: str  # rebalance, tlh, cash_raise, etc.
    asset_class: str


class RebalancePreview(BaseModel):
    """Full rebalance preview with drift analysis and proposed trades."""

    portfolio_id: str
    drift_results: list[DriftResult]
    proposed_trades: list[TradePreview]
    total_turnover: float
    drift_score: float


class ExecuteRequest(BaseModel):
    """Request body for executing a rebalance (allows partial execution)."""

    trade_indices: Optional[list[int]] = None  # If None, execute all proposed trades
    trigger_type: str = "manual"


class RebalanceEventResponse(BaseModel):
    """Response for a stored rebalance event."""

    id: uuid.UUID
    portfolio_id: uuid.UUID
    trigger_type: str
    trades_proposed: Optional[int] = None
    trades_executed: Optional[int] = None
    total_turnover: Optional[float] = None
    status: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class DriftResponse(BaseModel):
    """Drift-only response (no trade generation)."""

    portfolio_id: str
    drift_results: list[DriftResult]
    drift_score: float
