"""
Analytics / Explain API endpoints.

Provides portfolio X-Ray analysis, portfolio comparisons,
and proposal generation with HTML/PDF output.
"""

import os
import uuid
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import HTMLResponse
from sqlalchemy.orm import Session, joinedload

from app.db.database import get_db
from app.models.base import (
    Portfolio,
    Holding,
    PortfolioXRay,
    Comparison,
    Proposal,
    Client,
    ComparisonStatus,
    ProposalStatus,
)
from app.analytics.xray import generate_xray
from app.analytics.comparison import compare_portfolios
from app.reports.generator import generate_proposal_html
from app.schemas.analytics import (
    XRayResponse,
    ComparisonCreate,
    ComparisonResponse,
    ComparisonListResponse,
    ProposalCreate,
    ProposalResponse,
    ProposalListResponse,
)

router = APIRouter(prefix="/api", tags=["analytics"])

GENERATED_DIR = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))),
    "..",
    "generated",
)


# ─── Helpers ─────────────────────────────────────────────────────────────────


def _load_portfolio(portfolio_id: uuid.UUID, db: Session) -> Portfolio:
    """Load portfolio with holdings or raise 404."""
    portfolio = (
        db.query(Portfolio)
        .options(joinedload(Portfolio.holdings))
        .filter(Portfolio.id == portfolio_id)
        .first()
    )
    if not portfolio:
        raise HTTPException(status_code=404, detail="Portfolio not found")
    return portfolio


def _run_xray(portfolio: Portfolio) -> dict:
    """Run X-Ray analysis on a portfolio."""
    total_value = float(portfolio.total_value or 0)
    if total_value <= 0:
        total_value = sum(float(h.market_value or 0) for h in portfolio.holdings)
    return generate_xray(portfolio.holdings, total_value)


def _save_xray(portfolio_id: uuid.UUID, xray_data: dict, db: Session) -> PortfolioXRay:
    """Persist X-Ray results to the database."""
    xray_record = PortfolioXRay(
        id=uuid.uuid4(),
        portfolio_id=portfolio_id,
        asset_class_breakdown=xray_data.get("asset_class_breakdown"),
        sector_breakdown=xray_data.get("sector_breakdown"),
        geographic_breakdown=xray_data.get("geographic_breakdown"),
        factor_exposure=xray_data.get("factor_exposure"),
        fee_analysis=xray_data.get("fee_analysis"),
        tax_efficiency=xray_data.get("tax_efficiency"),
        concentration_risk=xray_data.get("concentration_risk"),
        income_analysis=xray_data.get("income_analysis"),
        overall_score=xray_data.get("overall_score"),
        talking_points=xray_data.get("talking_points"),
        analyzed_at=datetime.now(timezone.utc),
    )
    db.add(xray_record)
    db.flush()
    return xray_record


# ─── GET /portfolios/{id}/xray ───────────────────────────────────────────────


@router.get("/portfolios/{portfolio_id}/xray", response_model=XRayResponse)
def get_portfolio_xray(
    portfolio_id: uuid.UUID,
    save: bool = Query(False, description="Persist X-Ray results to the database"),
    db: Session = Depends(get_db),
):
    """
    Generate a comprehensive X-Ray analysis for a portfolio.

    Returns asset class breakdown, sector exposure, geographic breakdown,
    factor exposure, fee analysis, tax efficiency, concentration risk,
    income analysis, overall score, and talking points.
    """
    portfolio = _load_portfolio(portfolio_id, db)
    xray_data = _run_xray(portfolio)

    if save:
        _save_xray(portfolio_id, xray_data, db)
        db.commit()

    return XRayResponse(
        portfolio_id=portfolio_id,
        asset_class_breakdown=xray_data["asset_class_breakdown"],
        sector_breakdown=xray_data["sector_breakdown"],
        geographic_breakdown=xray_data["geographic_breakdown"],
        factor_exposure=xray_data["factor_exposure"],
        fee_analysis=xray_data["fee_analysis"],
        tax_efficiency=xray_data["tax_efficiency"],
        concentration_risk=xray_data["concentration_risk"],
        income_analysis=xray_data["income_analysis"],
        overall_score=xray_data["overall_score"],
        talking_points=xray_data["talking_points"],
        analyzed_at=xray_data.get("analyzed_at"),
    )


# ─── POST /comparisons ──────────────────────────────────────────────────────


@router.post("/comparisons", response_model=ComparisonResponse, status_code=201)
def create_comparison(payload: ComparisonCreate, db: Session = Depends(get_db)):
    """
    Create a comparison between a current and proposed portfolio.

    Runs X-Ray on both portfolios, computes the comparison, and
    persists results to the database.
    """
    # Validate client exists
    client = db.query(Client).filter(Client.id == payload.client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    # Load both portfolios
    current = _load_portfolio(payload.current_portfolio_id, db)
    proposed = _load_portfolio(payload.proposed_portfolio_id, db)

    # Run X-Rays
    xray_current = _run_xray(current)
    xray_proposed = _run_xray(proposed)

    # Save X-Rays
    xray_cur_record = _save_xray(current.id, xray_current, db)
    xray_prop_record = _save_xray(proposed.id, xray_proposed, db)

    # Run comparison
    comparison_data = compare_portfolios(xray_current, xray_proposed)

    # Build summary text
    summary_parts = comparison_data.get("summary", {})
    summary_text = summary_parts.get("recommendation", "")
    improvements = summary_parts.get("improvements", [])
    if improvements:
        summary_text += " " + "; ".join(improvements) + "."

    # Create comparison record
    name = payload.name or f"Comparison: {current.name} vs {proposed.name}"
    comparison = Comparison(
        id=uuid.uuid4(),
        client_id=payload.client_id,
        current_portfolio_id=payload.current_portfolio_id,
        proposed_portfolio_id=payload.proposed_portfolio_id,
        name=name,
        summary=summary_text,
        current_xray_id=xray_cur_record.id,
        proposed_xray_id=xray_prop_record.id,
        improvement_details=comparison_data,
        tax_transition=comparison_data.get("tax_transition"),
        status=ComparisonStatus.draft,
    )
    db.add(comparison)
    db.commit()
    db.refresh(comparison)

    return ComparisonResponse.model_validate(comparison)


# ─── GET /comparisons ────────────────────────────────────────────────────────


@router.get("/comparisons", response_model=ComparisonListResponse)
def list_comparisons(
    client_id: Optional[uuid.UUID] = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    """List comparisons, optionally filtered by client_id."""
    query = db.query(Comparison)

    if client_id:
        query = query.filter(Comparison.client_id == client_id)

    total = query.count()
    items = (
        query.order_by(Comparison.created_at.desc())
        .offset((page - 1) * per_page)
        .limit(per_page)
        .all()
    )

    return ComparisonListResponse(
        items=[ComparisonResponse.model_validate(c) for c in items],
        total=total,
    )


# ─── GET /comparisons/{id} ──────────────────────────────────────────────────


@router.get("/comparisons/{comparison_id}", response_model=ComparisonResponse)
def get_comparison(comparison_id: uuid.UUID, db: Session = Depends(get_db)):
    """Get comparison detail including improvement details and tax transition."""
    comparison = db.query(Comparison).filter(Comparison.id == comparison_id).first()
    if not comparison:
        raise HTTPException(status_code=404, detail="Comparison not found")
    return ComparisonResponse.model_validate(comparison)


# ─── POST /proposals ─────────────────────────────────────────────────────────


@router.post("/proposals", response_model=ProposalResponse, status_code=201)
def create_proposal(payload: ProposalCreate, db: Session = Depends(get_db)):
    """
    Create a proposal, optionally from a comparison.

    If comparison_id is provided, generates a full HTML proposal with
    X-Ray analysis, comparison, and tax transition. Saves the HTML
    to the generated/ directory.
    """
    # Validate client
    client = db.query(Client).filter(Client.id == payload.client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    proposal = Proposal(
        id=uuid.uuid4(),
        client_id=payload.client_id,
        comparison_id=payload.comparison_id,
        title=payload.title,
        template_name=payload.template_name or "default",
        status=ProposalStatus.draft,
    )

    html_content = None

    # If comparison provided, generate full proposal HTML
    if payload.comparison_id:
        comparison = db.query(Comparison).filter(Comparison.id == payload.comparison_id).first()
        if not comparison:
            raise HTTPException(status_code=404, detail="Comparison not found")

        current = _load_portfolio(comparison.current_portfolio_id, db)
        proposed = _load_portfolio(comparison.proposed_portfolio_id, db)

        xray_current = _run_xray(current)
        xray_proposed = _run_xray(proposed)
        comparison_data = comparison.improvement_details or compare_portfolios(
            xray_current, xray_proposed
        )

        html_content = generate_proposal_html(
            client=client,
            current_portfolio=current,
            proposed_portfolio=proposed,
            comparison_data=comparison_data,
            xray_current=xray_current,
            xray_proposed=xray_proposed,
        )

        # Save HTML file
        os.makedirs(GENERATED_DIR, exist_ok=True)
        filename = f"proposal_{proposal.id}.html"
        filepath = os.path.join(GENERATED_DIR, filename)
        with open(filepath, "w", encoding="utf-8") as f:
            f.write(html_content)

        proposal.pdf_path = filepath
        proposal.content = {
            "generated_at": datetime.now(timezone.utc).isoformat(),
            "template": payload.template_name or "default",
            "comparison_id": str(payload.comparison_id),
        }
        proposal.status = ProposalStatus.generated

    db.add(proposal)
    db.commit()
    db.refresh(proposal)

    return ProposalResponse.model_validate(proposal)


# ─── GET /proposals ──────────────────────────────────────────────────────────


@router.get("/proposals", response_model=ProposalListResponse)
def list_proposals(
    client_id: Optional[uuid.UUID] = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    """List proposals, optionally filtered by client_id."""
    query = db.query(Proposal)

    if client_id:
        query = query.filter(Proposal.client_id == client_id)

    total = query.count()
    items = (
        query.order_by(Proposal.created_at.desc())
        .offset((page - 1) * per_page)
        .limit(per_page)
        .all()
    )

    return ProposalListResponse(
        items=[ProposalResponse.model_validate(p) for p in items],
        total=total,
    )


# ─── GET /proposals/{id} ────────────────────────────────────────────────────


@router.get("/proposals/{proposal_id}", response_model=ProposalResponse)
def get_proposal(proposal_id: uuid.UUID, db: Session = Depends(get_db)):
    """Get proposal detail."""
    proposal = db.query(Proposal).filter(Proposal.id == proposal_id).first()
    if not proposal:
        raise HTTPException(status_code=404, detail="Proposal not found")
    return ProposalResponse.model_validate(proposal)


# ─── GET /proposals/{id}/download ────────────────────────────────────────────


@router.get("/proposals/{proposal_id}/download", response_class=HTMLResponse)
def download_proposal(proposal_id: uuid.UUID, db: Session = Depends(get_db)):
    """
    Download the generated proposal as an HTML file.

    Returns the HTML content with appropriate headers for download.
    """
    proposal = db.query(Proposal).filter(Proposal.id == proposal_id).first()
    if not proposal:
        raise HTTPException(status_code=404, detail="Proposal not found")

    if not proposal.pdf_path or not os.path.exists(proposal.pdf_path):
        raise HTTPException(
            status_code=404,
            detail="Proposal document has not been generated yet",
        )

    with open(proposal.pdf_path, "r", encoding="utf-8") as f:
        html_content = f.read()

    filename = f"proposal_{proposal.title.replace(' ', '_')}_{proposal_id}.html"

    return HTMLResponse(
        content=html_content,
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
        },
    )
