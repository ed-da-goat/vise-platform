"""
Portfolio X-Ray Engine.

Comprehensive portfolio analysis covering asset class breakdown, sector exposure,
geographic exposure, factor exposure, fee analysis, tax efficiency, concentration
risk, income analysis, and rule-based talking points generation.
"""

from datetime import datetime, timezone
from decimal import Decimal
from typing import Optional


# ─── Ticker Classification Maps ──────────────────────────────────────────────

TICKER_SECTOR_MAP: dict[str, str] = {
    "AAPL": "Technology",
    "MSFT": "Technology",
    "GOOGL": "Technology",
    "GOOG": "Technology",
    "AMZN": "Consumer Discretionary",
    "NVDA": "Technology",
    "META": "Technology",
    "TSLA": "Consumer Discretionary",
    "AMD": "Technology",
    "AVGO": "Technology",
    "ADBE": "Technology",
    "CSCO": "Technology",
    "INTC": "Technology",
    "QCOM": "Technology",
    "TXN": "Technology",
    "INTU": "Technology",
    "AMAT": "Technology",
    "NFLX": "Communication Services",
    "BRK.B": "Financials",
    "JPM": "Financials",
    "V": "Financials",
    "MA": "Financials",
    "SOFI": "Financials",
    "COIN": "Financials",
    "UNH": "Healthcare",
    "JNJ": "Healthcare",
    "LLY": "Healthcare",
    "ABBV": "Healthcare",
    "MRK": "Healthcare",
    "AMGN": "Healthcare",
    "ISRG": "Healthcare",
    "PG": "Consumer Staples",
    "PEP": "Consumer Staples",
    "KO": "Consumer Staples",
    "COST": "Consumer Staples",
    "HD": "Consumer Discretionary",
    "SBUX": "Consumer Discretionary",
    "XOM": "Energy",
    "CVX": "Energy",
    "HON": "Industrials",
    "CMCSA": "Communication Services",
    "SPY": "Diversified",
    "QQQ": "Technology",
    "VTI": "Diversified",
    "VXUS": "International",
    "IXUS": "International",
    "AGG": "Fixed Income",
    "BND": "Fixed Income",
    "TLT": "Fixed Income",
    "VCSH": "Fixed Income",
    "LQD": "Fixed Income",
    "GLD": "Commodities",
    "VNQ": "Real Estate",
    "SCHD": "Diversified",
    "ARKK": "Technology",
    "IVV": "Diversified",
    "ITOT": "Diversified",
    "QQQM": "Technology",
}

TICKER_GEO_MAP: dict[str, str] = {
    "VXUS": "international",
    "IXUS": "international",
    "EFA": "international",
    "VEA": "international",
    "VWO": "emerging",
    "EEM": "emerging",
    "IEMG": "emerging",
}

TICKER_EXPENSE_RATIO: dict[str, float] = {
    "SPY": 0.0945,
    "QQQ": 0.20,
    "QQQM": 0.15,
    "VTI": 0.03,
    "VXUS": 0.07,
    "IXUS": 0.07,
    "AGG": 0.03,
    "BND": 0.03,
    "TLT": 0.15,
    "GLD": 0.40,
    "VNQ": 0.12,
    "SCHD": 0.06,
    "ARKK": 0.75,
    "IVV": 0.03,
    "ITOT": 0.03,
    "VCSH": 0.04,
    "LQD": 0.14,
}

# Estimated dividend yield by ticker (annual %)
TICKER_YIELD_MAP: dict[str, float] = {
    "SPY": 1.4,
    "QQQ": 0.6,
    "VTI": 1.5,
    "VXUS": 3.0,
    "AGG": 3.5,
    "BND": 3.4,
    "TLT": 3.0,
    "VCSH": 3.8,
    "LQD": 4.2,
    "GLD": 0.0,
    "VNQ": 3.8,
    "SCHD": 3.5,
    "ARKK": 0.0,
    "IVV": 1.4,
    "ITOT": 1.5,
    "IXUS": 3.0,
}

# Factor exposure estimates by asset class (0.0 - 1.0 scale)
ASSET_CLASS_FACTOR_DEFAULTS: dict[str, dict[str, float]] = {
    "equity": {"value": 0.4, "growth": 0.5, "quality": 0.5, "momentum": 0.4, "low_vol": 0.3, "size": 0.6},
    "fixed_income": {"value": 0.2, "growth": 0.1, "quality": 0.7, "momentum": 0.2, "low_vol": 0.8, "size": 0.3},
    "cash": {"value": 0.0, "growth": 0.0, "quality": 1.0, "momentum": 0.0, "low_vol": 1.0, "size": 0.0},
    "alternative": {"value": 0.3, "growth": 0.3, "quality": 0.3, "momentum": 0.3, "low_vol": 0.2, "size": 0.4},
    "real_estate": {"value": 0.6, "growth": 0.3, "quality": 0.4, "momentum": 0.3, "low_vol": 0.4, "size": 0.5},
    "commodity": {"value": 0.2, "growth": 0.1, "quality": 0.2, "momentum": 0.5, "low_vol": 0.2, "size": 0.2},
    "crypto": {"value": 0.1, "growth": 0.7, "quality": 0.1, "momentum": 0.6, "low_vol": 0.0, "size": 0.2},
    "other": {"value": 0.3, "growth": 0.3, "quality": 0.3, "momentum": 0.3, "low_vol": 0.3, "size": 0.3},
}

# Ticker-specific factor overrides for well-known funds
TICKER_FACTOR_OVERRIDES: dict[str, dict[str, float]] = {
    "SCHD": {"value": 0.8, "growth": 0.2, "quality": 0.7, "momentum": 0.3, "low_vol": 0.6, "size": 0.7},
    "QQQ": {"value": 0.2, "growth": 0.8, "quality": 0.6, "momentum": 0.7, "low_vol": 0.2, "size": 0.8},
    "ARKK": {"value": 0.1, "growth": 0.9, "quality": 0.2, "momentum": 0.5, "low_vol": 0.1, "size": 0.3},
    "VNQ": {"value": 0.6, "growth": 0.3, "quality": 0.4, "momentum": 0.3, "low_vol": 0.4, "size": 0.5},
    "GLD": {"value": 0.2, "growth": 0.1, "quality": 0.2, "momentum": 0.5, "low_vol": 0.3, "size": 0.0},
}


# ─── Helper Functions ────────────────────────────────────────────────────────


def _safe_float(val) -> float:
    """Convert Decimal/int/float/None to float safely."""
    if val is None:
        return 0.0
    if isinstance(val, Decimal):
        return float(val)
    return float(val)


def _get_sector(holding) -> str:
    """Determine sector for a holding, using the holding's own sector field first."""
    if hasattr(holding, "sector") and holding.sector:
        return holding.sector
    ticker = _get_ticker(holding)
    if ticker and ticker in TICKER_SECTOR_MAP:
        return TICKER_SECTOR_MAP[ticker]
    # Default sector based on asset class
    ac = _get_asset_class(holding)
    if ac in ("fixed_income",):
        return "Fixed Income"
    if ac in ("cash",):
        return "Cash"
    if ac in ("real_estate",):
        return "Real Estate"
    if ac in ("commodity",):
        return "Commodities"
    return "Other"


def _get_ticker(holding) -> Optional[str]:
    """Extract ticker string from a holding object or dict."""
    if isinstance(holding, dict):
        return holding.get("ticker")
    return getattr(holding, "ticker", None)


def _get_asset_class(holding) -> str:
    """Extract asset class string from a holding object or dict."""
    if isinstance(holding, dict):
        ac = holding.get("asset_class", "other")
    else:
        ac = getattr(holding, "asset_class", "other")
    if hasattr(ac, "value"):
        return ac.value
    return str(ac)


def _get_market_value(holding) -> float:
    """Extract market value from a holding object or dict."""
    if isinstance(holding, dict):
        return _safe_float(holding.get("market_value", 0))
    return _safe_float(getattr(holding, "market_value", 0))


def _get_geo(holding) -> str:
    """Determine geographic exposure for a holding."""
    ticker = _get_ticker(holding)
    if ticker and ticker in TICKER_GEO_MAP:
        return TICKER_GEO_MAP[ticker]
    ac = _get_asset_class(holding)
    if ac in ("commodity", "crypto"):
        return "global"
    return "us"


# ─── X-Ray Generation ────────────────────────────────────────────────────────


def generate_xray(holdings: list, total_value: float) -> dict:
    """
    Comprehensive portfolio analysis.

    Args:
        holdings: List of Holding ORM objects or dicts with keys:
                  ticker, security_name, asset_class, market_value, cost_basis,
                  unrealized_gain_loss, weight_pct, expense_ratio, sector, etc.
        total_value: Total portfolio market value.

    Returns:
        Dict with keys: asset_class_breakdown, sector_breakdown, geographic_breakdown,
        factor_exposure, fee_analysis, tax_efficiency, concentration_risk,
        income_analysis, overall_score, talking_points, analyzed_at.
    """
    if total_value <= 0:
        total_value = sum(_get_market_value(h) for h in holdings) or 1.0

    # ── Asset Class Breakdown ──
    asset_class_totals: dict[str, float] = {}
    for h in holdings:
        ac = _get_asset_class(h)
        mv = _get_market_value(h)
        asset_class_totals[ac] = asset_class_totals.get(ac, 0.0) + mv

    asset_class_breakdown = {
        ac: round(mv / total_value * 100, 2)
        for ac, mv in sorted(asset_class_totals.items(), key=lambda x: -x[1])
    }

    # ── Sector Breakdown ──
    sector_totals: dict[str, float] = {}
    for h in holdings:
        sector = _get_sector(h)
        mv = _get_market_value(h)
        sector_totals[sector] = sector_totals.get(sector, 0.0) + mv

    sector_breakdown = {
        s: round(mv / total_value * 100, 2)
        for s, mv in sorted(sector_totals.items(), key=lambda x: -x[1])
    }

    # ── Geographic Breakdown ──
    geo_totals: dict[str, float] = {}
    for h in holdings:
        geo = _get_geo(h)
        mv = _get_market_value(h)
        geo_totals[geo] = geo_totals.get(geo, 0.0) + mv

    geographic_breakdown = {
        g: round(mv / total_value * 100, 2)
        for g, mv in sorted(geo_totals.items(), key=lambda x: -x[1])
    }

    # ── Factor Exposure (weighted average) ──
    factor_totals: dict[str, float] = {}
    total_weight_for_factors = 0.0

    for h in holdings:
        mv = _get_market_value(h)
        weight = mv / total_value if total_value > 0 else 0
        total_weight_for_factors += weight

        ticker = _get_ticker(h)
        ac = _get_asset_class(h)

        # Use ticker override if available, else asset class default
        if ticker and ticker in TICKER_FACTOR_OVERRIDES:
            factors = TICKER_FACTOR_OVERRIDES[ticker]
        else:
            factors = ASSET_CLASS_FACTOR_DEFAULTS.get(ac, ASSET_CLASS_FACTOR_DEFAULTS["other"])

        for factor, score in factors.items():
            factor_totals[factor] = factor_totals.get(factor, 0.0) + score * weight

    factor_exposure = {
        f: round(v / max(total_weight_for_factors, 0.001), 2)
        for f, v in factor_totals.items()
    }

    # ── Fee Analysis ──
    weighted_expense_sum = 0.0
    expense_weight_sum = 0.0
    for h in holdings:
        mv = _get_market_value(h)
        weight = mv / total_value if total_value > 0 else 0
        ticker = _get_ticker(h)

        # Try holding's own expense_ratio, then lookup table
        er = None
        if isinstance(h, dict):
            er = h.get("expense_ratio")
        else:
            er = getattr(h, "expense_ratio", None)

        if er is None and ticker:
            er = TICKER_EXPENSE_RATIO.get(ticker)

        if er is not None:
            er_float = _safe_float(er)
            weighted_expense_sum += er_float * weight
            expense_weight_sum += weight

    weighted_avg_expense_ratio = round(
        weighted_expense_sum / max(expense_weight_sum, 0.001), 4
    )
    total_annual_cost = round(total_value * weighted_avg_expense_ratio / 100, 2)
    # 10-year compounding fee drag estimate (simplified)
    fee_drag_10yr = round(total_value * (1 - (1 - weighted_avg_expense_ratio / 100) ** 10), 2)

    fee_analysis = {
        "weighted_avg_expense_ratio": weighted_avg_expense_ratio,
        "total_annual_cost": total_annual_cost,
        "fee_drag_10yr": fee_drag_10yr,
    }

    # ── Tax Efficiency ──
    total_unrealized_gains = 0.0
    total_unrealized_losses = 0.0

    for h in holdings:
        if isinstance(h, dict):
            ugl = _safe_float(h.get("unrealized_gain_loss"))
        else:
            ugl = _safe_float(getattr(h, "unrealized_gain_loss", None))

        if ugl > 0:
            total_unrealized_gains += ugl
        elif ugl < 0:
            total_unrealized_losses += abs(ugl)

    # Tax efficiency score: higher is better. Penalize large embedded gains,
    # reward loss harvesting opportunities.
    gain_ratio = total_unrealized_gains / max(total_value, 1.0)
    # Score: 100 if no embedded gains, decreasing as gains grow relative to portfolio
    raw_score = max(0, 100 - gain_ratio * 200)
    # Bonus for available losses (up to 10 points)
    loss_bonus = min(10, (total_unrealized_losses / max(total_value, 1.0)) * 100)
    tax_efficiency_score = min(100, round(raw_score + loss_bonus))

    tax_efficiency = {
        "unrealized_gains": round(total_unrealized_gains, 2),
        "unrealized_losses": round(total_unrealized_losses, 2),
        "net_unrealized": round(total_unrealized_gains - total_unrealized_losses, 2),
        "tax_efficiency_score": tax_efficiency_score,
    }

    # ── Concentration Risk ──
    holding_values = []
    for h in holdings:
        mv = _get_market_value(h)
        ticker = _get_ticker(h)
        name = ""
        if isinstance(h, dict):
            name = h.get("security_name", ticker or "Unknown")
        else:
            name = getattr(h, "security_name", ticker or "Unknown")
        holding_values.append({"name": name, "ticker": ticker, "value": mv})

    holding_values.sort(key=lambda x: -x["value"])
    holding_weights = [hv["value"] / max(total_value, 1.0) for hv in holding_values]

    top_5_pct = round(sum(holding_weights[:5]) * 100, 2) if len(holding_weights) >= 5 else round(sum(holding_weights) * 100, 2)
    top_10_pct = round(sum(holding_weights[:10]) * 100, 2) if len(holding_weights) >= 10 else round(sum(holding_weights) * 100, 2)

    # Herfindahl-Hirschman Index (sum of squared weights, 0-10000 scale)
    herfindahl_index = round(sum(w ** 2 for w in holding_weights) * 10000, 2)

    largest_holding = None
    if holding_values:
        largest = holding_values[0]
        largest_holding = {
            "name": largest["name"],
            "ticker": largest["ticker"],
            "weight_pct": round(largest["value"] / max(total_value, 1.0) * 100, 2),
        }

    concentration_risk = {
        "top_5_pct": top_5_pct,
        "top_10_pct": top_10_pct,
        "herfindahl_index": herfindahl_index,
        "largest_holding": largest_holding,
        "num_holdings": len(holdings),
    }

    # ── Income Analysis ──
    estimated_annual_income = 0.0
    for h in holdings:
        mv = _get_market_value(h)
        ticker = _get_ticker(h)

        # Check holding's own annual_income field first
        ann_income = None
        if isinstance(h, dict):
            ann_income = h.get("annual_income")
        else:
            ann_income = getattr(h, "annual_income", None)

        if ann_income is not None:
            estimated_annual_income += _safe_float(ann_income)
        elif ticker and ticker in TICKER_YIELD_MAP:
            estimated_annual_income += mv * TICKER_YIELD_MAP[ticker] / 100
        else:
            # Default: assume ~1.5% yield for equity, ~3.5% for fixed income, 0% for others
            ac = _get_asset_class(h)
            if ac == "equity":
                estimated_annual_income += mv * 0.015
            elif ac == "fixed_income":
                estimated_annual_income += mv * 0.035
            elif ac in ("real_estate",):
                estimated_annual_income += mv * 0.035

    estimated_yield = round(estimated_annual_income / max(total_value, 1.0) * 100, 2)

    income_analysis = {
        "estimated_yield": estimated_yield,
        "annual_income": round(estimated_annual_income, 2),
    }

    # ── Overall Score (composite 0-100) ──
    # Weighted composite of: diversification, fees, tax efficiency, concentration
    diversification_score = _compute_diversification_score(
        asset_class_breakdown, sector_breakdown, geographic_breakdown, len(holdings)
    )
    fee_score = _compute_fee_score(weighted_avg_expense_ratio)
    concentration_score = _compute_concentration_score(top_5_pct, herfindahl_index)

    overall_score = round(
        diversification_score * 0.30
        + fee_score * 0.25
        + tax_efficiency_score * 0.25
        + concentration_score * 0.20
    )
    overall_score = max(0, min(100, overall_score))

    # ── Build result ──
    xray_data = {
        "asset_class_breakdown": asset_class_breakdown,
        "sector_breakdown": sector_breakdown,
        "geographic_breakdown": geographic_breakdown,
        "factor_exposure": factor_exposure,
        "fee_analysis": fee_analysis,
        "tax_efficiency": tax_efficiency,
        "concentration_risk": concentration_risk,
        "income_analysis": income_analysis,
        "overall_score": overall_score,
        "analyzed_at": datetime.now(timezone.utc).isoformat(),
    }

    # Generate talking points
    xray_data["talking_points"] = generate_talking_points(xray_data)

    return xray_data


# ─── Sub-Score Functions ─────────────────────────────────────────────────────


def _compute_diversification_score(
    asset_class_breakdown: dict,
    sector_breakdown: dict,
    geographic_breakdown: dict,
    num_holdings: int,
) -> float:
    """Score diversification from 0-100.

    Rewards: multiple asset classes, multiple sectors, international exposure,
    more holdings.
    """
    score = 0.0

    # Asset class diversity: more classes = better (up to 30 points)
    num_classes = len(asset_class_breakdown)
    score += min(30, num_classes * 7)

    # Sector diversity: more sectors = better (up to 25 points)
    num_sectors = len(sector_breakdown)
    score += min(25, num_sectors * 3)

    # Geographic diversity: international exposure (up to 25 points)
    intl_pct = geographic_breakdown.get("international", 0) + geographic_breakdown.get("emerging", 0)
    if intl_pct > 0:
        score += min(25, intl_pct * 1.0)
    else:
        score += 5  # Some base credit for having any portfolio

    # Number of holdings (up to 20 points)
    if num_holdings >= 30:
        score += 20
    elif num_holdings >= 15:
        score += 15
    elif num_holdings >= 10:
        score += 12
    elif num_holdings >= 5:
        score += 8
    else:
        score += max(2, num_holdings * 2)

    return min(100, score)


def _compute_fee_score(weighted_avg_expense_ratio: float) -> float:
    """Score fee efficiency from 0-100. Lower fees = higher score."""
    if weighted_avg_expense_ratio <= 0.03:
        return 100
    if weighted_avg_expense_ratio <= 0.05:
        return 95
    if weighted_avg_expense_ratio <= 0.10:
        return 85
    if weighted_avg_expense_ratio <= 0.20:
        return 70
    if weighted_avg_expense_ratio <= 0.40:
        return 50
    if weighted_avg_expense_ratio <= 0.60:
        return 30
    if weighted_avg_expense_ratio <= 0.80:
        return 15
    return 5


def _compute_concentration_score(top_5_pct: float, herfindahl: float) -> float:
    """Score concentration risk from 0-100. Lower concentration = higher score."""
    score = 0.0

    # Top 5 holding concentration (up to 60 points)
    if top_5_pct <= 25:
        score += 60
    elif top_5_pct <= 40:
        score += 50
    elif top_5_pct <= 55:
        score += 35
    elif top_5_pct <= 70:
        score += 20
    elif top_5_pct <= 85:
        score += 10
    else:
        score += 5

    # HHI score (up to 40 points). HHI < 1500 = low concentration
    if herfindahl < 1000:
        score += 40
    elif herfindahl < 1500:
        score += 30
    elif herfindahl < 2500:
        score += 20
    elif herfindahl < 4000:
        score += 10
    else:
        score += 5

    return min(100, score)


# ─── Talking Points ──────────────────────────────────────────────────────────


def generate_talking_points(xray_data: dict) -> list[str]:
    """
    Generate 5-7 advisor talking points from X-Ray data.

    Rule-based template system examining diversification quality,
    fee efficiency, tax efficiency, concentration risk, and income yield.

    Args:
        xray_data: Dict output from generate_xray (minus talking_points itself).

    Returns:
        List of 5-7 human-readable bullet point strings.
    """
    points: list[str] = []

    ac_breakdown = xray_data.get("asset_class_breakdown", {})
    sector_breakdown = xray_data.get("sector_breakdown", {})
    geo_breakdown = xray_data.get("geographic_breakdown", {})
    fee_analysis = xray_data.get("fee_analysis", {})
    tax_eff = xray_data.get("tax_efficiency", {})
    concentration = xray_data.get("concentration_risk", {})
    income = xray_data.get("income_analysis", {})
    overall = xray_data.get("overall_score", 0)

    # 1. Overall portfolio health
    if overall >= 80:
        points.append(
            f"Your portfolio scores {overall}/100 overall, indicating a well-structured "
            f"and diversified investment strategy."
        )
    elif overall >= 60:
        points.append(
            f"Your portfolio scores {overall}/100 overall. There are some areas where "
            f"we can make improvements to strengthen your position."
        )
    else:
        points.append(
            f"Your portfolio scores {overall}/100 overall, suggesting meaningful "
            f"opportunities to improve diversification, fees, or tax efficiency."
        )

    # 2. Asset allocation summary
    equity_pct = ac_breakdown.get("equity", 0)
    fi_pct = ac_breakdown.get("fixed_income", 0)
    cash_pct = ac_breakdown.get("cash", 0)
    if equity_pct > 0 or fi_pct > 0:
        alloc_parts = []
        if equity_pct > 0:
            alloc_parts.append(f"{equity_pct:.0f}% equities")
        if fi_pct > 0:
            alloc_parts.append(f"{fi_pct:.0f}% fixed income")
        if cash_pct > 0:
            alloc_parts.append(f"{cash_pct:.0f}% cash")
        other_pct = 100 - equity_pct - fi_pct - cash_pct
        if other_pct > 2:
            alloc_parts.append(f"{other_pct:.0f}% alternatives/other")
        points.append(
            f"Your current allocation is {', '.join(alloc_parts)}, "
            f"reflecting a {'growth-oriented' if equity_pct > 60 else 'balanced' if equity_pct > 35 else 'conservative'} posture."
        )

    # 3. Sector concentration
    top_sector = next(iter(sector_breakdown), None)
    if top_sector and sector_breakdown.get(top_sector, 0) > 30:
        points.append(
            f"The portfolio has significant concentration in {top_sector} "
            f"at {sector_breakdown[top_sector]:.1f}% of holdings. "
            f"Diversifying across sectors could help reduce risk."
        )
    elif top_sector:
        points.append(
            f"Sector exposure is led by {top_sector} at {sector_breakdown[top_sector]:.1f}%, "
            f"with good diversification across {len(sector_breakdown)} sectors."
        )

    # 4. Geographic exposure
    us_pct = geo_breakdown.get("us", 0)
    intl_pct = geo_breakdown.get("international", 0) + geo_breakdown.get("emerging", 0)
    if intl_pct < 5 and us_pct > 80:
        points.append(
            f"The portfolio is heavily concentrated in U.S. markets ({us_pct:.0f}%). "
            f"Adding international exposure could improve diversification and capture global growth."
        )
    elif intl_pct >= 5:
        points.append(
            f"International exposure stands at {intl_pct:.1f}%, providing "
            f"geographic diversification beyond the U.S. market."
        )

    # 5. Fee efficiency
    avg_er = fee_analysis.get("weighted_avg_expense_ratio", 0)
    annual_cost = fee_analysis.get("total_annual_cost", 0)
    fee_drag = fee_analysis.get("fee_drag_10yr", 0)
    if avg_er > 0.30:
        points.append(
            f"Portfolio fees average {avg_er:.2f}% annually (${annual_cost:,.0f}/year), "
            f"which could cost approximately ${fee_drag:,.0f} over 10 years. "
            f"Switching to lower-cost index funds could save significantly."
        )
    elif avg_er > 0.10:
        points.append(
            f"Annual fees of {avg_er:.2f}% (${annual_cost:,.0f}/year) are moderate. "
            f"There may be opportunities to reduce costs in specific positions."
        )
    else:
        points.append(
            f"Fee efficiency is excellent at {avg_er:.2f}% weighted average expense ratio, "
            f"keeping more of your returns working for you."
        )

    # 6. Tax efficiency
    tax_score = tax_eff.get("tax_efficiency_score", 0)
    unrealized_gains = tax_eff.get("unrealized_gains", 0)
    unrealized_losses = tax_eff.get("unrealized_losses", 0)
    if unrealized_losses > 1000:
        points.append(
            f"There are ${unrealized_losses:,.0f} in unrealized losses that could be "
            f"harvested to offset gains and reduce your tax bill."
        )
    elif unrealized_gains > 0 and tax_score < 60:
        points.append(
            f"The portfolio has ${unrealized_gains:,.0f} in embedded gains. "
            f"Any transitions should be planned carefully to minimize tax impact."
        )
    elif tax_score >= 80:
        points.append(
            f"Tax efficiency is strong (score: {tax_score}/100), with manageable "
            f"levels of embedded capital gains."
        )

    # 7. Income / yield
    est_yield = income.get("estimated_yield", 0)
    ann_income = income.get("annual_income", 0)
    if ann_income > 0:
        points.append(
            f"Estimated annual income is ${ann_income:,.0f} ({est_yield:.1f}% yield), "
            f"{'providing a solid income stream' if est_yield > 2 else 'which could be enhanced if income is a priority'}."
        )

    # 8. Concentration risk (only if not already covered by sector point)
    num_holdings = concentration.get("num_holdings", 0)
    top_5 = concentration.get("top_5_pct", 0)
    largest = concentration.get("largest_holding")
    if num_holdings < 10:
        points.append(
            f"With only {num_holdings} positions, the portfolio may benefit from "
            f"additional holdings to reduce single-security risk."
        )
    elif top_5 > 50 and largest:
        points.append(
            f"The top 5 holdings represent {top_5:.1f}% of the portfolio, "
            f"with {largest['name']} being the largest position at {largest['weight_pct']:.1f}%. "
            f"Trimming overweight positions could reduce concentration risk."
        )

    # Ensure we have at least 5 points, pad if needed
    if len(points) < 5:
        if num_holdings > 0:
            points.append(
                f"The portfolio holds {num_holdings} positions across "
                f"{len(ac_breakdown)} asset classes."
            )
    if len(points) < 5:
        points.append(
            "Consider scheduling a review to discuss alignment of the portfolio "
            "with your current financial goals and risk tolerance."
        )

    # Cap at 7 points
    return points[:7]
