"""
Portfolio Construction Engine.

Generates target allocations based on risk profile, factor tilts,
restrictions, and ESG preferences. Also contains ETF-to-holdings
mapping for direct indexing support.
"""

from copy import deepcopy
from typing import Optional


# ─── Base Allocations by Risk Profile ───────────────────────────────────────

BASE_ALLOCATIONS: dict[str, dict[str, float]] = {
    "conservative": {
        "equity": 20.0,
        "fixed_income": 70.0,
        "cash": 10.0,
    },
    "moderate_conservative": {
        "equity": 35.0,
        "fixed_income": 50.0,
        "cash": 10.0,
        "alternative": 5.0,
    },
    "moderate": {
        "equity": 50.0,
        "fixed_income": 40.0,
        "cash": 5.0,
        "alternative": 5.0,
    },
    "moderate_aggressive": {
        "equity": 65.0,
        "fixed_income": 20.0,
        "cash": 5.0,
        "alternative": 10.0,
    },
    "aggressive": {
        "equity": 85.0,
        "fixed_income": 5.0,
        "cash": 5.0,
        "alternative": 5.0,
    },
}


# ─── Equity Sub-Allocation Defaults ────────────────────────────────────────
# These are the default sub-allocations within the equity sleeve.
# Factor tilts modify these weights.

EQUITY_SUB_DEFAULTS: dict[str, float] = {
    "us_large_cap_blend": 0.40,
    "us_large_cap_value": 0.10,
    "us_large_cap_growth": 0.10,
    "us_mid_cap": 0.10,
    "us_small_cap": 0.05,
    "international_developed": 0.15,
    "international_emerging": 0.10,
}


# ─── Factor Tilt Mappings ──────────────────────────────────────────────────
# Each factor maps to sub-allocation adjustments (positive = increase, negative = decrease).

FACTOR_TILT_EFFECTS: dict[str, dict[str, float]] = {
    "value": {
        "us_large_cap_value": 0.08,
        "us_large_cap_blend": -0.04,
        "us_large_cap_growth": -0.04,
    },
    "growth": {
        "us_large_cap_growth": 0.08,
        "us_large_cap_blend": -0.04,
        "us_large_cap_value": -0.04,
    },
    "momentum": {
        "us_large_cap_growth": 0.04,
        "us_large_cap_blend": 0.02,
        "us_small_cap": -0.03,
        "international_emerging": -0.03,
    },
    "quality": {
        "us_large_cap_blend": 0.04,
        "us_large_cap_value": 0.02,
        "us_small_cap": -0.03,
        "international_emerging": -0.03,
    },
    "low_vol": {
        "us_large_cap_value": 0.04,
        "us_large_cap_blend": 0.02,
        "us_small_cap": -0.03,
        "international_emerging": -0.03,
    },
    "dividend": {
        "us_large_cap_value": 0.06,
        "us_large_cap_blend": 0.02,
        "us_large_cap_growth": -0.05,
        "us_small_cap": -0.03,
    },
}


# ─── ETF Holdings Map (Direct Indexing) ────────────────────────────────────
# Top 25 holdings for major ETFs. Weights approximate real-world allocations.

ETF_HOLDINGS_MAP: dict[str, list[dict]] = {
    "SPY": [
        {"ticker": "AAPL", "weight": 7.1, "sector": "Technology"},
        {"ticker": "MSFT", "weight": 6.8, "sector": "Technology"},
        {"ticker": "AMZN", "weight": 3.5, "sector": "Consumer Discretionary"},
        {"ticker": "NVDA", "weight": 3.3, "sector": "Technology"},
        {"ticker": "GOOGL", "weight": 2.1, "sector": "Communication Services"},
        {"ticker": "GOOG", "weight": 1.8, "sector": "Communication Services"},
        {"ticker": "META", "weight": 2.4, "sector": "Communication Services"},
        {"ticker": "TSLA", "weight": 1.9, "sector": "Consumer Discretionary"},
        {"ticker": "BRK.B", "weight": 1.7, "sector": "Financials"},
        {"ticker": "UNH", "weight": 1.4, "sector": "Healthcare"},
        {"ticker": "JNJ", "weight": 1.2, "sector": "Healthcare"},
        {"ticker": "V", "weight": 1.1, "sector": "Financials"},
        {"ticker": "XOM", "weight": 1.1, "sector": "Energy"},
        {"ticker": "JPM", "weight": 1.2, "sector": "Financials"},
        {"ticker": "PG", "weight": 1.0, "sector": "Consumer Staples"},
        {"ticker": "MA", "weight": 0.9, "sector": "Financials"},
        {"ticker": "HD", "weight": 0.9, "sector": "Consumer Discretionary"},
        {"ticker": "CVX", "weight": 0.8, "sector": "Energy"},
        {"ticker": "LLY", "weight": 0.9, "sector": "Healthcare"},
        {"ticker": "ABBV", "weight": 0.8, "sector": "Healthcare"},
        {"ticker": "MRK", "weight": 0.7, "sector": "Healthcare"},
        {"ticker": "AVGO", "weight": 0.8, "sector": "Technology"},
        {"ticker": "PEP", "weight": 0.6, "sector": "Consumer Staples"},
        {"ticker": "KO", "weight": 0.6, "sector": "Consumer Staples"},
        {"ticker": "COST", "weight": 0.6, "sector": "Consumer Staples"},
    ],
    "QQQ": [
        {"ticker": "AAPL", "weight": 12.5, "sector": "Technology"},
        {"ticker": "MSFT", "weight": 11.8, "sector": "Technology"},
        {"ticker": "AMZN", "weight": 6.2, "sector": "Consumer Discretionary"},
        {"ticker": "NVDA", "weight": 5.8, "sector": "Technology"},
        {"ticker": "META", "weight": 4.3, "sector": "Communication Services"},
        {"ticker": "GOOGL", "weight": 3.7, "sector": "Communication Services"},
        {"ticker": "GOOG", "weight": 3.2, "sector": "Communication Services"},
        {"ticker": "TSLA", "weight": 3.4, "sector": "Consumer Discretionary"},
        {"ticker": "AVGO", "weight": 2.8, "sector": "Technology"},
        {"ticker": "ADBE", "weight": 1.8, "sector": "Technology"},
        {"ticker": "COST", "weight": 1.7, "sector": "Consumer Staples"},
        {"ticker": "PEP", "weight": 1.6, "sector": "Consumer Staples"},
        {"ticker": "CSCO", "weight": 1.5, "sector": "Technology"},
        {"ticker": "NFLX", "weight": 1.4, "sector": "Communication Services"},
        {"ticker": "AMD", "weight": 1.3, "sector": "Technology"},
        {"ticker": "CMCSA", "weight": 1.2, "sector": "Communication Services"},
        {"ticker": "INTC", "weight": 1.1, "sector": "Technology"},
        {"ticker": "QCOM", "weight": 1.0, "sector": "Technology"},
        {"ticker": "TXN", "weight": 1.0, "sector": "Technology"},
        {"ticker": "INTU", "weight": 0.9, "sector": "Technology"},
        {"ticker": "HON", "weight": 0.9, "sector": "Industrials"},
        {"ticker": "AMGN", "weight": 0.9, "sector": "Healthcare"},
        {"ticker": "AMAT", "weight": 0.8, "sector": "Technology"},
        {"ticker": "ISRG", "weight": 0.8, "sector": "Healthcare"},
        {"ticker": "SBUX", "weight": 0.7, "sector": "Consumer Discretionary"},
    ],
    "VTI": [
        {"ticker": "AAPL", "weight": 6.4, "sector": "Technology"},
        {"ticker": "MSFT", "weight": 6.1, "sector": "Technology"},
        {"ticker": "AMZN", "weight": 3.1, "sector": "Consumer Discretionary"},
        {"ticker": "NVDA", "weight": 2.9, "sector": "Technology"},
        {"ticker": "GOOGL", "weight": 1.9, "sector": "Communication Services"},
        {"ticker": "GOOG", "weight": 1.6, "sector": "Communication Services"},
        {"ticker": "META", "weight": 2.2, "sector": "Communication Services"},
        {"ticker": "TSLA", "weight": 1.7, "sector": "Consumer Discretionary"},
        {"ticker": "BRK.B", "weight": 1.5, "sector": "Financials"},
        {"ticker": "UNH", "weight": 1.3, "sector": "Healthcare"},
        {"ticker": "JNJ", "weight": 1.1, "sector": "Healthcare"},
        {"ticker": "V", "weight": 1.0, "sector": "Financials"},
        {"ticker": "XOM", "weight": 1.0, "sector": "Energy"},
        {"ticker": "JPM", "weight": 1.1, "sector": "Financials"},
        {"ticker": "PG", "weight": 0.9, "sector": "Consumer Staples"},
        {"ticker": "MA", "weight": 0.8, "sector": "Financials"},
        {"ticker": "HD", "weight": 0.8, "sector": "Consumer Discretionary"},
        {"ticker": "CVX", "weight": 0.7, "sector": "Energy"},
        {"ticker": "LLY", "weight": 0.8, "sector": "Healthcare"},
        {"ticker": "ABBV", "weight": 0.7, "sector": "Healthcare"},
        {"ticker": "MRK", "weight": 0.6, "sector": "Healthcare"},
        {"ticker": "AVGO", "weight": 0.7, "sector": "Technology"},
        {"ticker": "PEP", "weight": 0.5, "sector": "Consumer Staples"},
        {"ticker": "KO", "weight": 0.5, "sector": "Consumer Staples"},
        {"ticker": "COST", "weight": 0.5, "sector": "Consumer Staples"},
    ],
}


# ─── Construction Functions ─────────────────────────────────────────────────


def generate_target_allocation(
    risk_profile: str,
    factor_tilts: Optional[dict] = None,
    restrictions: Optional[dict] = None,
    esg_preferences: Optional[dict] = None,
) -> list[dict]:
    """
    Generate target allocation percentages per asset class for a given risk profile.

    Args:
        risk_profile: One of conservative, moderate_conservative, moderate,
                      moderate_aggressive, aggressive.
        factor_tilts: Dict of factor name -> modifier float (-0.1 to +0.1).
                      Supported factors: value, growth, momentum, quality,
                      low_vol, dividend.
        restrictions: Dict with optional keys:
                      - excluded_sectors: list[str]
                      - excluded_tickers: list[str]
                      - excluded_asset_classes: list[str]
        esg_preferences: Dict with optional keys:
                         - exclude_categories: list[str] (e.g., "fossil_fuels",
                           "tobacco", "weapons")
                         - min_esg_score: int

    Returns:
        List of dicts with keys: asset_class, target_pct, sub_class (optional),
        and restriction flags if applicable.
    """
    profile = risk_profile.lower().replace(" ", "_")
    if profile not in BASE_ALLOCATIONS:
        raise ValueError(
            f"Unknown risk profile: {risk_profile}. "
            f"Valid profiles: {', '.join(BASE_ALLOCATIONS.keys())}"
        )

    base = deepcopy(BASE_ALLOCATIONS[profile])

    # Handle excluded asset classes by redistributing weight
    if restrictions and "excluded_asset_classes" in restrictions:
        excluded = {ac.lower() for ac in restrictions["excluded_asset_classes"]}
        excluded_weight = sum(base.get(ac, 0) for ac in excluded)
        for ac in excluded:
            base.pop(ac, None)
        if base and excluded_weight > 0:
            remaining_total = sum(base.values())
            if remaining_total > 0:
                scale = (remaining_total + excluded_weight) / remaining_total
                for ac in base:
                    base[ac] *= scale

    # Build top-level allocations
    allocations: list[dict] = []
    for asset_class, pct in base.items():
        allocations.append({
            "asset_class": asset_class,
            "target_pct": round(pct, 2),
        })

    # Generate equity sub-allocations and apply factor tilts
    equity_alloc = next((a for a in allocations if a["asset_class"] == "equity"), None)
    if equity_alloc:
        equity_pct = equity_alloc["target_pct"]
        sub_allocs = deepcopy(EQUITY_SUB_DEFAULTS)

        if factor_tilts:
            sub_allocs = apply_factor_tilts_to_subs(sub_allocs, factor_tilts)

        for sub_class, weight in sub_allocs.items():
            allocations.append({
                "asset_class": "equity",
                "sub_class": sub_class,
                "target_pct": round(equity_pct * weight, 2),
            })

    # Mark restrictions
    if restrictions:
        excluded_sectors = {
            s.lower() for s in restrictions.get("excluded_sectors", [])
        }
        excluded_tickers = {
            t.upper() for t in restrictions.get("excluded_tickers", [])
        }
        for alloc in allocations:
            alloc["excluded_sectors"] = list(excluded_sectors) if excluded_sectors else []
            alloc["excluded_tickers"] = list(excluded_tickers) if excluded_tickers else []

    # Mark ESG preferences
    if esg_preferences:
        for alloc in allocations:
            alloc["esg_preferences"] = esg_preferences

    return allocations


def apply_factor_tilts_to_subs(
    sub_allocations: dict[str, float],
    tilts: dict,
) -> dict[str, float]:
    """
    Apply factor tilts to equity sub-allocation weights.

    Each tilt is a float modifier (-0.1 to +0.1) that shifts sub-allocation
    weight according to FACTOR_TILT_EFFECTS mapping.

    Args:
        sub_allocations: Dict of sub_class -> weight (summing to 1.0).
        tilts: Dict of factor name -> modifier float.

    Returns:
        Adjusted sub-allocations, re-normalized to sum to 1.0.
    """
    adjusted = deepcopy(sub_allocations)

    for factor_name, modifier in tilts.items():
        # Clamp modifier to [-0.1, 0.1]
        modifier = max(-0.1, min(0.1, float(modifier)))
        effects = FACTOR_TILT_EFFECTS.get(factor_name.lower(), {})
        for sub_class, effect in effects.items():
            if sub_class in adjusted:
                adjusted[sub_class] += effect * modifier

    # Ensure no sub-allocation goes below 0.01 (1%)
    for key in adjusted:
        adjusted[key] = max(0.01, adjusted[key])

    # Re-normalize to sum to 1.0
    total = sum(adjusted.values())
    if total > 0:
        for key in adjusted:
            adjusted[key] = adjusted[key] / total

    return adjusted


def apply_factor_tilts(
    base_allocations: list[dict],
    tilts: dict,
) -> list[dict]:
    """
    Adjust equity allocation entries by factor tilts.

    This is the public API that works on the full allocation list format.

    Args:
        base_allocations: List of {asset_class, target_pct, sub_class?} dicts.
        tilts: Dict of factor name -> modifier float (-0.1 to +0.1).

    Returns:
        Updated allocation list with equity sub-allocations adjusted.
    """
    result = deepcopy(base_allocations)

    # Find equity entries with sub_class
    equity_subs = [a for a in result if a["asset_class"] == "equity" and "sub_class" in a]
    if not equity_subs:
        return result

    # Build sub-allocation weights from current values
    total_equity = sum(a["target_pct"] for a in equity_subs)
    if total_equity <= 0:
        return result

    sub_weights = {
        a["sub_class"]: a["target_pct"] / total_equity
        for a in equity_subs
    }

    # Apply tilts
    adjusted_weights = apply_factor_tilts_to_subs(sub_weights, tilts)

    # Write back
    for alloc in equity_subs:
        sub = alloc["sub_class"]
        if sub in adjusted_weights:
            alloc["target_pct"] = round(total_equity * adjusted_weights[sub], 2)

    return result
