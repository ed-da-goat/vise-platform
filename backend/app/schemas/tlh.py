"""Pydantic schemas for the tax-loss harvesting engine."""

import uuid
from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict


class TLHOpportunity(BaseModel):
    """A single TLH opportunity — a holding with harvestable loss."""

    holding_id: Optional[str] = None
    ticker: str
    security_name: str
    asset_class: str
    market_value: float
    cost_basis: float
    unrealized_loss: float
    holding_period: Optional[str] = None
    potential_tax_savings: float
    replacement_ticker: Optional[str] = None
    replacement_name: Optional[str] = None


class TLHScanResult(BaseModel):
    """Result of scanning a portfolio for TLH opportunities."""

    portfolio_id: str
    opportunities: list[TLHOpportunity]
    total_harvestable: float
    estimated_total_savings: float


class TLHExecuteRequest(BaseModel):
    """Request to harvest a specific holding."""

    holding_id: str
    replacement_ticker: Optional[str] = None


class TLHExecuteResult(BaseModel):
    """Result of executing a TLH harvest."""

    sell_trade: dict
    buy_trade: dict
    loss_harvested: float
    tax_savings: float
    wash_window_end: str


class TLHSummary(BaseModel):
    """Year-to-date TLH summary for a portfolio."""

    portfolio_id: str
    total_harvested_ytd: float
    estimated_savings_ytd: float
    positions_harvested: int
    recent_harvests: list[dict]


class WashSaleWindow(BaseModel):
    """An active wash sale window."""

    id: Optional[uuid.UUID] = None
    ticker: str
    sold_date: date
    window_end: date
    replacement_ticker: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)
