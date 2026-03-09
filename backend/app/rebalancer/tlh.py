"""
Tax-Loss Harvesting engine.

Scans holdings for unrealized losses, finds replacement securities,
checks wash sale windows, and generates harvest trades.
"""

import uuid
from datetime import date, timedelta
from decimal import Decimal

from app.rebalancer.drift import _get_attr


# ─── Predefined replacement pairs ────────────────────────────────────────────

TLH_REPLACEMENT_PAIRS: dict[str, str] = {
    "SPY": "IVV",
    "IVV": "SPY",
    "QQQ": "QQQM",
    "QQQM": "QQQ",
    "VTI": "ITOT",
    "ITOT": "VTI",
    "AGG": "BND",
    "BND": "AGG",
    "VXUS": "IXUS",
    "IXUS": "VXUS",
    "VNQ": "SCHH",
    "SCHH": "VNQ",
    "GLD": "IAU",
    "IAU": "GLD",
    "SCHD": "VYM",
    "VYM": "SCHD",
    "EFA": "IEFA",
    "IEFA": "EFA",
    "EEM": "IEMG",
    "IEMG": "EEM",
    "TLT": "VGLT",
    "VGLT": "TLT",
    "LQD": "VCIT",
    "VCIT": "LQD",
    "HYG": "JNK",
    "JNK": "HYG",
}


# ─── Tax savings calculation ─────────────────────────────────────────────────


def calculate_tax_savings(
    loss: float,
    holding_period: str | None,
    ltcg_rate: float = 0.20,
    stcg_rate: float = 0.37,
) -> float:
    """
    Estimate tax savings based on loss amount and holding period.

    Short-term losses offset short-term gains (taxed at ordinary income rate).
    Long-term losses offset long-term gains (taxed at LTCG rate).
    If holding_period is unknown, use the blended average.

    Args:
        loss: Absolute loss amount (positive number).
        holding_period: 'short_term', 'long_term', or None.
        ltcg_rate: Long-term capital gains tax rate.
        stcg_rate: Short-term capital gains tax rate.

    Returns:
        Estimated tax savings (positive number).
    """
    abs_loss = abs(loss)
    if holding_period == "short_term":
        return round(abs_loss * stcg_rate, 2)
    elif holding_period == "long_term":
        return round(abs_loss * ltcg_rate, 2)
    else:
        # Blended rate when period is unknown
        blended = (ltcg_rate + stcg_rate) / 2
        return round(abs_loss * blended, 2)


# ─── Scan for TLH opportunities ──────────────────────────────────────────────


def scan_tlh_opportunities(
    holdings: list,
    threshold: float = 100.0,
) -> list[dict]:
    """
    Scan holdings for positions with unrealized losses exceeding threshold.

    Args:
        holdings: List of Holding ORM objects or dicts.
        threshold: Minimum unrealized loss (absolute) to qualify. Default $100.

    Returns:
        List of dicts with keys: holding_id, ticker, security_name, asset_class,
        market_value, cost_basis, unrealized_loss, holding_period, potential_tax_savings.
        Sorted by largest loss first.
    """
    opportunities: list[dict] = []

    for h in holdings:
        holding_id = _get_attr(h, "id")
        ticker = _get_attr(h, "ticker")
        security_name = _get_attr(h, "security_name") or ticker or "Unknown"
        asset_class = _get_attr(h, "asset_class")
        market_value = float(_get_attr(h, "market_value") or 0)
        cost_basis = float(_get_attr(h, "cost_basis") or 0)
        unrealized_gl = float(_get_attr(h, "unrealized_gain_loss") or 0)
        holding_period = _get_attr(h, "holding_period")
        is_locked = _get_attr(h, "is_locked") or False

        # Skip locked positions
        if is_locked:
            continue

        # Skip cash positions (no ticker)
        if not ticker:
            continue

        # If unrealized_gain_loss not set, compute from market_value - cost_basis
        if unrealized_gl == 0 and cost_basis > 0:
            unrealized_gl = market_value - cost_basis

        # Only interested in losses (negative unrealized_gl)
        if unrealized_gl >= 0:
            continue

        abs_loss = abs(unrealized_gl)
        if abs_loss < threshold:
            continue

        # Convert holding_period enum to string if needed
        hp_str = None
        if holding_period is not None:
            hp_str = str(holding_period.value) if hasattr(holding_period, "value") else str(holding_period)

        tax_savings = calculate_tax_savings(abs_loss, hp_str)

        opportunities.append({
            "holding_id": str(holding_id) if holding_id else None,
            "ticker": ticker,
            "security_name": security_name,
            "asset_class": str(asset_class.value) if hasattr(asset_class, "value") else str(asset_class),
            "market_value": round(market_value, 2),
            "cost_basis": round(cost_basis, 2),
            "unrealized_loss": round(unrealized_gl, 2),
            "holding_period": hp_str,
            "potential_tax_savings": tax_savings,
        })

    # Sort by largest loss first (most negative = biggest opportunity)
    opportunities.sort(key=lambda x: x["unrealized_loss"])

    return opportunities


# ─── Find replacement security ────────────────────────────────────────────────


def find_replacement(
    ticker: str,
    asset_class: str,
    db_pairs: list | None = None,
) -> dict | None:
    """
    Find a replacement security for tax-loss harvesting.

    Check order:
    1. Database replacement pairs (TLHReplacementPair records)
    2. Predefined TLH_REPLACEMENT_PAIRS dict
    3. No replacement found (returns None)

    Args:
        ticker: The ticker to find a replacement for.
        asset_class: The asset class of the holding (for fallback matching).
        db_pairs: Optional list of TLHReplacementPair ORM objects or dicts.

    Returns:
        Dict with {replacement_ticker, replacement_name, source} or None.
    """
    ticker_upper = ticker.upper()

    # Check database pairs first
    if db_pairs:
        for pair in db_pairs:
            primary = _get_attr(pair, "primary_ticker")
            replacement = _get_attr(pair, "replacement_ticker")
            is_active = _get_attr(pair, "is_active")

            if is_active is False:
                continue

            if primary and primary.upper() == ticker_upper:
                return {
                    "replacement_ticker": replacement,
                    "replacement_name": f"{replacement} (TLH substitute for {ticker_upper})",
                    "source": "database",
                }

    # Check predefined pairs
    if ticker_upper in TLH_REPLACEMENT_PAIRS:
        replacement = TLH_REPLACEMENT_PAIRS[ticker_upper]
        return {
            "replacement_ticker": replacement,
            "replacement_name": f"{replacement} (TLH substitute for {ticker_upper})",
            "source": "predefined",
        }

    return None


# ─── Wash sale check ──────────────────────────────────────────────────────────


def check_wash_sale(
    ticker: str,
    portfolio_id: str,
    wash_windows: list,
) -> bool:
    """
    Check if a ticker is within a 30-day wash sale window.

    Args:
        ticker: The ticker to check.
        portfolio_id: Portfolio ID (used for filtering, but assumes
                      wash_windows are already filtered to this portfolio).
        wash_windows: List of TLHWashSaleWindow ORM objects or dicts
                      with ticker and window_end fields.

    Returns:
        True if the ticker is blocked by a wash sale window (cannot repurchase).
    """
    ticker_upper = ticker.upper()
    today = date.today()

    for window in wash_windows:
        w_ticker = _get_attr(window, "ticker")
        w_end = _get_attr(window, "window_end")

        if w_ticker and w_ticker.upper() == ticker_upper:
            if isinstance(w_end, date) and w_end >= today:
                return True

    return False


# ─── Execute TLH ──────────────────────────────────────────────────────────────


def execute_tlh(
    holding,
    replacement_info: dict,
) -> dict:
    """
    Generate sell trade for loss position and buy trade for replacement.

    Args:
        holding: Holding ORM object or dict with ticker, security_name,
                 market_value, price, quantity, unrealized_gain_loss, etc.
        replacement_info: Dict from find_replacement() with replacement_ticker,
                          replacement_name.

    Returns:
        Dict with keys: sell_trade, buy_trade, loss_harvested, tax_savings,
        wash_window_end.
    """
    ticker = _get_attr(holding, "ticker")
    security_name = _get_attr(holding, "security_name") or ticker
    market_value = float(_get_attr(holding, "market_value") or 0)
    price = float(_get_attr(holding, "price") or 0)
    quantity = float(_get_attr(holding, "quantity") or 0)
    cost_basis = float(_get_attr(holding, "cost_basis") or 0)
    unrealized_gl = float(_get_attr(holding, "unrealized_gain_loss") or 0)
    holding_period = _get_attr(holding, "holding_period")
    asset_class = _get_attr(holding, "asset_class")

    # Recompute if needed
    if unrealized_gl == 0 and cost_basis > 0:
        unrealized_gl = market_value - cost_basis

    abs_loss = abs(unrealized_gl)

    hp_str = None
    if holding_period is not None:
        hp_str = str(holding_period.value) if hasattr(holding_period, "value") else str(holding_period)

    tax_savings = calculate_tax_savings(abs_loss, hp_str)

    ac_str = str(asset_class.value) if hasattr(asset_class, "value") else str(asset_class)

    today = date.today()
    wash_window_end = today + timedelta(days=30)

    replacement_ticker = replacement_info["replacement_ticker"]
    replacement_name = replacement_info.get("replacement_name", replacement_ticker)

    sell_trade = {
        "trade_type": "sell",
        "ticker": ticker,
        "security_name": security_name,
        "quantity": round(quantity, 6),
        "price": round(price, 4),
        "total_value": round(market_value, 2),
        "reason": "tlh",
        "asset_class": ac_str,
        "realized_gain_loss": round(unrealized_gl, 2),
    }

    # Buy replacement at same market value (approximately same number of shares)
    # Using the same price as a proxy since we don't have real replacement prices
    buy_trade = {
        "trade_type": "buy",
        "ticker": replacement_ticker,
        "security_name": replacement_name,
        "quantity": round(quantity, 6),
        "price": round(price, 4),
        "total_value": round(market_value, 2),
        "reason": "tlh",
        "asset_class": ac_str,
    }

    return {
        "sell_trade": sell_trade,
        "buy_trade": buy_trade,
        "loss_harvested": round(abs_loss, 2),
        "tax_savings": tax_savings,
        "wash_window_end": wash_window_end.isoformat(),
    }
