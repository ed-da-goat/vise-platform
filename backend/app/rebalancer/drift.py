"""
Drift calculator for portfolio rebalancing.

Compares current holding weights vs target allocation weights
and produces drift analysis with status indicators.
"""

from decimal import Decimal


def calculate_drift(
    holdings: list,
    target_allocations: list,
) -> list[dict]:
    """
    Compare current holding weights vs target allocation weights.

    Args:
        holdings: List of Holding ORM objects or dicts with asset_class and market_value/weight_pct.
        target_allocations: List of TargetAllocation ORM objects or dicts with asset_class and target_pct.

    Returns:
        List of {asset_class, current_pct, target_pct, drift_pct, status}
        where status is 'aligned' (<2% drift), 'warning' (2-5%), or 'critical' (>5%).
    """
    # Aggregate current weights by asset class
    current_by_class: dict[str, float] = {}
    total_value = 0.0

    for h in holdings:
        asset_class = _get_attr(h, "asset_class")
        market_value = float(_get_attr(h, "market_value") or 0)
        total_value += market_value
        current_by_class[asset_class] = current_by_class.get(asset_class, 0.0) + market_value

    # Convert to percentages
    current_pcts: dict[str, float] = {}
    if total_value > 0:
        for ac, mv in current_by_class.items():
            current_pcts[ac] = round((mv / total_value) * 100, 4)
    else:
        # If no holdings value, use weight_pct from holdings directly
        for h in holdings:
            asset_class = _get_attr(h, "asset_class")
            weight = float(_get_attr(h, "weight_pct") or 0)
            current_pcts[asset_class] = current_pcts.get(asset_class, 0.0) + weight

    # Build target map
    target_map: dict[str, float] = {}
    for ta in target_allocations:
        ac = _get_attr(ta, "asset_class")
        pct = float(_get_attr(ta, "target_pct") or 0)
        target_map[ac] = target_map.get(ac, 0.0) + pct

    # Union of all asset classes from both current and target
    all_classes = set(current_pcts.keys()) | set(target_map.keys())

    results = []
    for ac in sorted(all_classes):
        current = current_pcts.get(ac, 0.0)
        target = target_map.get(ac, 0.0)
        drift = round(current - target, 4)
        abs_drift = abs(drift)

        if abs_drift < 2.0:
            status = "aligned"
        elif abs_drift < 5.0:
            status = "warning"
        else:
            status = "critical"

        results.append({
            "asset_class": ac,
            "current_pct": round(current, 2),
            "target_pct": round(target, 2),
            "drift_pct": round(drift, 2),
            "status": status,
        })

    return results


def calculate_portfolio_drift_score(drift_results: list[dict]) -> float:
    """
    Overall drift score: weighted average of absolute drifts.

    The score is computed as the sum of absolute drift percentages,
    normalized to a 0-100 scale where 0 is perfectly aligned and
    100 represents maximum possible drift.

    A portfolio with all asset classes perfectly on target scores 0.
    The theoretical maximum is 200 (100% in wrong class, 0% in target),
    so we cap and normalize accordingly.

    Args:
        drift_results: Output from calculate_drift().

    Returns:
        Float 0-100 where 0 is perfect alignment and 100 is maximum drift.
    """
    if not drift_results:
        return 0.0

    total_abs_drift = sum(abs(d["drift_pct"]) for d in drift_results)

    # Normalize: sum of absolute drifts has a theoretical max of 200%
    # (e.g., 100% in one class that should be 0%, and 0% in one that should be 100%).
    # We scale to 0-100 range, capping at 100.
    score = min((total_abs_drift / 200.0) * 100.0, 100.0)

    return round(score, 2)


def _get_attr(obj, name):
    """Helper to get attribute from either ORM object or dict."""
    if isinstance(obj, dict):
        return obj.get(name)
    return getattr(obj, name, None)
