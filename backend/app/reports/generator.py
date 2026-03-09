"""
Proposal and Report HTML Generator.

Produces professional-looking HTML proposals with inline CSS, covering
executive summary, current/proposed portfolio X-Rays, comparison,
tax transition analysis, and next steps.
"""

from datetime import datetime, timezone
from typing import Optional


def generate_proposal_html(
    client,
    current_portfolio,
    proposed_portfolio,
    comparison_data: dict,
    xray_current: dict,
    xray_proposed: dict,
) -> str:
    """
    Generate HTML proposal document.

    Args:
        client: Client ORM object or dict with first_name, last_name, company_name.
        current_portfolio: Portfolio ORM object or dict with name, total_value.
        proposed_portfolio: Portfolio ORM object or dict with name, total_value.
        comparison_data: Output from compare_portfolios().
        xray_current: X-Ray dict for current portfolio.
        xray_proposed: X-Ray dict for proposed portfolio.

    Returns:
        HTML string of the complete proposal document.
    """
    # Extract client info
    client_name = _get_attr(client, "first_name", "Client") + " " + _get_attr(client, "last_name", "")
    client_name = client_name.strip()
    company = _get_attr(client, "company_name", "")

    # Extract portfolio info
    cur_name = _get_attr(current_portfolio, "name", "Current Portfolio")
    cur_value = _safe_float(_get_attr(current_portfolio, "total_value", 0))
    prop_name = _get_attr(proposed_portfolio, "name", "Proposed Portfolio")
    prop_value = _safe_float(_get_attr(proposed_portfolio, "total_value", 0))

    today = datetime.now(timezone.utc).strftime("%B %d, %Y")

    # Build sections
    cover_page = _render_cover(client_name, company, today)
    exec_summary = _render_executive_summary(comparison_data, xray_current, xray_proposed)
    current_section = _render_xray_section("Current Portfolio Analysis", cur_name, cur_value, xray_current)
    proposed_section = _render_xray_section("Proposed Portfolio", prop_name, prop_value, xray_proposed)
    comparison_section = _render_comparison(comparison_data)
    tax_section = _render_tax_transition(comparison_data.get("tax_transition", {}))
    next_steps = _render_next_steps(client_name)

    html = f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Portfolio Proposal - {client_name}</title>
    <style>
        {_get_styles()}
    </style>
</head>
<body>
    {cover_page}
    {exec_summary}
    {current_section}
    {proposed_section}
    {comparison_section}
    {tax_section}
    {next_steps}
    <footer class="footer">
        <p>Prepared by VISE Platform &mdash; {today}</p>
        <p class="disclaimer">This proposal is for informational purposes only and does not constitute investment advice.
        Past performance is not indicative of future results. All investments involve risk including possible loss of principal.</p>
    </footer>
</body>
</html>"""

    return html


def _get_attr(obj, attr: str, default=""):
    """Get attribute from ORM object or dict."""
    if isinstance(obj, dict):
        return obj.get(attr, default)
    return getattr(obj, attr, default)


def _safe_float(val) -> float:
    if val is None:
        return 0.0
    return float(val)


def _get_styles() -> str:
    return """
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', Roboto, sans-serif;
            color: #1d1d1f;
            line-height: 1.6;
            background: #ffffff;
        }
        .page {
            max-width: 800px;
            margin: 0 auto;
            padding: 60px 40px;
            page-break-after: always;
        }
        .cover {
            text-align: center;
            padding: 120px 40px;
            page-break-after: always;
        }
        .cover h1 {
            font-size: 36px;
            font-weight: 600;
            color: #1d1d1f;
            margin-bottom: 8px;
        }
        .cover .subtitle {
            font-size: 18px;
            color: #6e6e73;
            margin-bottom: 40px;
        }
        .cover .client-name {
            font-size: 24px;
            font-weight: 500;
            color: #0071e3;
            margin-bottom: 4px;
        }
        .cover .company {
            font-size: 16px;
            color: #6e6e73;
        }
        .cover .date {
            font-size: 14px;
            color: #86868b;
            margin-top: 60px;
        }
        .cover .logo {
            font-size: 28px;
            font-weight: 700;
            letter-spacing: 3px;
            color: #0071e3;
            margin-bottom: 60px;
        }
        h2 {
            font-size: 24px;
            font-weight: 600;
            color: #1d1d1f;
            margin-bottom: 24px;
            padding-bottom: 8px;
            border-bottom: 2px solid #0071e3;
        }
        h3 {
            font-size: 18px;
            font-weight: 600;
            color: #1d1d1f;
            margin-top: 24px;
            margin-bottom: 12px;
        }
        p { margin-bottom: 12px; color: #1d1d1f; }
        .metric-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 16px;
            margin: 20px 0;
        }
        .metric-card {
            background: #f5f5f7;
            border-radius: 12px;
            padding: 16px;
            text-align: center;
        }
        .metric-card .value {
            font-size: 24px;
            font-weight: 600;
            color: #1d1d1f;
        }
        .metric-card .label {
            font-size: 12px;
            color: #6e6e73;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin-top: 4px;
        }
        .score-badge {
            display: inline-block;
            background: #0071e3;
            color: #fff;
            font-size: 32px;
            font-weight: 700;
            width: 72px;
            height: 72px;
            line-height: 72px;
            border-radius: 50%;
            text-align: center;
            margin: 12px 0;
        }
        .score-badge.improved { background: #34c759; }
        .score-badge.declined { background: #ff3b30; }
        table {
            width: 100%;
            border-collapse: collapse;
            margin: 16px 0;
            font-size: 14px;
        }
        th {
            background: #f5f5f7;
            padding: 10px 12px;
            text-align: left;
            font-weight: 600;
            font-size: 12px;
            color: #6e6e73;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }
        td {
            padding: 10px 12px;
            border-bottom: 1px solid #e5e5e7;
        }
        .improved-cell { color: #34c759; font-weight: 500; }
        .declined-cell { color: #ff3b30; font-weight: 500; }
        .neutral-cell { color: #6e6e73; }
        .bar-container {
            background: #e5e5e7;
            border-radius: 4px;
            height: 8px;
            width: 100%;
            margin: 4px 0;
        }
        .bar-fill {
            height: 8px;
            border-radius: 4px;
            background: #0071e3;
        }
        .talking-points {
            background: #f5f5f7;
            border-radius: 12px;
            padding: 24px;
            margin: 20px 0;
        }
        .talking-points li {
            margin-bottom: 8px;
            padding-left: 4px;
            color: #1d1d1f;
        }
        .callout {
            background: #e8f4fd;
            border-left: 4px solid #0071e3;
            padding: 16px 20px;
            border-radius: 0 8px 8px 0;
            margin: 20px 0;
        }
        .callout.warning {
            background: #fff8e1;
            border-left-color: #ff9500;
        }
        .footer {
            max-width: 800px;
            margin: 40px auto;
            padding: 24px 40px;
            border-top: 1px solid #e5e5e7;
            text-align: center;
            color: #86868b;
            font-size: 12px;
        }
        .disclaimer {
            margin-top: 12px;
            font-size: 10px;
            color: #aeaeb2;
        }
        @media print {
            .page { page-break-after: always; }
            body { font-size: 12px; }
        }
    """


def _render_cover(client_name: str, company: str, date_str: str) -> str:
    company_line = f'<div class="company">{company}</div>' if company else ""
    return f"""
    <div class="cover">
        <div class="logo">VISE</div>
        <h1>Portfolio Proposal</h1>
        <div class="subtitle">Personalized Investment Strategy</div>
        <div class="client-name">{client_name}</div>
        {company_line}
        <div class="date">Prepared {date_str}</div>
    </div>"""


def _render_executive_summary(comparison: dict, xray_current: dict, xray_proposed: dict) -> str:
    summary = comparison.get("summary", {})
    improvements = summary.get("improvements", [])
    concerns = summary.get("concerns", [])
    recommendation = summary.get("recommendation", "")

    overall = comparison.get("overall_score", {})
    cur_score = overall.get("current", 0)
    prop_score = overall.get("proposed", 0)
    score_diff = overall.get("improvement", 0)
    score_class = "improved" if score_diff > 0 else "declined" if score_diff < 0 else ""

    improvements_html = ""
    if improvements:
        items = "".join(f"<li>{imp}</li>" for imp in improvements)
        improvements_html = f"""
        <h3>Key Improvements</h3>
        <ul>{items}</ul>"""

    concerns_html = ""
    if concerns:
        items = "".join(f"<li>{c}</li>" for c in concerns)
        concerns_html = f"""
        <h3>Considerations</h3>
        <ul>{items}</ul>"""

    return f"""
    <div class="page">
        <h2>Executive Summary</h2>
        <p>{recommendation}</p>

        <div class="metric-grid">
            <div class="metric-card">
                <div class="value">{cur_score}</div>
                <div class="label">Current Score</div>
            </div>
            <div class="metric-card">
                <div class="value">{prop_score}</div>
                <div class="label">Proposed Score</div>
            </div>
            <div class="metric-card">
                <div class="value" style="color: {'#34c759' if score_diff > 0 else '#ff3b30' if score_diff < 0 else '#1d1d1f'}">
                    {'+' if score_diff > 0 else ''}{score_diff}
                </div>
                <div class="label">Improvement</div>
            </div>
        </div>
        {improvements_html}
        {concerns_html}
    </div>"""


def _render_xray_section(title: str, portfolio_name: str, total_value: float, xray: dict) -> str:
    ac = xray.get("asset_class_breakdown", {})
    sector = xray.get("sector_breakdown", {})
    fee = xray.get("fee_analysis", {})
    tax = xray.get("tax_efficiency", {})
    conc = xray.get("concentration_risk", {})
    income = xray.get("income_analysis", {})
    score = xray.get("overall_score", 0)
    points = xray.get("talking_points", [])

    # Asset class rows
    ac_rows = ""
    for cls, pct in ac.items():
        bar_width = min(pct, 100)
        ac_rows += f"""
            <tr>
                <td>{cls.replace('_', ' ').title()}</td>
                <td>{pct:.1f}%</td>
                <td>
                    <div class="bar-container">
                        <div class="bar-fill" style="width: {bar_width}%"></div>
                    </div>
                </td>
            </tr>"""

    # Top sectors
    sector_rows = ""
    for s, pct in list(sector.items())[:8]:
        sector_rows += f"<tr><td>{s}</td><td>{pct:.1f}%</td></tr>"

    # Talking points
    points_html = ""
    if points:
        items = "".join(f"<li>{p}</li>" for p in points)
        points_html = f"""
        <div class="talking-points">
            <h3>Key Insights</h3>
            <ul>{items}</ul>
        </div>"""

    return f"""
    <div class="page">
        <h2>{title}</h2>
        <p><strong>{portfolio_name}</strong> &mdash; Total Value: ${total_value:,.0f}</p>

        <div class="metric-grid">
            <div class="metric-card">
                <div class="score-badge">{score}</div>
                <div class="label">Overall Score</div>
            </div>
            <div class="metric-card">
                <div class="value">{fee.get('weighted_avg_expense_ratio', 0):.2f}%</div>
                <div class="label">Avg Expense Ratio</div>
            </div>
            <div class="metric-card">
                <div class="value">${income.get('annual_income', 0):,.0f}</div>
                <div class="label">Est. Annual Income</div>
            </div>
        </div>

        <h3>Asset Class Allocation</h3>
        <table>
            <thead>
                <tr><th>Asset Class</th><th>Weight</th><th>Distribution</th></tr>
            </thead>
            <tbody>{ac_rows}</tbody>
        </table>

        <h3>Sector Exposure</h3>
        <table>
            <thead><tr><th>Sector</th><th>Weight</th></tr></thead>
            <tbody>{sector_rows}</tbody>
        </table>

        <div class="metric-grid">
            <div class="metric-card">
                <div class="value">{tax.get('tax_efficiency_score', 0)}</div>
                <div class="label">Tax Efficiency</div>
            </div>
            <div class="metric-card">
                <div class="value">{conc.get('top_5_pct', 0):.1f}%</div>
                <div class="label">Top 5 Concentration</div>
            </div>
            <div class="metric-card">
                <div class="value">{conc.get('num_holdings', 0)}</div>
                <div class="label">Holdings</div>
            </div>
        </div>

        {points_html}
    </div>"""


def _render_comparison(comparison: dict) -> str:
    """Render the side-by-side comparison section."""
    rows = ""

    # Overall score
    overall = comparison.get("overall_score", {})
    rows += _comparison_row(
        "Overall Score",
        str(overall.get("current", 0)),
        str(overall.get("proposed", 0)),
        overall.get("improvement", 0),
        overall.get("direction", "unchanged"),
    )

    # Fee metrics
    fees = comparison.get("fee_analysis", {})
    er = fees.get("weighted_avg_expense_ratio", {})
    rows += _comparison_row(
        "Expense Ratio",
        f"{er.get('current', 0):.2f}%",
        f"{er.get('proposed', 0):.2f}%",
        er.get("change", 0),
        er.get("direction", "unchanged"),
    )
    cost = fees.get("total_annual_cost", {})
    rows += _comparison_row(
        "Annual Cost",
        f"${cost.get('current', 0):,.0f}",
        f"${cost.get('proposed', 0):,.0f}",
        cost.get("change", 0),
        cost.get("direction", "unchanged"),
    )

    # Tax efficiency
    tax = comparison.get("tax_efficiency", {})
    ts = tax.get("tax_efficiency_score", {})
    rows += _comparison_row(
        "Tax Efficiency Score",
        str(ts.get("current", 0)),
        str(ts.get("proposed", 0)),
        ts.get("change", 0),
        ts.get("direction", "unchanged"),
    )

    # Concentration
    conc = comparison.get("concentration_risk", {})
    t5 = conc.get("top_5_pct", {})
    rows += _comparison_row(
        "Top 5 Concentration",
        f"{t5.get('current', 0):.1f}%",
        f"{t5.get('proposed', 0):.1f}%",
        t5.get("change", 0),
        t5.get("direction", "unchanged"),
    )
    nh = conc.get("num_holdings", {})
    rows += _comparison_row(
        "Number of Holdings",
        str(nh.get("current", 0)),
        str(nh.get("proposed", 0)),
        nh.get("change", 0),
        nh.get("direction", "unchanged"),
    )

    # Income
    inc = comparison.get("income_analysis", {})
    yld = inc.get("estimated_yield", {})
    rows += _comparison_row(
        "Estimated Yield",
        f"{yld.get('current', 0):.2f}%",
        f"{yld.get('proposed', 0):.2f}%",
        yld.get("change", 0),
        yld.get("direction", "unchanged"),
    )

    return f"""
    <div class="page">
        <h2>Side-by-Side Comparison</h2>
        <table>
            <thead>
                <tr>
                    <th>Metric</th>
                    <th>Current</th>
                    <th>Proposed</th>
                    <th>Change</th>
                </tr>
            </thead>
            <tbody>{rows}</tbody>
        </table>
    </div>"""


def _comparison_row(label: str, current: str, proposed: str, change, direction: str) -> str:
    if direction == "improved":
        cell_class = "improved-cell"
        symbol = "+"
    elif direction == "worsened":
        cell_class = "declined-cell"
        symbol = ""
    else:
        cell_class = "neutral-cell"
        symbol = ""

    if isinstance(change, (int, float)):
        change_str = f"{symbol}{change:+.2f}" if isinstance(change, float) else f"{symbol}{change:+d}"
    else:
        change_str = str(change) if change else "-"

    return f"""
            <tr>
                <td>{label}</td>
                <td>{current}</td>
                <td>{proposed}</td>
                <td class="{cell_class}">{change_str}</td>
            </tr>"""


def _render_tax_transition(tax_transition: dict) -> str:
    if not tax_transition:
        return ""

    gains = tax_transition.get("gains_to_realize", 0)
    losses = tax_transition.get("losses_to_offset", 0)
    net = tax_transition.get("net_taxable_gain", 0)
    tax_cost = tax_transition.get("estimated_tax_cost", 0)
    rate = tax_transition.get("blended_tax_rate", 0.25)
    note = tax_transition.get("note", "")

    return f"""
    <div class="page">
        <h2>Tax Transition Analysis</h2>
        <p>Transitioning from the current portfolio to the proposed allocation may trigger
        taxable events. Below is a simplified estimate of the potential tax impact.</p>

        <div class="metric-grid">
            <div class="metric-card">
                <div class="value">${gains:,.0f}</div>
                <div class="label">Gains to Realize</div>
            </div>
            <div class="metric-card">
                <div class="value" style="color: #34c759">${losses:,.0f}</div>
                <div class="label">Losses to Offset</div>
            </div>
            <div class="metric-card">
                <div class="value">${net:,.0f}</div>
                <div class="label">Net Taxable Gain</div>
            </div>
        </div>

        <table>
            <tr><td><strong>Estimated Tax Cost</strong></td><td><strong>${tax_cost:,.0f}</strong></td></tr>
            <tr><td>Blended Tax Rate Used</td><td>{rate * 100:.0f}%</td></tr>
            <tr><td>Estimated Turnover</td><td>{tax_transition.get('estimated_turnover_pct', 50):.0f}%</td></tr>
        </table>

        <div class="callout warning">
            <p><strong>Note:</strong> {note}</p>
        </div>
    </div>"""


def _render_next_steps(client_name: str) -> str:
    return f"""
    <div class="page">
        <h2>Next Steps</h2>
        <p>We recommend the following steps to move forward with the proposed portfolio strategy:</p>
        <ol style="margin-left: 20px; margin-top: 12px;">
            <li style="margin-bottom: 12px;">
                <strong>Review this proposal</strong> &mdash; Take time to review the analysis
                and proposed changes. Note any questions or concerns for discussion.
            </li>
            <li style="margin-bottom: 12px;">
                <strong>Schedule a consultation</strong> &mdash; Meet with your advisor to
                discuss the proposal, address questions, and finalize the strategy.
            </li>
            <li style="margin-bottom: 12px;">
                <strong>Approve the transition plan</strong> &mdash; Once aligned on the strategy,
                approve the transition plan including tax-aware implementation.
            </li>
            <li style="margin-bottom: 12px;">
                <strong>Begin phased implementation</strong> &mdash; We will execute the
                portfolio transition in a tax-efficient manner, prioritizing loss harvesting
                opportunities where possible.
            </li>
            <li style="margin-bottom: 12px;">
                <strong>Ongoing monitoring</strong> &mdash; After implementation, we will
                continuously monitor the portfolio for drift, rebalancing needs, and
                tax-loss harvesting opportunities.
            </li>
        </ol>

        <div class="callout">
            <p><strong>{client_name}</strong>, we look forward to helping you achieve your
            financial goals with a personalized, tax-efficient investment strategy.</p>
        </div>
    </div>"""
