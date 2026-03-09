"""
Portfolio Comparison Engine.

Side-by-side comparison across all X-Ray dimensions between a current
portfolio and a proposed portfolio.
"""

from typing import Optional


def compare_portfolios(current_xray: dict, proposed_xray: dict) -> dict:
    """
    Side-by-side comparison across all X-Ray dimensions.

    Args:
        current_xray: X-Ray dict for the current portfolio (from generate_xray).
        proposed_xray: X-Ray dict for the proposed portfolio (from generate_xray).

    Returns:
        Dict with keys for each dimension. Each dimension contains:
        {current, proposed, improvement, direction} for each metric,
        plus a summary and tax_transition estimate.
    """
    result: dict = {}

    # ── Overall Score ──
    cur_score = current_xray.get("overall_score", 0)
    prop_score = proposed_xray.get("overall_score", 0)
    result["overall_score"] = {
        "current": cur_score,
        "proposed": prop_score,
        "improvement": prop_score - cur_score,
        "direction": _direction(prop_score - cur_score),
    }

    # ── Asset Class Breakdown ──
    result["asset_class_breakdown"] = _compare_breakdowns(
        current_xray.get("asset_class_breakdown", {}),
        proposed_xray.get("asset_class_breakdown", {}),
    )

    # ── Sector Breakdown ──
    result["sector_breakdown"] = _compare_breakdowns(
        current_xray.get("sector_breakdown", {}),
        proposed_xray.get("sector_breakdown", {}),
    )

    # ── Geographic Breakdown ──
    result["geographic_breakdown"] = _compare_breakdowns(
        current_xray.get("geographic_breakdown", {}),
        proposed_xray.get("geographic_breakdown", {}),
    )

    # ── Factor Exposure ──
    result["factor_exposure"] = _compare_breakdowns(
        current_xray.get("factor_exposure", {}),
        proposed_xray.get("factor_exposure", {}),
    )

    # ── Fee Analysis ──
    cur_fees = current_xray.get("fee_analysis", {})
    prop_fees = proposed_xray.get("fee_analysis", {})
    fee_comparison = {}
    for key in ("weighted_avg_expense_ratio", "total_annual_cost", "fee_drag_10yr"):
        cur_val = cur_fees.get(key, 0)
        prop_val = prop_fees.get(key, 0)
        diff = prop_val - cur_val
        # For fees, lower is better, so negate for "improvement" direction
        fee_comparison[key] = {
            "current": cur_val,
            "proposed": prop_val,
            "change": round(diff, 4),
            "direction": _direction(-diff),  # negative change = improvement
        }
    result["fee_analysis"] = fee_comparison

    # ── Tax Efficiency ──
    cur_tax = current_xray.get("tax_efficiency", {})
    prop_tax = proposed_xray.get("tax_efficiency", {})
    tax_comparison = {}
    for key in ("tax_efficiency_score", "unrealized_gains", "unrealized_losses", "net_unrealized"):
        cur_val = cur_tax.get(key, 0)
        prop_val = prop_tax.get(key, 0)
        diff = prop_val - cur_val
        # Higher score is better; lower gains is better
        if key == "tax_efficiency_score":
            direction = _direction(diff)
        elif key == "unrealized_losses":
            direction = _direction(diff)  # More harvesting opportunities = good
        else:
            direction = _direction(-diff)  # Lower embedded gains = better
        tax_comparison[key] = {
            "current": cur_val,
            "proposed": prop_val,
            "change": round(diff, 2),
            "direction": direction,
        }
    result["tax_efficiency"] = tax_comparison

    # ── Concentration Risk ──
    cur_conc = current_xray.get("concentration_risk", {})
    prop_conc = proposed_xray.get("concentration_risk", {})
    conc_comparison = {}
    for key in ("top_5_pct", "top_10_pct", "herfindahl_index", "num_holdings"):
        cur_val = cur_conc.get(key, 0)
        prop_val = prop_conc.get(key, 0)
        if cur_val is None:
            cur_val = 0
        if prop_val is None:
            prop_val = 0
        diff = prop_val - cur_val
        # For top_5/10/HHI lower is better; for num_holdings higher is better
        if key == "num_holdings":
            direction = _direction(diff)
        else:
            direction = _direction(-diff)
        conc_comparison[key] = {
            "current": cur_val,
            "proposed": prop_val,
            "change": round(diff, 2),
            "direction": direction,
        }
    result["concentration_risk"] = conc_comparison

    # ── Income Analysis ──
    cur_income = current_xray.get("income_analysis", {})
    prop_income = proposed_xray.get("income_analysis", {})
    income_comparison = {}
    for key in ("estimated_yield", "annual_income"):
        cur_val = cur_income.get(key, 0)
        prop_val = prop_income.get(key, 0)
        diff = prop_val - cur_val
        income_comparison[key] = {
            "current": cur_val,
            "proposed": prop_val,
            "change": round(diff, 2),
            "direction": _direction(diff),
        }
    result["income_analysis"] = income_comparison

    # ── Summary ──
    improvements = []
    concerns = []

    score_diff = prop_score - cur_score
    if score_diff > 5:
        improvements.append(f"Overall score improves by {score_diff} points")
    elif score_diff < -5:
        concerns.append(f"Overall score decreases by {abs(score_diff)} points")

    fee_change = (
        prop_fees.get("total_annual_cost", 0) - cur_fees.get("total_annual_cost", 0)
    )
    if fee_change < -100:
        improvements.append(f"Annual fees reduced by ${abs(fee_change):,.0f}")
    elif fee_change > 100:
        concerns.append(f"Annual fees increase by ${fee_change:,.0f}")

    tax_score_change = prop_tax.get("tax_efficiency_score", 0) - cur_tax.get("tax_efficiency_score", 0)
    if tax_score_change > 5:
        improvements.append("Tax efficiency improves")
    elif tax_score_change < -5:
        concerns.append("Tax efficiency decreases")

    cur_top5 = cur_conc.get("top_5_pct", 0)
    prop_top5 = prop_conc.get("top_5_pct", 0)
    if cur_top5 - prop_top5 > 5:
        improvements.append("Concentration risk reduced")
    elif prop_top5 - cur_top5 > 5:
        concerns.append("Concentration risk increases")

    result["summary"] = {
        "improvements": improvements,
        "concerns": concerns,
        "recommendation": (
            "The proposed portfolio shows meaningful improvements."
            if len(improvements) > len(concerns)
            else "The proposed changes involve trade-offs that should be carefully considered."
            if concerns
            else "The portfolios are similar with minimal differences."
        ),
    }

    # ── Tax Transition Estimate ──
    result["tax_transition"] = _estimate_tax_transition(current_xray, proposed_xray)

    return result


def _compare_breakdowns(current: dict, proposed: dict) -> dict:
    """Compare two breakdown dicts, producing per-key current/proposed/change."""
    all_keys = sorted(set(list(current.keys()) + list(proposed.keys())))
    comparison = {}
    for key in all_keys:
        cur_val = current.get(key, 0)
        prop_val = proposed.get(key, 0)
        if isinstance(cur_val, (int, float)) and isinstance(prop_val, (int, float)):
            diff = round(prop_val - cur_val, 2)
        else:
            diff = None
        comparison[key] = {
            "current": cur_val,
            "proposed": prop_val,
            "change": diff,
        }
    return comparison


def _direction(diff: float) -> str:
    """Return improvement direction string."""
    if diff > 0.5:
        return "improved"
    if diff < -0.5:
        return "worsened"
    return "unchanged"


def _estimate_tax_transition(current_xray: dict, proposed_xray: dict) -> dict:
    """
    Estimate tax impact of transitioning from current to proposed portfolio.

    This is a simplified estimate based on embedded gains that would need
    to be realized during transition.
    """
    cur_tax = current_xray.get("tax_efficiency", {})
    cur_gains = cur_tax.get("unrealized_gains", 0)
    cur_losses = cur_tax.get("unrealized_losses", 0)

    # Estimate that ~50% of current positions would need to change
    # (simplified heuristic; real implementation would compare holdings)
    estimated_turnover_pct = 50.0

    gains_to_realize = cur_gains * estimated_turnover_pct / 100
    losses_to_offset = min(cur_losses * estimated_turnover_pct / 100, gains_to_realize)
    net_taxable_gain = max(0, gains_to_realize - losses_to_offset)

    # Assume blended rate of 25% (mix of LTCG and STCG)
    blended_tax_rate = 0.25
    estimated_tax_cost = round(net_taxable_gain * blended_tax_rate, 2)

    return {
        "estimated_turnover_pct": estimated_turnover_pct,
        "gains_to_realize": round(gains_to_realize, 2),
        "losses_to_offset": round(losses_to_offset, 2),
        "net_taxable_gain": round(net_taxable_gain, 2),
        "blended_tax_rate": blended_tax_rate,
        "estimated_tax_cost": estimated_tax_cost,
        "note": (
            "This is a simplified estimate. Actual tax impact depends on "
            "specific lots sold, holding periods, and client tax rates."
        ),
    }
