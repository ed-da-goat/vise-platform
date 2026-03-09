"""
Workflow execution engine.

Dispatches workflow steps to action handlers, records results,
and manages workflow run lifecycle.
"""

import uuid
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.models.base import (
    Workflow,
    WorkflowRun,
    WorkflowRunStatus,
    Portfolio,
    PortfolioStatus,
    Holding,
    TargetAllocation,
    ActivityLog,
)
from app.rebalancer.tlh import scan_tlh_opportunities
from app.rebalancer.drift import calculate_drift, calculate_portfolio_drift_score
from app.cashflow.engine import check_cash_status
from app.analytics.xray import generate_xray


# ─── Action Handlers ────────────────────────────────────────────────────────


def execute_tlh_scan(config: dict, db: Session) -> dict:
    """
    Run TLH scan on all active portfolios (or filtered by config).

    Returns {scanned: N, opportunities_found: N, details: [...]}.
    """
    threshold = config.get("threshold", 100.0)

    query = db.query(Portfolio).filter(Portfolio.status == PortfolioStatus.active)
    portfolio_ids = config.get("portfolio_ids")
    if portfolio_ids:
        query = query.filter(Portfolio.id.in_(portfolio_ids))

    portfolios = query.all()
    scanned = 0
    total_opportunities = 0
    details = []

    for portfolio in portfolios:
        holdings = (
            db.query(Holding).filter(Holding.portfolio_id == portfolio.id).all()
        )
        opportunities = scan_tlh_opportunities(holdings, threshold=threshold)
        scanned += 1
        total_opportunities += len(opportunities)

        if opportunities:
            total_potential_savings = sum(
                o.get("potential_tax_savings", 0) for o in opportunities
            )
            details.append({
                "portfolio_id": str(portfolio.id),
                "portfolio_name": portfolio.name,
                "opportunities": len(opportunities),
                "potential_tax_savings": round(total_potential_savings, 2),
            })

    return {
        "scanned": scanned,
        "opportunities_found": total_opportunities,
        "details": details,
    }


def execute_drift_check(config: dict, db: Session) -> dict:
    """
    Check drift on all active portfolios, flag those exceeding threshold.

    Returns {checked: N, flagged: N, details: [...]}.
    """
    threshold = config.get("threshold", 5.0)

    query = db.query(Portfolio).filter(Portfolio.status == PortfolioStatus.active)
    portfolio_ids = config.get("portfolio_ids")
    if portfolio_ids:
        query = query.filter(Portfolio.id.in_(portfolio_ids))

    portfolios = query.all()
    checked = 0
    flagged = 0
    details = []

    for portfolio in portfolios:
        holdings = (
            db.query(Holding).filter(Holding.portfolio_id == portfolio.id).all()
        )
        targets = (
            db.query(TargetAllocation)
            .filter(TargetAllocation.portfolio_id == portfolio.id)
            .all()
        )

        if not holdings or not targets:
            checked += 1
            continue

        drift_results = calculate_drift(holdings, targets)
        drift_score = calculate_portfolio_drift_score(drift_results)
        max_drift = max(
            (abs(d["drift_pct"]) for d in drift_results), default=0
        )

        checked += 1

        if max_drift > threshold:
            flagged += 1
            critical_classes = [
                d for d in drift_results if d["status"] == "critical"
            ]
            details.append({
                "portfolio_id": str(portfolio.id),
                "portfolio_name": portfolio.name,
                "drift_score": drift_score,
                "max_drift_pct": round(max_drift, 2),
                "critical_classes": len(critical_classes),
            })

    return {
        "checked": checked,
        "flagged": flagged,
        "details": details,
    }


def execute_generate_xray(config: dict, db: Session) -> dict:
    """
    Generate X-Ray for specified or all active portfolios.

    Returns {generated: N, details: [...]}.
    """
    query = db.query(Portfolio).filter(Portfolio.status == PortfolioStatus.active)
    portfolio_ids = config.get("portfolio_ids")
    if portfolio_ids:
        query = query.filter(Portfolio.id.in_(portfolio_ids))

    portfolios = query.all()
    generated = 0
    details = []

    for portfolio in portfolios:
        holdings = (
            db.query(Holding).filter(Holding.portfolio_id == portfolio.id).all()
        )
        if not holdings:
            continue

        total_value = float(portfolio.total_value or 0)
        if total_value <= 0:
            total_value = sum(float(h.market_value or 0) for h in holdings)

        xray = generate_xray(holdings, total_value)
        generated += 1
        details.append({
            "portfolio_id": str(portfolio.id),
            "portfolio_name": portfolio.name,
            "overall_score": xray.get("overall_score", 0),
            "num_talking_points": len(xray.get("talking_points", [])),
        })

    return {
        "generated": generated,
        "details": details,
    }


def execute_cash_check(config: dict, db: Session) -> dict:
    """
    Check cash levels on all portfolios against bands.

    Returns {checked: N, alerts: N, details: [...]}.
    """
    query = db.query(Portfolio).filter(Portfolio.status == PortfolioStatus.active)
    portfolio_ids = config.get("portfolio_ids")
    if portfolio_ids:
        query = query.filter(Portfolio.id.in_(portfolio_ids))

    portfolios = query.all()
    checked = 0
    alerts = 0
    details = []

    for portfolio in portfolios:
        status = check_cash_status(portfolio)
        checked += 1

        if status["status"] in ("below_min", "below_target"):
            alerts += 1
            details.append({
                "portfolio_id": str(portfolio.id),
                "portfolio_name": portfolio.name,
                "cash_pct": status["cash_pct"],
                "target_pct": status["target_pct"],
                "min_pct": status["min_pct"],
                "status": status["status"],
                "shortfall": abs(status["shortfall_or_excess"]),
            })

    return {
        "checked": checked,
        "alerts": alerts,
        "details": details,
    }


def execute_log_activity(config: dict, db: Session) -> dict:
    """
    Create an activity log entry.

    Returns {logged: True}.
    """
    log = ActivityLog(
        id=uuid.uuid4(),
        action=config.get("action", "workflow_log"),
        details=config.get("details", {"source": "workflow"}),
    )
    db.add(log)
    db.commit()

    return {"logged": True}


# ─── Action Registry ────────────────────────────────────────────────────────

WORKFLOW_ACTIONS = {
    "tlh_scan": execute_tlh_scan,
    "drift_check": execute_drift_check,
    "generate_xray": execute_generate_xray,
    "cash_check": execute_cash_check,
    "log_activity": execute_log_activity,
}


# ─── Workflow Executor ──────────────────────────────────────────────────────


def execute_workflow(workflow_id: str, db: Session) -> dict:
    """
    Execute all steps in a workflow sequentially.

    Creates a WorkflowRun record, executes each step, records results.

    Args:
        workflow_id: UUID string of the workflow to run.
        db: SQLAlchemy session.

    Returns:
        Dict with {status, results, errors, run_id}.
    """
    workflow = db.query(Workflow).filter(Workflow.id == workflow_id).first()
    if not workflow:
        return {"status": "failed", "errors": ["Workflow not found"]}

    # Create workflow run
    run = WorkflowRun(
        id=uuid.uuid4(),
        workflow_id=workflow.id,
        status=WorkflowRunStatus.running,
        started_at=datetime.now(timezone.utc),
    )
    db.add(run)
    db.commit()

    steps = workflow.steps or []
    results = []
    errors = []
    overall_status = "completed"

    for i, step in enumerate(steps):
        action_name = step.get("action", "")
        step_config = step.get("config", {})

        handler = WORKFLOW_ACTIONS.get(action_name)
        if not handler:
            errors.append(f"Step {i + 1}: Unknown action '{action_name}'")
            overall_status = "failed"
            continue

        try:
            result = handler(step_config, db)
            results.append({
                "step": i + 1,
                "action": action_name,
                "status": "completed",
                "result": result,
            })
        except Exception as exc:
            errors.append(f"Step {i + 1} ({action_name}): {str(exc)}")
            results.append({
                "step": i + 1,
                "action": action_name,
                "status": "failed",
                "error": str(exc),
            })
            overall_status = "failed"

    # Update run record
    run.status = WorkflowRunStatus(overall_status)
    run.completed_at = datetime.now(timezone.utc)
    run.results = {"steps": results, "errors": errors}
    db.commit()

    return {
        "status": overall_status,
        "run_id": str(run.id),
        "results": results,
        "errors": errors,
    }
