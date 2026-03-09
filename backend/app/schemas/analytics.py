"""
Pydantic schemas for the Analytics / Explain engine.

Covers X-Ray responses, Comparison CRUD, and Proposal CRUD.
"""

import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict


# ─── X-Ray ────────────────────────────────────────────────────────────────────


class XRayResponse(BaseModel):
    portfolio_id: uuid.UUID
    asset_class_breakdown: dict
    sector_breakdown: dict
    geographic_breakdown: dict
    factor_exposure: dict
    fee_analysis: dict
    tax_efficiency: dict
    concentration_risk: dict
    income_analysis: dict
    overall_score: int
    talking_points: list[str]
    analyzed_at: Optional[datetime] = None


# ─── Comparisons ─────────────────────────────────────────────────────────────


class ComparisonCreate(BaseModel):
    client_id: uuid.UUID
    current_portfolio_id: uuid.UUID
    proposed_portfolio_id: uuid.UUID
    name: Optional[str] = None


class ComparisonResponse(BaseModel):
    id: uuid.UUID
    client_id: uuid.UUID
    current_portfolio_id: uuid.UUID
    proposed_portfolio_id: uuid.UUID
    name: Optional[str] = None
    summary: Optional[str] = None
    improvement_details: Optional[dict] = None
    tax_transition: Optional[dict] = None
    status: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ComparisonListResponse(BaseModel):
    items: list[ComparisonResponse]
    total: int


# ─── Proposals ───────────────────────────────────────────────────────────────


class ProposalCreate(BaseModel):
    client_id: uuid.UUID
    comparison_id: Optional[uuid.UUID] = None
    title: str
    template_name: Optional[str] = None


class ProposalResponse(BaseModel):
    id: uuid.UUID
    client_id: uuid.UUID
    comparison_id: Optional[uuid.UUID] = None
    title: str
    template_name: Optional[str] = None
    status: str
    pdf_path: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ProposalListResponse(BaseModel):
    items: list[ProposalResponse]
    total: int
