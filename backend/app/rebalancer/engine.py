"""
Rebalance trade generator.

Given a portfolio's current holdings, target allocations, and constraints,
produces a list of proposed trades to bring the portfolio back to target.
"""

import uuid
from decimal import Decimal

from app.rebalancer.drift import calculate_drift, _get_attr


def generate_rebalance_trades(
    portfolio_id: str,
    holdings: list,
    target_allocations: list,
    total_value: float,
    cash_balance: float = 0.0,
    min_trade_size: float = 100.0,
    wash_sale_tickers: list[str] | None = None,
) -> list[dict]:
    """
    Produce trade list to bring portfolio back to target allocation.

    Returns list of dicts:
        {trade_type, ticker, security_name, quantity, price, total_value, reason, asset_class}

    Rules:
        - Respect minimum trade sizes ($100 default)
        - Don't buy tickers in wash_sale_tickers list (30-day window)
        - Cash-aware: don't buy more than available cash + proceeds from sells
        - Sell overweight positions first, then buy underweight
    """
    if wash_sale_tickers is None:
        wash_sale_tickers = []

    wash_sale_set = set(t.upper() for t in wash_sale_tickers)

    if total_value <= 0:
        return []

    # Build target percentages by asset class
    target_map: dict[str, float] = {}
    for ta in target_allocations:
        ac = _get_attr(ta, "asset_class")
        pct = float(_get_attr(ta, "target_pct") or 0)
        target_map[ac] = target_map.get(ac, 0.0) + pct

    # Group holdings by asset class, track individual holding details
    holdings_by_class: dict[str, list[dict]] = {}
    for h in holdings:
        ac = _get_attr(h, "asset_class")
        ticker = _get_attr(h, "ticker") or "UNKNOWN"
        name = _get_attr(h, "security_name") or ticker
        mv = float(_get_attr(h, "market_value") or 0)
        price = float(_get_attr(h, "price") or 0)
        quantity = float(_get_attr(h, "quantity") or 0)
        is_locked = _get_attr(h, "is_locked") or False
        unrealized_gl = float(_get_attr(h, "unrealized_gain_loss") or 0)

        entry = {
            "ticker": ticker,
            "security_name": name,
            "asset_class": ac,
            "market_value": mv,
            "price": price,
            "quantity": quantity,
            "is_locked": is_locked,
            "unrealized_gain_loss": unrealized_gl,
            "weight_pct": (mv / total_value * 100) if total_value > 0 else 0,
        }

        if ac not in holdings_by_class:
            holdings_by_class[ac] = []
        holdings_by_class[ac].append(entry)

    # Calculate per-class current value and target value
    all_classes = set(target_map.keys()) | set(holdings_by_class.keys())
    class_current: dict[str, float] = {}
    class_target: dict[str, float] = {}
    class_delta: dict[str, float] = {}

    for ac in all_classes:
        current_val = sum(h["market_value"] for h in holdings_by_class.get(ac, []))
        target_pct = target_map.get(ac, 0.0)
        target_val = total_value * (target_pct / 100.0)

        class_current[ac] = current_val
        class_target[ac] = target_val
        class_delta[ac] = current_val - target_val  # positive = overweight

    # Phase 1: Generate SELL trades for overweight asset classes
    sell_trades: list[dict] = []
    total_sell_proceeds = 0.0

    overweight_classes = sorted(
        [(ac, delta) for ac, delta in class_delta.items() if delta > 0],
        key=lambda x: -x[1],  # Sell largest overweight first
    )

    for ac, excess in overweight_classes:
        remaining_to_sell = excess
        # Sort holdings within class: sell losers first (tax benefit), then largest positions
        class_holdings = sorted(
            holdings_by_class.get(ac, []),
            key=lambda h: (h["unrealized_gain_loss"], -h["market_value"]),
        )

        for h in class_holdings:
            if remaining_to_sell < min_trade_size:
                break
            if h["is_locked"]:
                continue
            if h["price"] <= 0:
                continue

            sell_amount = min(remaining_to_sell, h["market_value"])

            if sell_amount < min_trade_size:
                continue

            sell_qty = sell_amount / h["price"]
            # Don't sell more than we have
            sell_qty = min(sell_qty, h["quantity"])
            sell_amount = sell_qty * h["price"]

            if sell_amount < min_trade_size:
                continue

            sell_trades.append({
                "trade_type": "sell",
                "ticker": h["ticker"],
                "security_name": h["security_name"],
                "quantity": round(sell_qty, 6),
                "price": round(h["price"], 4),
                "total_value": round(sell_amount, 2),
                "reason": "rebalance",
                "asset_class": ac,
            })

            remaining_to_sell -= sell_amount
            total_sell_proceeds += sell_amount

    # Phase 2: Generate BUY trades for underweight asset classes
    buy_trades: list[dict] = []
    available_cash = cash_balance + total_sell_proceeds

    underweight_classes = sorted(
        [(ac, -delta) for ac, delta in class_delta.items() if delta < 0],
        key=lambda x: -x[1],  # Buy largest underweight first
    )

    for ac, deficit in underweight_classes:
        if available_cash < min_trade_size:
            break

        buy_amount = min(deficit, available_cash)

        if buy_amount < min_trade_size:
            continue

        # Find existing holdings in this class to add to, or pick the largest
        class_holdings = holdings_by_class.get(ac, [])
        eligible = [
            h for h in class_holdings
            if h["ticker"].upper() not in wash_sale_set
            and h["price"] > 0
            and not h["is_locked"]
        ]

        if eligible:
            # Distribute buys proportionally across existing eligible holdings
            total_eligible_mv = sum(h["market_value"] for h in eligible)
            remaining_buy = buy_amount

            for h in sorted(eligible, key=lambda x: -x["market_value"]):
                if remaining_buy < min_trade_size:
                    break

                if total_eligible_mv > 0:
                    proportion = h["market_value"] / total_eligible_mv
                    alloc = buy_amount * proportion
                else:
                    alloc = remaining_buy / len(eligible)

                alloc = min(alloc, remaining_buy)

                if alloc < min_trade_size:
                    continue

                buy_qty = alloc / h["price"]

                buy_trades.append({
                    "trade_type": "buy",
                    "ticker": h["ticker"],
                    "security_name": h["security_name"],
                    "quantity": round(buy_qty, 6),
                    "price": round(h["price"], 4),
                    "total_value": round(alloc, 2),
                    "reason": "rebalance",
                    "asset_class": ac,
                })

                remaining_buy -= alloc
                available_cash -= alloc
        else:
            # No existing holdings in this class to buy; skip
            # In a real system we'd pick from a universe. For now we note the gap.
            continue

    # Combine: sells first, then buys
    trades = sell_trades + buy_trades

    return trades


def calculate_total_turnover(trades: list[dict], total_value: float) -> float:
    """
    Calculate total turnover as a percentage of portfolio value.

    Turnover = total value of all trades / portfolio total value * 100.
    """
    if total_value <= 0:
        return 0.0

    total_traded = sum(abs(t.get("total_value", 0)) for t in trades)
    return round((total_traded / total_value) * 100, 2)
