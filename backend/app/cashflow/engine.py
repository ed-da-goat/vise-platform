"""
Cash management engine.

Checks cash position status, generates tax-efficient sell lists to raise cash,
and generates buy lists to invest excess cash toward target allocation.
"""

from decimal import Decimal

from app.rebalancer.drift import _get_attr


# ─── Check cash status ───────────────────────────────────────────────────────


def check_cash_status(portfolio) -> dict:
    """
    Check if a portfolio's cash position is within target bands.

    Args:
        portfolio: Portfolio ORM object or dict with cash_balance, total_value,
                   target_cash_pct, cash_min_pct, cash_max_pct.

    Returns:
        Dict with keys: cash_balance, cash_pct, target_pct, min_pct, max_pct,
        status ('below_min', 'below_target', 'on_target', 'above_target', 'above_max'),
        shortfall_or_excess (positive = excess, negative = shortfall).
    """
    cash_balance = float(_get_attr(portfolio, "cash_balance") or 0)
    total_value = float(_get_attr(portfolio, "total_value") or 0)
    target_pct = float(_get_attr(portfolio, "target_cash_pct") or 2.0)
    min_pct = float(_get_attr(portfolio, "cash_min_pct") or 1.0)
    max_pct = float(_get_attr(portfolio, "cash_max_pct") or 5.0)

    if total_value <= 0:
        return {
            "cash_balance": cash_balance,
            "cash_pct": 0.0,
            "target_pct": target_pct,
            "min_pct": min_pct,
            "max_pct": max_pct,
            "status": "on_target",
            "shortfall_or_excess": 0.0,
        }

    cash_pct = (cash_balance / total_value) * 100.0
    target_amount = total_value * (target_pct / 100.0)
    shortfall_or_excess = cash_balance - target_amount

    if cash_pct < min_pct:
        status = "below_min"
    elif cash_pct < target_pct:
        status = "below_target"
    elif cash_pct > max_pct:
        status = "above_max"
    elif cash_pct > target_pct:
        status = "above_target"
    else:
        status = "on_target"

    return {
        "cash_balance": round(cash_balance, 2),
        "cash_pct": round(cash_pct, 4),
        "target_pct": target_pct,
        "min_pct": min_pct,
        "max_pct": max_pct,
        "status": status,
        "shortfall_or_excess": round(shortfall_or_excess, 2),
    }


# ─── Generate cash raise trades ──────────────────────────────────────────────


def generate_cash_raise_trades(
    holdings: list,
    amount: float,
    total_value: float,
    min_trade_size: float = 100.0,
) -> list[dict]:
    """
    Generate sell trades to raise a specified cash amount.

    Prioritization order:
    1. Positions with largest unrealized losses first (tax benefit from harvesting)
    2. Positions most overweight vs target (brings portfolio closer to target)
    3. Positions with smallest tax impact (minimize realized gains)

    Args:
        holdings: List of Holding ORM objects or dicts.
        amount: Dollar amount of cash to raise.
        total_value: Total portfolio value (for weight calculations).
        min_trade_size: Minimum trade size in dollars.

    Returns:
        List of trade dicts: {trade_type, ticker, security_name, quantity,
        price, total_value, reason, asset_class, realized_gain_loss, tax_impact}.
    """
    if amount <= 0 or total_value <= 0:
        return []

    # Build candidate list
    candidates: list[dict] = []
    for h in holdings:
        ticker = _get_attr(h, "ticker")
        is_locked = _get_attr(h, "is_locked") or False

        # Skip locked, cash, or no-ticker positions
        if is_locked or not ticker:
            continue

        market_value = float(_get_attr(h, "market_value") or 0)
        price = float(_get_attr(h, "price") or 0)
        quantity = float(_get_attr(h, "quantity") or 0)
        cost_basis = float(_get_attr(h, "cost_basis") or 0)
        unrealized_gl = float(_get_attr(h, "unrealized_gain_loss") or 0)
        weight_pct = float(_get_attr(h, "weight_pct") or 0)
        target_weight_pct = float(_get_attr(h, "target_weight_pct") or 0)
        asset_class = _get_attr(h, "asset_class")

        if market_value < min_trade_size or price <= 0:
            continue

        # Recompute unrealized GL if not set
        if unrealized_gl == 0 and cost_basis > 0:
            unrealized_gl = market_value - cost_basis

        # Overweight amount (positive = overweight)
        overweight = weight_pct - target_weight_pct if target_weight_pct > 0 else 0.0

        candidates.append({
            "ticker": ticker,
            "security_name": _get_attr(h, "security_name") or ticker,
            "asset_class": str(asset_class.value) if hasattr(asset_class, "value") else str(asset_class),
            "market_value": market_value,
            "price": price,
            "quantity": quantity,
            "cost_basis": cost_basis,
            "unrealized_gl": unrealized_gl,
            "overweight": overweight,
        })

    # Sort candidates by priority:
    # 1. Most negative unrealized GL first (biggest tax benefit)
    # 2. Then most overweight
    # 3. Then smallest positive gain (least tax impact)
    candidates.sort(
        key=lambda c: (
            c["unrealized_gl"],          # Losses first (most negative)
            -c["overweight"],            # Then most overweight
            abs(c["unrealized_gl"]),     # Then smallest absolute gain
        )
    )

    trades: list[dict] = []
    remaining = amount
    estimated_tax_impact = 0.0

    for c in candidates:
        if remaining < min_trade_size:
            break

        sell_amount = min(remaining, c["market_value"])
        if sell_amount < min_trade_size:
            continue

        sell_qty = sell_amount / c["price"]
        sell_qty = min(sell_qty, c["quantity"])
        sell_amount = sell_qty * c["price"]

        if sell_amount < min_trade_size:
            continue

        # Calculate proportional realized gain/loss
        if c["cost_basis"] > 0 and c["market_value"] > 0:
            sell_fraction = sell_amount / c["market_value"]
            realized_gl = c["unrealized_gl"] * sell_fraction
        else:
            realized_gl = 0.0

        # Estimate tax impact (positive gain = tax owed, negative = tax benefit)
        if realized_gl > 0:
            tax_impact = round(realized_gl * 0.20, 2)  # Assume LTCG rate
        elif realized_gl < 0:
            tax_impact = round(realized_gl * 0.37, 2)  # Tax benefit at ordinary rate
        else:
            tax_impact = 0.0

        estimated_tax_impact += tax_impact

        trades.append({
            "trade_type": "sell",
            "ticker": c["ticker"],
            "security_name": c["security_name"],
            "quantity": round(sell_qty, 6),
            "price": round(c["price"], 4),
            "total_value": round(sell_amount, 2),
            "reason": "cash_raise",
            "asset_class": c["asset_class"],
            "realized_gain_loss": round(realized_gl, 2),
            "tax_impact": round(tax_impact, 2),
        })

        remaining -= sell_amount

    return trades


# ─── Generate cash invest trades ─────────────────────────────────────────────


def generate_cash_invest_trades(
    holdings: list,
    amount: float,
    target_allocations: list,
    total_value: float,
    min_trade_size: float = 100.0,
) -> list[dict]:
    """
    Generate buy trades to invest excess cash toward target allocation.

    Distributes cash to the most underweight asset classes first,
    buying existing holdings proportionally within each class.

    Args:
        holdings: List of Holding ORM objects or dicts.
        amount: Dollar amount to invest.
        target_allocations: List of TargetAllocation ORM objects or dicts.
        total_value: Total portfolio value.
        min_trade_size: Minimum trade size in dollars.

    Returns:
        List of trade dicts: {trade_type, ticker, security_name, quantity,
        price, total_value, reason, asset_class}.
    """
    if amount <= 0 or total_value <= 0:
        return []

    # Build target allocation map
    target_map: dict[str, float] = {}
    for ta in target_allocations:
        ac = _get_attr(ta, "asset_class")
        ac_str = str(ac.value) if hasattr(ac, "value") else str(ac)
        pct = float(_get_attr(ta, "target_pct") or 0)
        target_map[ac_str] = target_map.get(ac_str, 0.0) + pct

    # Group holdings by asset class
    holdings_by_class: dict[str, list[dict]] = {}
    current_by_class: dict[str, float] = {}

    for h in holdings:
        ticker = _get_attr(h, "ticker")
        if not ticker:
            continue

        is_locked = _get_attr(h, "is_locked") or False
        if is_locked:
            continue

        asset_class = _get_attr(h, "asset_class")
        ac_str = str(asset_class.value) if hasattr(asset_class, "value") else str(asset_class)
        market_value = float(_get_attr(h, "market_value") or 0)
        price = float(_get_attr(h, "price") or 0)
        quantity = float(_get_attr(h, "quantity") or 0)

        if price <= 0:
            continue

        entry = {
            "ticker": ticker,
            "security_name": _get_attr(h, "security_name") or ticker,
            "asset_class": ac_str,
            "market_value": market_value,
            "price": price,
            "quantity": quantity,
        }

        if ac_str not in holdings_by_class:
            holdings_by_class[ac_str] = []
        holdings_by_class[ac_str].append(entry)

        current_by_class[ac_str] = current_by_class.get(ac_str, 0.0) + market_value

    # Calculate how much each asset class is underweight (in dollars)
    # New total after investing
    new_total = total_value + amount
    underweight: list[tuple[str, float]] = []

    for ac, target_pct in target_map.items():
        current_val = current_by_class.get(ac, 0.0)
        target_val = new_total * (target_pct / 100.0)
        deficit = target_val - current_val

        if deficit > min_trade_size and ac in holdings_by_class:
            underweight.append((ac, deficit))

    # Sort by largest deficit first
    underweight.sort(key=lambda x: -x[1])

    if not underweight:
        return []

    # Distribute investment amount proportionally to deficits
    total_deficit = sum(d for _, d in underweight)
    trades: list[dict] = []
    remaining = amount

    for ac, deficit in underweight:
        if remaining < min_trade_size:
            break

        # Proportional allocation based on deficit
        allocation = min(amount * (deficit / total_deficit), remaining, deficit)

        if allocation < min_trade_size:
            continue

        # Distribute across holdings within asset class
        class_holdings = holdings_by_class.get(ac, [])
        if not class_holdings:
            continue

        total_class_mv = sum(h["market_value"] for h in class_holdings)
        class_remaining = allocation

        for h in sorted(class_holdings, key=lambda x: -x["market_value"]):
            if class_remaining < min_trade_size:
                break

            # Proportional split within class
            if total_class_mv > 0:
                proportion = h["market_value"] / total_class_mv
                buy_amount = allocation * proportion
            else:
                buy_amount = class_remaining / len(class_holdings)

            buy_amount = min(buy_amount, class_remaining)

            if buy_amount < min_trade_size:
                continue

            buy_qty = buy_amount / h["price"]

            trades.append({
                "trade_type": "buy",
                "ticker": h["ticker"],
                "security_name": h["security_name"],
                "quantity": round(buy_qty, 6),
                "price": round(h["price"], 4),
                "total_value": round(buy_amount, 2),
                "reason": "cash_invest",
                "asset_class": h["asset_class"],
            })

            class_remaining -= buy_amount
            remaining -= buy_amount

    return trades
