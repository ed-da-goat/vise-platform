"""
Seed script for VISE Platform.
Creates 2 users and 15 Georgia-based clients with realistic data.
Idempotent — checks for existing data before inserting.
"""

import uuid
from datetime import date
from decimal import Decimal

from app.db.database import SessionLocal
from app.models.base import (
    User,
    UserRole,
    Client,
    EntityType,
    ClientType,
    ClientStatus,
    RiskProfile,
    Portfolio,
    PortfolioType,
    PortfolioSource,
    PortfolioStatus,
    Holding,
    AssetClass,
    HoldingPeriod,
    TargetAllocation,
    ModelPortfolio,
    ETFConstituentMap,
    TLHReplacementPair,
    QuestionnaireTemplate,
    RiskQuestionnaire,
    Workflow,
    TriggerType,
    ActivityLog,
    Trade,
    TradeTypeEnum,
    TradeReason,
    TradeStatus,
)

# Fixed UUIDs so seed is idempotent and can be referenced by other seed scripts
ED_USER_ID = uuid.UUID("a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d")
SARAH_USER_ID = uuid.UUID("b2c3d4e5-f6a7-4b8c-9d0e-1f2a3b4c5d6e")


def seed():
    db = SessionLocal()
    try:
        # ── Users ────────────────────────────────────────────────────────
        existing_users = db.query(User).count()
        if existing_users == 0:
            users = [
                User(
                    id=ED_USER_ID,
                    email="ed@vise.com",
                    full_name="Ed Ahrens",
                    firm_name="Ahrens & Associates CPA",
                    role=UserRole.admin,
                    is_active=True,
                ),
                User(
                    id=SARAH_USER_ID,
                    email="sarah@vise.com",
                    full_name="Sarah Mitchell",
                    firm_name="Ahrens & Associates CPA",
                    role=UserRole.analyst,
                    is_active=True,
                ),
            ]
            db.add_all(users)
            db.commit()
            print("Seeded 2 users.")
        else:
            print(f"Users already exist ({existing_users}), skipping.")

        # ── Clients ──────────────────────────────────────────────────────
        existing_clients = db.query(Client).count()
        if existing_clients == 0:
            clients_data = [
                # 3 individual
                {
                    "first_name": "James",
                    "last_name": "Crawford",
                    "email": "james.crawford@gmail.com",
                    "phone": "404-555-0101",
                    "entity_type": EntityType.individual,
                    "client_type": ClientType.active,
                    "risk_tolerance_score": 72,
                    "risk_profile": RiskProfile.moderate_aggressive,
                    "total_aum": Decimal("1250000.00"),
                    "address_line1": "1245 Peachtree St NE",
                    "city": "Atlanta",
                    "state": "GA",
                    "zip": "30309",
                    "assigned_to": ED_USER_ID,
                    "tags": ["high-net-worth", "retirement"],
                },
                {
                    "first_name": "Patricia",
                    "last_name": "Nguyen",
                    "email": "p.nguyen@outlook.com",
                    "phone": "912-555-0202",
                    "entity_type": EntityType.individual,
                    "client_type": ClientType.active,
                    "risk_tolerance_score": 45,
                    "risk_profile": RiskProfile.moderate,
                    "total_aum": Decimal("580000.00"),
                    "address_line1": "302 Bull St",
                    "city": "Savannah",
                    "state": "GA",
                    "zip": "31401",
                    "assigned_to": SARAH_USER_ID,
                    "tags": ["tax-sensitive"],
                },
                {
                    "first_name": "Robert",
                    "last_name": "Williams",
                    "email": "rwilliams@yahoo.com",
                    "phone": "706-555-0303",
                    "entity_type": EntityType.individual,
                    "client_type": ClientType.active,
                    "risk_tolerance_score": 28,
                    "risk_profile": RiskProfile.conservative,
                    "total_aum": Decimal("320000.00"),
                    "address_line1": "1500 Walton Way",
                    "city": "Augusta",
                    "state": "GA",
                    "zip": "30901",
                    "assigned_to": ED_USER_ID,
                    "tags": ["fixed-income", "retired"],
                },
                # 2 S-corp
                {
                    "first_name": "Michael",
                    "last_name": "Thompson",
                    "email": "mike@thompsonplumbing.com",
                    "phone": "770-555-0404",
                    "company_name": "Thompson Plumbing Services Inc",
                    "entity_type": EntityType.s_corp,
                    "client_type": ClientType.active,
                    "risk_tolerance_score": 55,
                    "risk_profile": RiskProfile.moderate,
                    "total_aum": Decimal("890000.00"),
                    "address_line1": "450 Roswell Rd",
                    "city": "Marietta",
                    "state": "GA",
                    "zip": "30060",
                    "assigned_to": SARAH_USER_ID,
                    "ein": "58-1234567",
                    "tags": ["business-owner"],
                },
                {
                    "first_name": "Linda",
                    "last_name": "Patel",
                    "email": "linda@peachstatedental.com",
                    "phone": "770-555-0505",
                    "company_name": "Peach State Dental Group",
                    "entity_type": EntityType.s_corp,
                    "client_type": ClientType.active,
                    "risk_tolerance_score": 62,
                    "risk_profile": RiskProfile.moderate,
                    "total_aum": Decimal("2100000.00"),
                    "address_line1": "820 Holcomb Bridge Rd",
                    "city": "Roswell",
                    "state": "GA",
                    "zip": "30076",
                    "assigned_to": ED_USER_ID,
                    "ein": "58-2345678",
                    "tags": ["high-net-worth", "business-owner"],
                },
                # 2 LLC
                {
                    "first_name": "David",
                    "last_name": "Chen",
                    "email": "david@chenproperties.com",
                    "phone": "678-555-0606",
                    "company_name": "Chen Properties LLC",
                    "entity_type": EntityType.llc,
                    "client_type": ClientType.active,
                    "risk_tolerance_score": 78,
                    "risk_profile": RiskProfile.aggressive,
                    "total_aum": Decimal("4750000.00"),
                    "address_line1": "5500 Windward Pkwy",
                    "city": "Alpharetta",
                    "state": "GA",
                    "zip": "30005",
                    "assigned_to": SARAH_USER_ID,
                    "ein": "58-3456789",
                    "tags": ["real-estate", "high-net-worth"],
                },
                {
                    "first_name": "Karen",
                    "last_name": "Robinson",
                    "email": "karen@robinsonconsulting.com",
                    "phone": "404-555-0707",
                    "company_name": "Robinson Consulting Group LLC",
                    "entity_type": EntityType.llc,
                    "client_type": ClientType.prospect,
                    "total_aum": Decimal("375000.00"),
                    "address_line1": "200 Ponce de Leon Ave",
                    "city": "Decatur",
                    "state": "GA",
                    "zip": "30030",
                    "assigned_to": ED_USER_ID,
                    "ein": "58-4567890",
                    "tags": ["prospect", "consulting"],
                },
                # 1 C-corp
                {
                    "first_name": "William",
                    "last_name": "Johnson",
                    "email": "wjohnson@southeastmfg.com",
                    "phone": "706-555-0808",
                    "company_name": "Southeast Manufacturing Corp",
                    "entity_type": EntityType.c_corp,
                    "client_type": ClientType.active,
                    "risk_tolerance_score": 50,
                    "risk_profile": RiskProfile.moderate,
                    "total_aum": Decimal("3200000.00"),
                    "address_line1": "1000 Industrial Blvd",
                    "city": "Augusta",
                    "state": "GA",
                    "zip": "30906",
                    "assigned_to": SARAH_USER_ID,
                    "ein": "58-5678901",
                    "tags": ["manufacturing", "high-net-worth"],
                },
                # 2 partnership
                {
                    "first_name": "Thomas",
                    "last_name": "Baker",
                    "email": "tbaker@bakerlaw.com",
                    "phone": "404-555-0909",
                    "company_name": "Baker & Associates Law Partners",
                    "entity_type": EntityType.partnership,
                    "client_type": ClientType.active,
                    "risk_tolerance_score": 40,
                    "risk_profile": RiskProfile.moderate_conservative,
                    "total_aum": Decimal("1800000.00"),
                    "address_line1": "3344 Peachtree Rd NE",
                    "city": "Atlanta",
                    "state": "GA",
                    "zip": "30326",
                    "assigned_to": ED_USER_ID,
                    "ein": "58-6789012",
                    "tags": ["legal", "partnership"],
                },
                {
                    "first_name": "Susan",
                    "last_name": "Martinez",
                    "email": "susan@martinezmed.com",
                    "phone": "678-555-1010",
                    "company_name": "Martinez Medical Partners",
                    "entity_type": EntityType.partnership,
                    "client_type": ClientType.active,
                    "risk_tolerance_score": 58,
                    "risk_profile": RiskProfile.moderate,
                    "total_aum": Decimal("2450000.00"),
                    "address_line1": "2000 N Druid Hills Rd",
                    "city": "Atlanta",
                    "state": "GA",
                    "zip": "30329",
                    "assigned_to": SARAH_USER_ID,
                    "ein": "58-7890123",
                    "tags": ["medical", "high-net-worth"],
                },
                # 1 trust
                {
                    "first_name": "Margaret",
                    "last_name": "Whitfield",
                    "email": "mwhitfield@bellsouth.net",
                    "phone": "912-555-1111",
                    "company_name": "Whitfield Family Trust",
                    "entity_type": EntityType.trust,
                    "client_type": ClientType.active,
                    "risk_tolerance_score": 35,
                    "risk_profile": RiskProfile.moderate_conservative,
                    "total_aum": Decimal("5000000.00"),
                    "address_line1": "510 E Liberty St",
                    "city": "Savannah",
                    "state": "GA",
                    "zip": "31401",
                    "assigned_to": ED_USER_ID,
                    "tags": ["trust", "estate-planning", "high-net-worth"],
                },
                # 2 sole_prop
                {
                    "first_name": "Daniel",
                    "last_name": "Foster",
                    "email": "dan@fosterlandscaping.com",
                    "phone": "770-555-1212",
                    "company_name": "Foster Landscaping",
                    "entity_type": EntityType.sole_prop,
                    "client_type": ClientType.active,
                    "risk_tolerance_score": 65,
                    "risk_profile": RiskProfile.moderate_aggressive,
                    "total_aum": Decimal("210000.00"),
                    "address_line1": "145 Church St",
                    "city": "Marietta",
                    "state": "GA",
                    "zip": "30060",
                    "assigned_to": SARAH_USER_ID,
                    "tags": ["small-business"],
                },
                {
                    "first_name": "Jennifer",
                    "last_name": "Brooks",
                    "email": "jen@brooksdesign.com",
                    "phone": "706-555-1313",
                    "company_name": "Brooks Interior Design",
                    "entity_type": EntityType.sole_prop,
                    "client_type": ClientType.prospect,
                    "total_aum": Decimal("150000.00"),
                    "address_line1": "890 Prince Ave",
                    "city": "Athens",
                    "state": "GA",
                    "zip": "30601",
                    "assigned_to": ED_USER_ID,
                    "tags": ["prospect", "small-business"],
                },
                # 1 estate
                {
                    "first_name": "Charles",
                    "last_name": "Hampton",
                    "email": "hampton.estate@gmail.com",
                    "phone": "404-555-1414",
                    "company_name": "Estate of Charles Hampton Sr.",
                    "entity_type": EntityType.estate,
                    "client_type": ClientType.active,
                    "risk_tolerance_score": 20,
                    "risk_profile": RiskProfile.conservative,
                    "total_aum": Decimal("1650000.00"),
                    "address_line1": "4200 Paces Ferry Rd",
                    "city": "Atlanta",
                    "state": "GA",
                    "zip": "30339",
                    "assigned_to": SARAH_USER_ID,
                    "tags": ["estate", "conservative"],
                },
                # 1 nonprofit
                {
                    "first_name": "Angela",
                    "last_name": "Davis",
                    "email": "angela@gacommunity.org",
                    "phone": "678-555-1515",
                    "company_name": "Georgia Community Foundation",
                    "entity_type": EntityType.nonprofit,
                    "client_type": ClientType.active,
                    "risk_tolerance_score": 42,
                    "risk_profile": RiskProfile.moderate_conservative,
                    "total_aum": Decimal("3800000.00"),
                    "address_line1": "100 Edgewood Ave NE",
                    "city": "Atlanta",
                    "state": "GA",
                    "zip": "30303",
                    "assigned_to": ED_USER_ID,
                    "ein": "58-8901234",
                    "tags": ["nonprofit", "endowment", "high-net-worth"],
                },
            ]

            for data in clients_data:
                client = Client(id=uuid.uuid4(), status=ClientStatus.active, **data)
                db.add(client)

            db.commit()
            print("Seeded 15 clients.")
        else:
            print(f"Clients already exist ({existing_clients}), skipping.")

    finally:
        db.close()


# ─── Fixed Portfolio UUIDs ──────────────────────────────────────────────────
PORTFOLIO_1_ID = uuid.UUID("c1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f")
PORTFOLIO_2_ID = uuid.UUID("d2e3f4a5-b6c7-4d8e-9f0a-1b2c3d4e5f6a")
PORTFOLIO_3_ID = uuid.UUID("e3f4a5b6-c7d8-4e9f-0a1b-2c3d4e5f6a7b")
PORTFOLIO_4_ID = uuid.UUID("f4a5b6c7-d8e9-4f0a-1b2c-3d4e5f6a7b8c")
PORTFOLIO_5_ID = uuid.UUID("a5b6c7d8-e9f0-4a1b-2c3d-4e5f6a7b8c9d")


def seed_model_portfolios():
    """Seed 5 model portfolios with target allocations."""
    db = SessionLocal()
    try:
        existing = db.query(ModelPortfolio).count()
        if existing > 0:
            print(f"Model portfolios already exist ({existing}), skipping.")
            return

        models = [
            ModelPortfolio(
                id=uuid.uuid4(),
                name="Conservative Income",
                description="Capital preservation with income focus. Heavy fixed income allocation with moderate equity exposure for inflation protection.",
                risk_profile=RiskProfile.conservative,
                target_allocations={
                    "equity": 20.0,
                    "fixed_income": 70.0,
                    "cash": 10.0,
                },
                holdings=[
                    {"ticker": "AGG", "weight": 30.0, "asset_class": "fixed_income"},
                    {"ticker": "BND", "weight": 20.0, "asset_class": "fixed_income"},
                    {"ticker": "TLT", "weight": 10.0, "asset_class": "fixed_income"},
                    {"ticker": "VCSH", "weight": 10.0, "asset_class": "fixed_income"},
                    {"ticker": "SCHD", "weight": 10.0, "asset_class": "equity"},
                    {"ticker": "VTI", "weight": 10.0, "asset_class": "equity"},
                ],
                factor_tilts={"dividend": 0.05, "low_vol": 0.03},
                benchmark="AGG",
                is_active=True,
            ),
            ModelPortfolio(
                id=uuid.uuid4(),
                name="Moderate Growth",
                description="Balanced approach with growth tilt. Diversified equity core complemented by fixed income stabilizers.",
                risk_profile=RiskProfile.moderate,
                target_allocations={
                    "equity": 60.0,
                    "fixed_income": 30.0,
                    "alternative": 5.0,
                    "cash": 5.0,
                },
                holdings=[
                    {"ticker": "VTI", "weight": 30.0, "asset_class": "equity"},
                    {"ticker": "VXUS", "weight": 15.0, "asset_class": "equity"},
                    {"ticker": "QQQ", "weight": 15.0, "asset_class": "equity"},
                    {"ticker": "AGG", "weight": 20.0, "asset_class": "fixed_income"},
                    {"ticker": "BND", "weight": 10.0, "asset_class": "fixed_income"},
                    {"ticker": "GLD", "weight": 5.0, "asset_class": "alternative"},
                ],
                factor_tilts={"growth": 0.03, "quality": 0.02},
                benchmark="SPY",
                is_active=True,
            ),
            ModelPortfolio(
                id=uuid.uuid4(),
                name="Balanced",
                description="Classic 50/40/10 split for long-term wealth building with downside protection.",
                risk_profile=RiskProfile.moderate,
                target_allocations={
                    "equity": 50.0,
                    "fixed_income": 40.0,
                    "alternative": 5.0,
                    "cash": 5.0,
                },
                holdings=[
                    {"ticker": "VTI", "weight": 25.0, "asset_class": "equity"},
                    {"ticker": "VXUS", "weight": 15.0, "asset_class": "equity"},
                    {"ticker": "SCHD", "weight": 10.0, "asset_class": "equity"},
                    {"ticker": "AGG", "weight": 25.0, "asset_class": "fixed_income"},
                    {"ticker": "TLT", "weight": 15.0, "asset_class": "fixed_income"},
                    {"ticker": "VNQ", "weight": 5.0, "asset_class": "alternative"},
                ],
                factor_tilts={"quality": 0.02, "dividend": 0.02},
                benchmark="SPY",
                is_active=True,
            ),
            ModelPortfolio(
                id=uuid.uuid4(),
                name="Growth",
                description="Equity-heavy allocation for long time horizons. Emphasizes US large-cap growth with international diversification.",
                risk_profile=RiskProfile.moderate_aggressive,
                target_allocations={
                    "equity": 75.0,
                    "fixed_income": 15.0,
                    "alternative": 5.0,
                    "cash": 5.0,
                },
                holdings=[
                    {"ticker": "SPY", "weight": 30.0, "asset_class": "equity"},
                    {"ticker": "QQQ", "weight": 20.0, "asset_class": "equity"},
                    {"ticker": "VXUS", "weight": 15.0, "asset_class": "equity"},
                    {"ticker": "VTI", "weight": 10.0, "asset_class": "equity"},
                    {"ticker": "BND", "weight": 10.0, "asset_class": "fixed_income"},
                    {"ticker": "GLD", "weight": 5.0, "asset_class": "alternative"},
                ],
                factor_tilts={"growth": 0.05, "momentum": 0.03},
                benchmark="SPY",
                is_active=True,
            ),
            ModelPortfolio(
                id=uuid.uuid4(),
                name="Aggressive",
                description="Maximum growth potential. Concentrated equity exposure with minimal fixed income for investors with high risk tolerance and long horizons.",
                risk_profile=RiskProfile.aggressive,
                target_allocations={
                    "equity": 90.0,
                    "fixed_income": 5.0,
                    "cash": 5.0,
                },
                holdings=[
                    {"ticker": "SPY", "weight": 25.0, "asset_class": "equity"},
                    {"ticker": "QQQ", "weight": 25.0, "asset_class": "equity"},
                    {"ticker": "VTI", "weight": 15.0, "asset_class": "equity"},
                    {"ticker": "VXUS", "weight": 15.0, "asset_class": "equity"},
                    {"ticker": "ARKK", "weight": 10.0, "asset_class": "equity"},
                    {"ticker": "BND", "weight": 5.0, "asset_class": "fixed_income"},
                ],
                factor_tilts={"growth": 0.08, "momentum": 0.05},
                benchmark="QQQ",
                is_active=True,
            ),
        ]

        db.add_all(models)
        db.commit()
        print("Seeded 5 model portfolios.")
    finally:
        db.close()


def seed_portfolios():
    """Seed 5 client portfolios with realistic holdings."""
    db = SessionLocal()
    try:
        existing = db.query(Portfolio).count()
        if existing > 0:
            print(f"Portfolios already exist ({existing}), skipping.")
            return

        # Get client IDs by name for assignment
        clients = db.query(Client).all()
        client_map = {f"{c.first_name} {c.last_name}": c.id for c in clients}

        # ── Portfolio 1: Conservative (~$750K) — Robert Williams ────────
        p1 = Portfolio(
            id=PORTFOLIO_1_ID,
            client_id=client_map.get("Robert Williams"),
            name="Williams Conservative Income",
            portfolio_type=PortfolioType.current,
            source=PortfolioSource.manual,
            status=PortfolioStatus.active,
            total_value=Decimal("750000.00"),
            cash_balance=Decimal("52500.00"),
            target_cash_pct=Decimal("7.00"),
            as_of_date=date(2026, 3, 1),
            risk_profile=RiskProfile.conservative,
            factor_tilts={"dividend": 0.05, "low_vol": 0.03},
            benchmark="AGG",
            created_by=ED_USER_ID,
        )
        db.add(p1)
        db.flush()

        p1_holdings = [
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_1_ID,
                ticker="AGG", security_name="iShares Core US Aggregate Bond ETF",
                asset_class=AssetClass.fixed_income, sub_class="us_aggregate",
                quantity=Decimal("1500"), price=Decimal("98.50"),
                market_value=Decimal("147750.00"), cost_basis=Decimal("153000.00"),
                unrealized_gain_loss=Decimal("-5250.00"),
                weight_pct=Decimal("19.7000"), expense_ratio=Decimal("0.0003"),
                sector="Fixed Income", purchase_date=date(2024, 6, 15),
                holding_period=HoldingPeriod.long_term,
            ),
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_1_ID,
                ticker="BND", security_name="Vanguard Total Bond Market ETF",
                asset_class=AssetClass.fixed_income, sub_class="us_aggregate",
                quantity=Decimal("1800"), price=Decimal("71.20"),
                market_value=Decimal("128160.00"), cost_basis=Decimal("126000.00"),
                unrealized_gain_loss=Decimal("2160.00"),
                weight_pct=Decimal("17.0900"), expense_ratio=Decimal("0.0003"),
                sector="Fixed Income", purchase_date=date(2023, 11, 10),
                holding_period=HoldingPeriod.long_term,
            ),
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_1_ID,
                ticker="TLT", security_name="iShares 20+ Year Treasury Bond ETF",
                asset_class=AssetClass.fixed_income, sub_class="long_term_treasury",
                quantity=Decimal("700"), price=Decimal("88.30"),
                market_value=Decimal("61810.00"), cost_basis=Decimal("77000.00"),
                unrealized_gain_loss=Decimal("-15190.00"),
                weight_pct=Decimal("8.2400"), expense_ratio=Decimal("0.0015"),
                sector="Fixed Income", purchase_date=date(2023, 3, 20),
                holding_period=HoldingPeriod.long_term,
            ),
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_1_ID,
                ticker="VCSH", security_name="Vanguard Short-Term Corporate Bond ETF",
                asset_class=AssetClass.fixed_income, sub_class="short_term_corporate",
                quantity=Decimal("1200"), price=Decimal("76.80"),
                market_value=Decimal("92160.00"), cost_basis=Decimal("90000.00"),
                unrealized_gain_loss=Decimal("2160.00"),
                weight_pct=Decimal("12.2900"), expense_ratio=Decimal("0.0004"),
                sector="Fixed Income", purchase_date=date(2024, 1, 5),
                holding_period=HoldingPeriod.long_term,
            ),
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_1_ID,
                ticker="LQD", security_name="iShares iBoxx Investment Grade Corporate Bond ETF",
                asset_class=AssetClass.fixed_income, sub_class="investment_grade_corporate",
                quantity=Decimal("600"), price=Decimal("105.50"),
                market_value=Decimal("63300.00"), cost_basis=Decimal("66000.00"),
                unrealized_gain_loss=Decimal("-2700.00"),
                weight_pct=Decimal("8.4400"), expense_ratio=Decimal("0.0014"),
                sector="Fixed Income", purchase_date=date(2024, 4, 10),
                holding_period=HoldingPeriod.long_term,
            ),
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_1_ID,
                ticker="VTI", security_name="Vanguard Total Stock Market ETF",
                asset_class=AssetClass.equity, sub_class="us_total_market",
                quantity=Decimal("450"), price=Decimal("242.80"),
                market_value=Decimal("109260.00"), cost_basis=Decimal("99000.00"),
                unrealized_gain_loss=Decimal("10260.00"),
                weight_pct=Decimal("14.5700"), expense_ratio=Decimal("0.0003"),
                sector="Broad Market", purchase_date=date(2023, 8, 1),
                holding_period=HoldingPeriod.long_term,
            ),
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_1_ID,
                ticker="SCHD", security_name="Schwab US Dividend Equity ETF",
                asset_class=AssetClass.equity, sub_class="us_dividend",
                quantity=Decimal("1200"), price=Decimal("79.22"),
                market_value=Decimal("95060.00"), cost_basis=Decimal("84000.00"),
                unrealized_gain_loss=Decimal("11060.00"),
                weight_pct=Decimal("12.6700"), expense_ratio=Decimal("0.0006"),
                sector="Dividend", purchase_date=date(2023, 5, 15),
                holding_period=HoldingPeriod.long_term,
            ),
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_1_ID,
                ticker="CASH", security_name="Cash & Cash Equivalents",
                asset_class=AssetClass.cash,
                quantity=Decimal("1"), price=Decimal("52500.00"),
                market_value=Decimal("52500.00"), cost_basis=Decimal("52500.00"),
                unrealized_gain_loss=Decimal("0.00"),
                weight_pct=Decimal("7.0000"),
            ),
        ]
        db.add_all(p1_holdings)

        # ── Portfolio 2: Growth (~$1.2M) — James Crawford (has drift) ───
        p2 = Portfolio(
            id=PORTFOLIO_2_ID,
            client_id=client_map.get("James Crawford"),
            name="Crawford Growth Portfolio",
            portfolio_type=PortfolioType.current,
            source=PortfolioSource.manual,
            status=PortfolioStatus.active,
            total_value=Decimal("1200000.00"),
            cash_balance=Decimal("36000.00"),
            target_cash_pct=Decimal("5.00"),
            as_of_date=date(2026, 3, 1),
            risk_profile=RiskProfile.moderate_aggressive,
            factor_tilts={"growth": 0.05, "momentum": 0.03},
            benchmark="SPY",
            created_by=ED_USER_ID,
        )
        db.add(p2)
        db.flush()

        p2_holdings = [
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_2_ID,
                ticker="SPY", security_name="SPDR S&P 500 ETF Trust",
                asset_class=AssetClass.equity, sub_class="us_large_cap_blend",
                quantity=Decimal("350"), price=Decimal("528.50"),
                market_value=Decimal("184975.00"), cost_basis=Decimal("157500.00"),
                unrealized_gain_loss=Decimal("27475.00"),
                weight_pct=Decimal("15.4100"), expense_ratio=Decimal("0.0009"),
                sector="Broad Market", purchase_date=date(2023, 1, 15),
                holding_period=HoldingPeriod.long_term,
            ),
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_2_ID,
                ticker="QQQ", security_name="Invesco QQQ Trust",
                asset_class=AssetClass.equity, sub_class="us_large_cap_growth",
                quantity=Decimal("280"), price=Decimal("485.20"),
                market_value=Decimal("135856.00"), cost_basis=Decimal("112000.00"),
                unrealized_gain_loss=Decimal("23856.00"),
                weight_pct=Decimal("11.3200"), expense_ratio=Decimal("0.0020"),
                sector="Technology", purchase_date=date(2023, 3, 10),
                holding_period=HoldingPeriod.long_term,
            ),
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_2_ID,
                ticker="AAPL", security_name="Apple Inc.",
                asset_class=AssetClass.equity, sub_class="us_large_cap_growth",
                quantity=Decimal("500"), price=Decimal("192.50"),
                market_value=Decimal("96250.00"), cost_basis=Decimal("75000.00"),
                unrealized_gain_loss=Decimal("21250.00"),
                weight_pct=Decimal("8.0200"), sector="Technology",
                purchase_date=date(2022, 9, 1),
                holding_period=HoldingPeriod.long_term,
            ),
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_2_ID,
                ticker="MSFT", security_name="Microsoft Corporation",
                asset_class=AssetClass.equity, sub_class="us_large_cap_growth",
                quantity=Decimal("250"), price=Decimal("415.30"),
                market_value=Decimal("103825.00"), cost_basis=Decimal("62500.00"),
                unrealized_gain_loss=Decimal("41325.00"),
                weight_pct=Decimal("8.6500"), sector="Technology",
                purchase_date=date(2022, 6, 15),
                holding_period=HoldingPeriod.long_term,
            ),
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_2_ID,
                ticker="GOOGL", security_name="Alphabet Inc. Class A",
                asset_class=AssetClass.equity, sub_class="us_large_cap_growth",
                quantity=Decimal("400"), price=Decimal("175.80"),
                market_value=Decimal("70320.00"), cost_basis=Decimal("48000.00"),
                unrealized_gain_loss=Decimal("22320.00"),
                weight_pct=Decimal("5.8600"), sector="Communication Services",
                purchase_date=date(2022, 11, 20),
                holding_period=HoldingPeriod.long_term,
            ),
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_2_ID,
                ticker="AMZN", security_name="Amazon.com Inc.",
                asset_class=AssetClass.equity, sub_class="us_large_cap_growth",
                quantity=Decimal("350"), price=Decimal("198.40"),
                market_value=Decimal("69440.00"), cost_basis=Decimal("45500.00"),
                unrealized_gain_loss=Decimal("23940.00"),
                weight_pct=Decimal("5.7900"), sector="Consumer Discretionary",
                purchase_date=date(2023, 2, 5),
                holding_period=HoldingPeriod.long_term,
            ),
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_2_ID,
                ticker="NVDA", security_name="NVIDIA Corporation",
                asset_class=AssetClass.equity, sub_class="us_large_cap_growth",
                quantity=Decimal("200"), price=Decimal("875.60"),
                market_value=Decimal("175120.00"), cost_basis=Decimal("50000.00"),
                unrealized_gain_loss=Decimal("125120.00"),
                weight_pct=Decimal("14.5900"), sector="Technology",
                purchase_date=date(2022, 12, 1),
                holding_period=HoldingPeriod.long_term,
            ),
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_2_ID,
                ticker="TSLA", security_name="Tesla Inc.",
                asset_class=AssetClass.equity, sub_class="us_large_cap_growth",
                quantity=Decimal("300"), price=Decimal("178.90"),
                market_value=Decimal("53670.00"), cost_basis=Decimal("75000.00"),
                unrealized_gain_loss=Decimal("-21330.00"),
                weight_pct=Decimal("4.4700"), sector="Consumer Discretionary",
                purchase_date=date(2023, 7, 1),
                holding_period=HoldingPeriod.long_term,
            ),
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_2_ID,
                ticker="META", security_name="Meta Platforms Inc.",
                asset_class=AssetClass.equity, sub_class="us_large_cap_growth",
                quantity=Decimal("120"), price=Decimal("525.40"),
                market_value=Decimal("63048.00"), cost_basis=Decimal("36000.00"),
                unrealized_gain_loss=Decimal("27048.00"),
                weight_pct=Decimal("5.2500"), sector="Communication Services",
                purchase_date=date(2023, 4, 15),
                holding_period=HoldingPeriod.long_term,
            ),
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_2_ID,
                ticker="VTI", security_name="Vanguard Total Stock Market ETF",
                asset_class=AssetClass.equity, sub_class="us_total_market",
                quantity=Decimal("200"), price=Decimal("242.80"),
                market_value=Decimal("48560.00"), cost_basis=Decimal("44000.00"),
                unrealized_gain_loss=Decimal("4560.00"),
                weight_pct=Decimal("4.0500"), expense_ratio=Decimal("0.0003"),
                sector="Broad Market", purchase_date=date(2024, 1, 10),
                holding_period=HoldingPeriod.long_term,
            ),
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_2_ID,
                ticker="VXUS", security_name="Vanguard Total International Stock ETF",
                asset_class=AssetClass.equity, sub_class="international_developed",
                quantity=Decimal("800"), price=Decimal("59.85"),
                market_value=Decimal("47880.00"), cost_basis=Decimal("44000.00"),
                unrealized_gain_loss=Decimal("3880.00"),
                weight_pct=Decimal("3.9900"), expense_ratio=Decimal("0.0007"),
                sector="International", purchase_date=date(2024, 3, 1),
                holding_period=HoldingPeriod.long_term,
            ),
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_2_ID,
                ticker="BND", security_name="Vanguard Total Bond Market ETF",
                asset_class=AssetClass.fixed_income, sub_class="us_aggregate",
                quantity=Decimal("1200"), price=Decimal("71.20"),
                market_value=Decimal("85440.00"), cost_basis=Decimal("84000.00"),
                unrealized_gain_loss=Decimal("1440.00"),
                weight_pct=Decimal("7.1200"), expense_ratio=Decimal("0.0003"),
                sector="Fixed Income", purchase_date=date(2024, 2, 15),
                holding_period=HoldingPeriod.long_term,
            ),
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_2_ID,
                ticker="CASH", security_name="Cash & Cash Equivalents",
                asset_class=AssetClass.cash,
                quantity=Decimal("1"), price=Decimal("36000.00"),
                market_value=Decimal("36000.00"), cost_basis=Decimal("36000.00"),
                unrealized_gain_loss=Decimal("0.00"),
                weight_pct=Decimal("3.0000"),
            ),
        ]
        db.add_all(p2_holdings)

        # ── Portfolio 3: Balanced (~$500K) — Patricia Nguyen ────────────
        p3 = Portfolio(
            id=PORTFOLIO_3_ID,
            client_id=client_map.get("Patricia Nguyen"),
            name="Nguyen Balanced Portfolio",
            portfolio_type=PortfolioType.current,
            source=PortfolioSource.manual,
            status=PortfolioStatus.active,
            total_value=Decimal("500000.00"),
            cash_balance=Decimal("25000.00"),
            target_cash_pct=Decimal("5.00"),
            as_of_date=date(2026, 3, 1),
            risk_profile=RiskProfile.moderate,
            factor_tilts={"quality": 0.03, "dividend": 0.02},
            benchmark="SPY",
            created_by=SARAH_USER_ID,
        )
        db.add(p3)
        db.flush()

        p3_holdings = [
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_3_ID,
                ticker="VTI", security_name="Vanguard Total Stock Market ETF",
                asset_class=AssetClass.equity, sub_class="us_total_market",
                quantity=Decimal("500"), price=Decimal("242.80"),
                market_value=Decimal("121400.00"), cost_basis=Decimal("110000.00"),
                unrealized_gain_loss=Decimal("11400.00"),
                weight_pct=Decimal("24.2800"), expense_ratio=Decimal("0.0003"),
                sector="Broad Market", purchase_date=date(2023, 6, 1),
                holding_period=HoldingPeriod.long_term,
            ),
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_3_ID,
                ticker="VXUS", security_name="Vanguard Total International Stock ETF",
                asset_class=AssetClass.equity, sub_class="international_developed",
                quantity=Decimal("800"), price=Decimal("59.85"),
                market_value=Decimal("47880.00"), cost_basis=Decimal("44000.00"),
                unrealized_gain_loss=Decimal("3880.00"),
                weight_pct=Decimal("9.5800"), expense_ratio=Decimal("0.0007"),
                sector="International", purchase_date=date(2023, 6, 1),
                holding_period=HoldingPeriod.long_term,
            ),
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_3_ID,
                ticker="AGG", security_name="iShares Core US Aggregate Bond ETF",
                asset_class=AssetClass.fixed_income, sub_class="us_aggregate",
                quantity=Decimal("1000"), price=Decimal("98.50"),
                market_value=Decimal("98500.00"), cost_basis=Decimal("100000.00"),
                unrealized_gain_loss=Decimal("-1500.00"),
                weight_pct=Decimal("19.7000"), expense_ratio=Decimal("0.0003"),
                sector="Fixed Income", purchase_date=date(2024, 1, 15),
                holding_period=HoldingPeriod.long_term,
            ),
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_3_ID,
                ticker="GLD", security_name="SPDR Gold Shares",
                asset_class=AssetClass.commodity,
                quantity=Decimal("200"), price=Decimal("215.40"),
                market_value=Decimal("43080.00"), cost_basis=Decimal("36000.00"),
                unrealized_gain_loss=Decimal("7080.00"),
                weight_pct=Decimal("8.6200"), expense_ratio=Decimal("0.0040"),
                sector="Commodities", purchase_date=date(2023, 9, 1),
                holding_period=HoldingPeriod.long_term,
            ),
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_3_ID,
                ticker="VNQ", security_name="Vanguard Real Estate ETF",
                asset_class=AssetClass.real_estate,
                quantity=Decimal("500"), price=Decimal("82.60"),
                market_value=Decimal("41300.00"), cost_basis=Decimal("45000.00"),
                unrealized_gain_loss=Decimal("-3700.00"),
                weight_pct=Decimal("8.2600"), expense_ratio=Decimal("0.0012"),
                sector="Real Estate", purchase_date=date(2024, 2, 1),
                holding_period=HoldingPeriod.long_term,
            ),
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_3_ID,
                ticker="SCHD", security_name="Schwab US Dividend Equity ETF",
                asset_class=AssetClass.equity, sub_class="us_dividend",
                quantity=Decimal("1600"), price=Decimal("79.22"),
                market_value=Decimal("126752.00"), cost_basis=Decimal("112000.00"),
                unrealized_gain_loss=Decimal("14752.00"),
                weight_pct=Decimal("25.3500"), expense_ratio=Decimal("0.0006"),
                sector="Dividend", purchase_date=date(2023, 4, 15),
                holding_period=HoldingPeriod.long_term,
            ),
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_3_ID,
                ticker="CASH", security_name="Cash & Cash Equivalents",
                asset_class=AssetClass.cash,
                quantity=Decimal("1"), price=Decimal("25000.00"),
                market_value=Decimal("25000.00"), cost_basis=Decimal("25000.00"),
                unrealized_gain_loss=Decimal("0.00"),
                weight_pct=Decimal("5.0000"),
            ),
        ]
        db.add_all(p3_holdings)

        # ── Portfolio 4: Aggressive (~$350K) — David Chen ───────────────
        # Heavy tech, unrealized losses on ARKK, SOFI, COIN (TLH targets)
        p4 = Portfolio(
            id=PORTFOLIO_4_ID,
            client_id=client_map.get("David Chen"),
            name="Chen Aggressive Growth",
            portfolio_type=PortfolioType.current,
            source=PortfolioSource.manual,
            status=PortfolioStatus.active,
            total_value=Decimal("350000.00"),
            cash_balance=Decimal("10500.00"),
            target_cash_pct=Decimal("3.00"),
            as_of_date=date(2026, 3, 1),
            risk_profile=RiskProfile.aggressive,
            factor_tilts={"growth": 0.08, "momentum": 0.05},
            benchmark="QQQ",
            created_by=SARAH_USER_ID,
        )
        db.add(p4)
        db.flush()

        p4_holdings = [
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_4_ID,
                ticker="QQQ", security_name="Invesco QQQ Trust",
                asset_class=AssetClass.equity, sub_class="us_large_cap_growth",
                quantity=Decimal("100"), price=Decimal("485.20"),
                market_value=Decimal("48520.00"), cost_basis=Decimal("40000.00"),
                unrealized_gain_loss=Decimal("8520.00"),
                weight_pct=Decimal("13.8600"), expense_ratio=Decimal("0.0020"),
                sector="Technology", purchase_date=date(2023, 5, 1),
                holding_period=HoldingPeriod.long_term,
            ),
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_4_ID,
                ticker="ARKK", security_name="ARK Innovation ETF",
                asset_class=AssetClass.equity, sub_class="us_thematic",
                quantity=Decimal("800"), price=Decimal("42.15"),
                market_value=Decimal("33720.00"), cost_basis=Decimal("72000.00"),
                unrealized_gain_loss=Decimal("-38280.00"),
                weight_pct=Decimal("9.6300"), expense_ratio=Decimal("0.0075"),
                sector="Innovation", purchase_date=date(2022, 1, 15),
                holding_period=HoldingPeriod.long_term,
            ),
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_4_ID,
                ticker="TSLA", security_name="Tesla Inc.",
                asset_class=AssetClass.equity, sub_class="us_large_cap_growth",
                quantity=Decimal("200"), price=Decimal("178.90"),
                market_value=Decimal("35780.00"), cost_basis=Decimal("30000.00"),
                unrealized_gain_loss=Decimal("5780.00"),
                weight_pct=Decimal("10.2200"), sector="Consumer Discretionary",
                purchase_date=date(2023, 8, 1),
                holding_period=HoldingPeriod.long_term,
            ),
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_4_ID,
                ticker="NVDA", security_name="NVIDIA Corporation",
                asset_class=AssetClass.equity, sub_class="us_large_cap_growth",
                quantity=Decimal("80"), price=Decimal("875.60"),
                market_value=Decimal("70048.00"), cost_basis=Decimal("24000.00"),
                unrealized_gain_loss=Decimal("46048.00"),
                weight_pct=Decimal("20.0100"), sector="Technology",
                purchase_date=date(2022, 10, 1),
                holding_period=HoldingPeriod.long_term,
            ),
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_4_ID,
                ticker="AMD", security_name="Advanced Micro Devices Inc.",
                asset_class=AssetClass.equity, sub_class="us_large_cap_growth",
                quantity=Decimal("250"), price=Decimal("165.40"),
                market_value=Decimal("41350.00"), cost_basis=Decimal("32500.00"),
                unrealized_gain_loss=Decimal("8850.00"),
                weight_pct=Decimal("11.8100"), sector="Technology",
                purchase_date=date(2023, 2, 15),
                holding_period=HoldingPeriod.long_term,
            ),
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_4_ID,
                ticker="SOFI", security_name="SoFi Technologies Inc.",
                asset_class=AssetClass.equity, sub_class="us_small_cap",
                quantity=Decimal("3000"), price=Decimal("8.45"),
                market_value=Decimal("25350.00"), cost_basis=Decimal("42000.00"),
                unrealized_gain_loss=Decimal("-16650.00"),
                weight_pct=Decimal("7.2400"), sector="Financials",
                purchase_date=date(2022, 3, 1),
                holding_period=HoldingPeriod.long_term,
            ),
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_4_ID,
                ticker="COIN", security_name="Coinbase Global Inc.",
                asset_class=AssetClass.equity, sub_class="us_mid_cap",
                quantity=Decimal("300"), price=Decimal("215.80"),
                market_value=Decimal("64740.00"), cost_basis=Decimal("90000.00"),
                unrealized_gain_loss=Decimal("-25260.00"),
                weight_pct=Decimal("18.5000"), sector="Financials",
                purchase_date=date(2022, 5, 1),
                holding_period=HoldingPeriod.long_term,
            ),
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_4_ID,
                ticker="CASH", security_name="Cash & Cash Equivalents",
                asset_class=AssetClass.cash,
                quantity=Decimal("1"), price=Decimal("10500.00"),
                market_value=Decimal("10500.00"), cost_basis=Decimal("10500.00"),
                unrealized_gain_loss=Decimal("0.00"),
                weight_pct=Decimal("3.0000"),
            ),
        ]
        db.add_all(p4_holdings)

        # ── Portfolio 5: Moderate (~$2M) — Linda Patel ──────────────────
        # Unrealized losses on TLT and VNQ (TLH targets)
        p5 = Portfolio(
            id=PORTFOLIO_5_ID,
            client_id=client_map.get("Linda Patel"),
            name="Patel Moderate Portfolio",
            portfolio_type=PortfolioType.current,
            source=PortfolioSource.manual,
            status=PortfolioStatus.active,
            total_value=Decimal("2000000.00"),
            cash_balance=Decimal("80000.00"),
            target_cash_pct=Decimal("4.00"),
            as_of_date=date(2026, 3, 1),
            risk_profile=RiskProfile.moderate,
            factor_tilts={"quality": 0.04, "value": 0.02},
            benchmark="SPY",
            created_by=ED_USER_ID,
        )
        db.add(p5)
        db.flush()

        p5_holdings = [
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_5_ID,
                ticker="SPY", security_name="SPDR S&P 500 ETF Trust",
                asset_class=AssetClass.equity, sub_class="us_large_cap_blend",
                quantity=Decimal("600"), price=Decimal("528.50"),
                market_value=Decimal("317100.00"), cost_basis=Decimal("270000.00"),
                unrealized_gain_loss=Decimal("47100.00"),
                weight_pct=Decimal("15.8600"), expense_ratio=Decimal("0.0009"),
                sector="Broad Market", purchase_date=date(2022, 8, 1),
                holding_period=HoldingPeriod.long_term,
            ),
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_5_ID,
                ticker="IVV", security_name="iShares Core S&P 500 ETF",
                asset_class=AssetClass.equity, sub_class="us_large_cap_blend",
                quantity=Decimal("400"), price=Decimal("530.20"),
                market_value=Decimal("212080.00"), cost_basis=Decimal("180000.00"),
                unrealized_gain_loss=Decimal("32080.00"),
                weight_pct=Decimal("10.6000"), expense_ratio=Decimal("0.0003"),
                sector="Broad Market", purchase_date=date(2023, 1, 10),
                holding_period=HoldingPeriod.long_term,
            ),
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_5_ID,
                ticker="BND", security_name="Vanguard Total Bond Market ETF",
                asset_class=AssetClass.fixed_income, sub_class="us_aggregate",
                quantity=Decimal("3500"), price=Decimal("71.20"),
                market_value=Decimal("249200.00"), cost_basis=Decimal("245000.00"),
                unrealized_gain_loss=Decimal("4200.00"),
                weight_pct=Decimal("12.4600"), expense_ratio=Decimal("0.0003"),
                sector="Fixed Income", purchase_date=date(2023, 6, 15),
                holding_period=HoldingPeriod.long_term,
            ),
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_5_ID,
                ticker="TLT", security_name="iShares 20+ Year Treasury Bond ETF",
                asset_class=AssetClass.fixed_income, sub_class="long_term_treasury",
                quantity=Decimal("2000"), price=Decimal("88.30"),
                market_value=Decimal("176600.00"), cost_basis=Decimal("220000.00"),
                unrealized_gain_loss=Decimal("-43400.00"),
                weight_pct=Decimal("8.8300"), expense_ratio=Decimal("0.0015"),
                sector="Fixed Income", purchase_date=date(2022, 6, 1),
                holding_period=HoldingPeriod.long_term,
            ),
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_5_ID,
                ticker="VNQ", security_name="Vanguard Real Estate ETF",
                asset_class=AssetClass.real_estate,
                quantity=Decimal("2500"), price=Decimal("82.60"),
                market_value=Decimal("206500.00"), cost_basis=Decimal("250000.00"),
                unrealized_gain_loss=Decimal("-43500.00"),
                weight_pct=Decimal("10.3300"), expense_ratio=Decimal("0.0012"),
                sector="Real Estate", purchase_date=date(2022, 4, 1),
                holding_period=HoldingPeriod.long_term,
            ),
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_5_ID,
                ticker="GLD", security_name="SPDR Gold Shares",
                asset_class=AssetClass.commodity,
                quantity=Decimal("500"), price=Decimal("215.40"),
                market_value=Decimal("107700.00"), cost_basis=Decimal("90000.00"),
                unrealized_gain_loss=Decimal("17700.00"),
                weight_pct=Decimal("5.3900"), expense_ratio=Decimal("0.0040"),
                sector="Commodities", purchase_date=date(2023, 3, 1),
                holding_period=HoldingPeriod.long_term,
            ),
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_5_ID,
                ticker="VXUS", security_name="Vanguard Total International Stock ETF",
                asset_class=AssetClass.equity, sub_class="international_developed",
                quantity=Decimal("5000"), price=Decimal("59.85"),
                market_value=Decimal("299250.00"), cost_basis=Decimal("275000.00"),
                unrealized_gain_loss=Decimal("24250.00"),
                weight_pct=Decimal("14.9600"), expense_ratio=Decimal("0.0007"),
                sector="International", purchase_date=date(2023, 5, 1),
                holding_period=HoldingPeriod.long_term,
            ),
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_5_ID,
                ticker="SCHD", security_name="Schwab US Dividend Equity ETF",
                asset_class=AssetClass.equity, sub_class="us_dividend",
                quantity=Decimal("3500"), price=Decimal("79.22"),
                market_value=Decimal("277270.00"), cost_basis=Decimal("245000.00"),
                unrealized_gain_loss=Decimal("32270.00"),
                weight_pct=Decimal("13.8600"), expense_ratio=Decimal("0.0006"),
                sector="Dividend", purchase_date=date(2023, 2, 1),
                holding_period=HoldingPeriod.long_term,
            ),
            Holding(
                id=uuid.uuid4(), portfolio_id=PORTFOLIO_5_ID,
                ticker="CASH", security_name="Cash & Cash Equivalents",
                asset_class=AssetClass.cash,
                quantity=Decimal("1"), price=Decimal("80000.00"),
                market_value=Decimal("80000.00"), cost_basis=Decimal("80000.00"),
                unrealized_gain_loss=Decimal("0.00"),
                weight_pct=Decimal("4.0000"),
            ),
        ]
        db.add_all(p5_holdings)

        # ── Target Allocations for each portfolio ───────────────────────
        target_allocs = [
            # Portfolio 1 — Conservative
            TargetAllocation(id=uuid.uuid4(), portfolio_id=PORTFOLIO_1_ID, asset_class=AssetClass.fixed_income, target_pct=Decimal("70.00"), min_pct=Decimal("60.00"), max_pct=Decimal("80.00")),
            TargetAllocation(id=uuid.uuid4(), portfolio_id=PORTFOLIO_1_ID, asset_class=AssetClass.equity, target_pct=Decimal("20.00"), min_pct=Decimal("15.00"), max_pct=Decimal("30.00")),
            TargetAllocation(id=uuid.uuid4(), portfolio_id=PORTFOLIO_1_ID, asset_class=AssetClass.cash, target_pct=Decimal("10.00"), min_pct=Decimal("5.00"), max_pct=Decimal("15.00")),
            # Portfolio 2 — Growth
            TargetAllocation(id=uuid.uuid4(), portfolio_id=PORTFOLIO_2_ID, asset_class=AssetClass.equity, target_pct=Decimal("75.00"), min_pct=Decimal("65.00"), max_pct=Decimal("85.00")),
            TargetAllocation(id=uuid.uuid4(), portfolio_id=PORTFOLIO_2_ID, asset_class=AssetClass.fixed_income, target_pct=Decimal("15.00"), min_pct=Decimal("10.00"), max_pct=Decimal("25.00")),
            TargetAllocation(id=uuid.uuid4(), portfolio_id=PORTFOLIO_2_ID, asset_class=AssetClass.cash, target_pct=Decimal("5.00"), min_pct=Decimal("2.00"), max_pct=Decimal("10.00")),
            TargetAllocation(id=uuid.uuid4(), portfolio_id=PORTFOLIO_2_ID, asset_class=AssetClass.alternative, target_pct=Decimal("5.00"), min_pct=Decimal("0.00"), max_pct=Decimal("10.00")),
            # Portfolio 3 — Balanced
            TargetAllocation(id=uuid.uuid4(), portfolio_id=PORTFOLIO_3_ID, asset_class=AssetClass.equity, target_pct=Decimal("50.00"), min_pct=Decimal("40.00"), max_pct=Decimal("60.00")),
            TargetAllocation(id=uuid.uuid4(), portfolio_id=PORTFOLIO_3_ID, asset_class=AssetClass.fixed_income, target_pct=Decimal("30.00"), min_pct=Decimal("20.00"), max_pct=Decimal("40.00")),
            TargetAllocation(id=uuid.uuid4(), portfolio_id=PORTFOLIO_3_ID, asset_class=AssetClass.alternative, target_pct=Decimal("10.00"), min_pct=Decimal("5.00"), max_pct=Decimal("15.00")),
            TargetAllocation(id=uuid.uuid4(), portfolio_id=PORTFOLIO_3_ID, asset_class=AssetClass.cash, target_pct=Decimal("5.00"), min_pct=Decimal("2.00"), max_pct=Decimal("10.00")),
            TargetAllocation(id=uuid.uuid4(), portfolio_id=PORTFOLIO_3_ID, asset_class=AssetClass.real_estate, target_pct=Decimal("5.00"), min_pct=Decimal("0.00"), max_pct=Decimal("10.00")),
            # Portfolio 4 — Aggressive
            TargetAllocation(id=uuid.uuid4(), portfolio_id=PORTFOLIO_4_ID, asset_class=AssetClass.equity, target_pct=Decimal("90.00"), min_pct=Decimal("80.00"), max_pct=Decimal("95.00")),
            TargetAllocation(id=uuid.uuid4(), portfolio_id=PORTFOLIO_4_ID, asset_class=AssetClass.fixed_income, target_pct=Decimal("5.00"), min_pct=Decimal("0.00"), max_pct=Decimal("10.00")),
            TargetAllocation(id=uuid.uuid4(), portfolio_id=PORTFOLIO_4_ID, asset_class=AssetClass.cash, target_pct=Decimal("5.00"), min_pct=Decimal("2.00"), max_pct=Decimal("8.00")),
            # Portfolio 5 — Moderate
            TargetAllocation(id=uuid.uuid4(), portfolio_id=PORTFOLIO_5_ID, asset_class=AssetClass.equity, target_pct=Decimal("50.00"), min_pct=Decimal("40.00"), max_pct=Decimal("60.00")),
            TargetAllocation(id=uuid.uuid4(), portfolio_id=PORTFOLIO_5_ID, asset_class=AssetClass.fixed_income, target_pct=Decimal("25.00"), min_pct=Decimal("15.00"), max_pct=Decimal("35.00")),
            TargetAllocation(id=uuid.uuid4(), portfolio_id=PORTFOLIO_5_ID, asset_class=AssetClass.real_estate, target_pct=Decimal("10.00"), min_pct=Decimal("5.00"), max_pct=Decimal("15.00")),
            TargetAllocation(id=uuid.uuid4(), portfolio_id=PORTFOLIO_5_ID, asset_class=AssetClass.commodity, target_pct=Decimal("5.00"), min_pct=Decimal("0.00"), max_pct=Decimal("10.00")),
            TargetAllocation(id=uuid.uuid4(), portfolio_id=PORTFOLIO_5_ID, asset_class=AssetClass.cash, target_pct=Decimal("5.00"), min_pct=Decimal("2.00"), max_pct=Decimal("8.00")),
            TargetAllocation(id=uuid.uuid4(), portfolio_id=PORTFOLIO_5_ID, asset_class=AssetClass.alternative, target_pct=Decimal("5.00"), min_pct=Decimal("0.00"), max_pct=Decimal("10.00")),
        ]
        db.add_all(target_allocs)

        db.commit()
        print("Seeded 5 client portfolios with holdings and target allocations.")
    finally:
        db.close()


def seed_etf_constituents():
    """Seed ETF constituent maps for SPY (top 25)."""
    db = SessionLocal()
    try:
        existing = db.query(ETFConstituentMap).count()
        if existing > 0:
            print(f"ETF constituent maps already exist ({existing}), skipping.")
            return

        spy_constituents = [
            ("AAPL", 7.10, "Technology"),
            ("MSFT", 6.80, "Technology"),
            ("AMZN", 3.50, "Consumer Discretionary"),
            ("NVDA", 3.30, "Technology"),
            ("GOOGL", 2.10, "Communication Services"),
            ("GOOG", 1.80, "Communication Services"),
            ("META", 2.40, "Communication Services"),
            ("TSLA", 1.90, "Consumer Discretionary"),
            ("BRK.B", 1.70, "Financials"),
            ("UNH", 1.40, "Healthcare"),
            ("JNJ", 1.20, "Healthcare"),
            ("V", 1.10, "Financials"),
            ("XOM", 1.10, "Energy"),
            ("JPM", 1.20, "Financials"),
            ("PG", 1.00, "Consumer Staples"),
            ("MA", 0.90, "Financials"),
            ("HD", 0.90, "Consumer Discretionary"),
            ("CVX", 0.80, "Energy"),
            ("LLY", 0.90, "Healthcare"),
            ("ABBV", 0.80, "Healthcare"),
            ("MRK", 0.70, "Healthcare"),
            ("AVGO", 0.80, "Technology"),
            ("PEP", 0.60, "Consumer Staples"),
            ("KO", 0.60, "Consumer Staples"),
            ("COST", 0.60, "Consumer Staples"),
        ]

        for ticker, weight, sector in spy_constituents:
            db.add(ETFConstituentMap(
                id=uuid.uuid4(),
                etf_ticker="SPY",
                constituent_ticker=ticker,
                weight_pct=Decimal(str(weight)),
                sector=sector,
            ))

        db.commit()
        print("Seeded 25 SPY ETF constituent mappings.")
    finally:
        db.close()


def seed_tlh_replacement_pairs():
    """Seed TLH replacement pairs for tax-loss harvesting."""
    db = SessionLocal()
    try:
        existing = db.query(TLHReplacementPair).count()
        if existing > 0:
            print(f"TLH replacement pairs already exist ({existing}), skipping.")
            return

        pairs = [
            ("SPY", "IVV", "equity", "Both track S&P 500 but different issuers (SPDR vs iShares)"),
            ("IVV", "SPY", "equity", "Both track S&P 500 but different issuers (iShares vs SPDR)"),
            ("QQQ", "QQQM", "equity", "Both track Nasdaq-100 but different share classes (Invesco)"),
            ("QQQM", "QQQ", "equity", "Both track Nasdaq-100 but different share classes (Invesco)"),
            ("VTI", "ITOT", "equity", "Both track total US stock market (Vanguard vs iShares)"),
            ("ITOT", "VTI", "equity", "Both track total US stock market (iShares vs Vanguard)"),
            ("AGG", "BND", "fixed_income", "Both track US aggregate bond index (iShares vs Vanguard)"),
            ("BND", "AGG", "fixed_income", "Both track US aggregate bond index (Vanguard vs iShares)"),
            ("VXUS", "IXUS", "equity", "Both track total international ex-US (Vanguard vs iShares)"),
            ("IXUS", "VXUS", "equity", "Both track total international ex-US (iShares vs Vanguard)"),
            ("VNQ", "SCHH", "real_estate", "Both track US REITs (Vanguard vs Schwab)"),
            ("SCHH", "VNQ", "real_estate", "Both track US REITs (Schwab vs Vanguard)"),
            ("GLD", "IAU", "commodity", "Both track gold price (SPDR vs iShares)"),
            ("IAU", "GLD", "commodity", "Both track gold price (iShares vs SPDR)"),
            ("SCHD", "VYM", "equity", "Both track high-dividend US equities (Schwab vs Vanguard)"),
            ("VYM", "SCHD", "equity", "Both track high-dividend US equities (Vanguard vs Schwab)"),
        ]

        for primary, replacement, asset_class, rationale in pairs:
            db.add(TLHReplacementPair(
                id=uuid.uuid4(),
                primary_ticker=primary,
                replacement_ticker=replacement,
                asset_class=asset_class,
                rationale=rationale,
                is_active=True,
            ))

        db.commit()
        print("Seeded 16 TLH replacement pairs.")
    finally:
        db.close()


DEFAULT_TEMPLATE_ID = uuid.UUID("e1f2a3b4-c5d6-4e7f-8a9b-0c1d2e3f4a5b")


def seed_questionnaires():
    """Seed default risk questionnaire template and 2 completed questionnaires."""
    from datetime import datetime as dt, timezone

    db = SessionLocal()
    try:
        existing = db.query(QuestionnaireTemplate).count()
        if existing > 0:
            print(f"Questionnaire templates already exist ({existing}), skipping.")
            return

        questions = [
            {
                "id": 1,
                "text": "What is your primary investment goal?",
                "options": [
                    {"value": 1, "label": "Capital preservation"},
                    {"value": 3, "label": "Income generation"},
                    {"value": 5, "label": "Balanced growth and income"},
                    {"value": 8, "label": "Aggressive growth"},
                    {"value": 10, "label": "Maximum growth"},
                ],
            },
            {
                "id": 2,
                "text": "What is your investment time horizon?",
                "options": [
                    {"value": 1, "label": "Less than 1 year"},
                    {"value": 3, "label": "1-3 years"},
                    {"value": 5, "label": "3-5 years"},
                    {"value": 8, "label": "5-10 years"},
                    {"value": 10, "label": "10+ years"},
                ],
            },
            {
                "id": 3,
                "text": "How would you react to a 20% portfolio decline?",
                "options": [
                    {"value": 1, "label": "Sell everything immediately"},
                    {"value": 3, "label": "Sell some positions"},
                    {"value": 5, "label": "Hold steady and wait"},
                    {"value": 8, "label": "Buy more at lower prices"},
                    {"value": 10, "label": "Buy aggressively"},
                ],
            },
            {
                "id": 4,
                "text": "What portion of your income can you save monthly?",
                "options": [
                    {"value": 2, "label": "Less than 5%"},
                    {"value": 4, "label": "5-10%"},
                    {"value": 6, "label": "10-20%"},
                    {"value": 8, "label": "20-30%"},
                    {"value": 10, "label": "More than 30%"},
                ],
            },
            {
                "id": 5,
                "text": "How familiar are you with investing?",
                "options": [
                    {"value": 2, "label": "Novice"},
                    {"value": 4, "label": "Basic understanding"},
                    {"value": 6, "label": "Moderate experience"},
                    {"value": 8, "label": "Advanced"},
                    {"value": 10, "label": "Expert"},
                ],
            },
            {
                "id": 6,
                "text": "What is your current age bracket?",
                "options": [
                    {"value": 2, "label": "65 or older"},
                    {"value": 4, "label": "55-64"},
                    {"value": 6, "label": "45-54"},
                    {"value": 8, "label": "35-44"},
                    {"value": 10, "label": "Under 35"},
                ],
            },
            {
                "id": 7,
                "text": "Do you have an emergency fund covering 6+ months of expenses?",
                "options": [
                    {"value": 3, "label": "No"},
                    {"value": 5, "label": "Partially funded"},
                    {"value": 8, "label": "Yes, fully funded"},
                ],
            },
            {
                "id": 8,
                "text": "How important is tax efficiency in your portfolio?",
                "options": [
                    {"value": 2, "label": "Not important"},
                    {"value": 5, "label": "Somewhat important"},
                    {"value": 8, "label": "Very important"},
                ],
            },
            {
                "id": 9,
                "text": "What level of portfolio volatility can you tolerate?",
                "options": [
                    {"value": 2, "label": "Very low — I want minimal fluctuations"},
                    {"value": 4, "label": "Low — small ups and downs are okay"},
                    {"value": 6, "label": "Moderate — I can handle some swings"},
                    {"value": 8, "label": "High — I accept significant volatility"},
                    {"value": 10, "label": "Very high — I can stomach large drops"},
                ],
            },
            {
                "id": 10,
                "text": "Do you have other significant sources of income besides your primary job?",
                "options": [
                    {"value": 3, "label": "No"},
                    {"value": 5, "label": "Some additional income"},
                    {"value": 8, "label": "Yes, substantial additional income"},
                ],
            },
        ]

        template = QuestionnaireTemplate(
            id=DEFAULT_TEMPLATE_ID,
            name="Standard Risk Assessment",
            description="10-question risk tolerance questionnaire for new client onboarding. Scores are normalized to a 1-100 scale and mapped to one of five risk profiles.",
            questions=questions,
            scoring_logic={
                "method": "sum_normalize",
                "max_possible": 94,
                "ranges": {
                    "conservative": [1, 20],
                    "moderate_conservative": [21, 40],
                    "moderate": [41, 60],
                    "moderate_aggressive": [61, 80],
                    "aggressive": [81, 100],
                },
            },
            is_default=True,
        )
        db.add(template)
        db.commit()
        print("Seeded default questionnaire template (10 questions).")

        # ── Seed 2 completed risk questionnaires ────────────────────────
        clients = db.query(Client).all()
        client_map = {f"{c.first_name} {c.last_name}": c for c in clients}

        # James Crawford — moderate_aggressive (score 72)
        crawford = client_map.get("James Crawford")
        if crawford:
            rq1 = RiskQuestionnaire(
                id=uuid.uuid4(),
                client_id=crawford.id,
                responses={
                    "1": 8,   # Aggressive growth
                    "2": 10,  # 10+ years
                    "3": 8,   # Buy more
                    "4": 6,   # 10-20%
                    "5": 6,   # Moderate experience
                    "6": 8,   # 35-44
                    "7": 8,   # Yes
                    "8": 8,   # Very important
                    "9": 8,   # High
                    "10": 5,  # Some
                },
                calculated_score=72,
                risk_profile=RiskProfile.moderate_aggressive,
                completed_at=dt(2026, 1, 15, 14, 30, tzinfo=timezone.utc),
            )
            db.add(rq1)

        # Patricia Nguyen — moderate (score 45)
        nguyen = client_map.get("Patricia Nguyen")
        if nguyen:
            rq2 = RiskQuestionnaire(
                id=uuid.uuid4(),
                client_id=nguyen.id,
                responses={
                    "1": 5,   # Balanced growth
                    "2": 5,   # 3-5 years
                    "3": 5,   # Hold steady
                    "4": 4,   # 5-10%
                    "5": 4,   # Basic
                    "6": 6,   # 45-54
                    "7": 5,   # Partially
                    "8": 5,   # Somewhat
                    "9": 4,   # Low
                    "10": 3,  # No
                },
                calculated_score=45,
                risk_profile=RiskProfile.moderate,
                completed_at=dt(2026, 2, 3, 10, 0, tzinfo=timezone.utc),
            )
            db.add(rq2)

        db.commit()
        print("Seeded 2 completed risk questionnaires.")
    finally:
        db.close()


def seed_workflows():
    """Seed 4 pre-built workflow templates."""
    db = SessionLocal()
    try:
        existing = db.query(Workflow).count()
        if existing > 0:
            print(f"Workflows already exist ({existing}), skipping.")
            return

        workflows = [
            Workflow(
                id=uuid.uuid4(),
                name="Daily TLH Scan",
                description="Run tax-loss harvesting scan on all active portfolios every weekday morning.",
                trigger_type=TriggerType.schedule,
                trigger_config={"cron": "0 9 * * 1-5"},
                steps=[{"action": "tlh_scan", "config": {}}],
                is_active=True,
                created_by=ED_USER_ID,
            ),
            Workflow(
                id=uuid.uuid4(),
                name="Weekly Drift Check",
                description="Check all portfolios for drift exceeding 5% every Monday morning.",
                trigger_type=TriggerType.schedule,
                trigger_config={"cron": "0 8 * * 1"},
                steps=[{"action": "drift_check", "config": {"threshold": 5.0}}],
                is_active=True,
                created_by=ED_USER_ID,
            ),
            Workflow(
                id=uuid.uuid4(),
                name="Quarterly Review",
                description="Generate X-Ray analysis and log activity for all active clients at the start of each quarter.",
                trigger_type=TriggerType.schedule,
                trigger_config={"cron": "0 9 1 1,4,7,10 *"},
                steps=[
                    {"action": "generate_xray", "config": {}},
                    {"action": "log_activity", "config": {"action": "quarterly_review"}},
                ],
                is_active=True,
                created_by=ED_USER_ID,
            ),
            Workflow(
                id=uuid.uuid4(),
                name="Cash Low Alert",
                description="Monitor portfolios for cash levels below minimum band and log alerts.",
                trigger_type=TriggerType.event,
                trigger_config={"event": "cash_below_min"},
                steps=[
                    {"action": "cash_check", "config": {}},
                    {"action": "log_activity", "config": {"action": "cash_alert"}},
                ],
                is_active=True,
                created_by=ED_USER_ID,
            ),
        ]

        db.add_all(workflows)
        db.commit()
        print("Seeded 4 workflow templates.")
    finally:
        db.close()


def seed_activity_logs():
    from datetime import datetime, timedelta, timezone
    db = SessionLocal()
    try:
        existing = db.query(ActivityLog).count()
        if existing > 0:
            print(f"Activity logs already exist ({existing}), skipping.")
            return

        # Get client and portfolio IDs
        clients = db.query(Client).all()
        portfolios = db.query(Portfolio).filter(Portfolio.client_id.isnot(None)).all()

        actions = [
            "Created client profile",
            "Updated client information",
            "Uploaded financial statement",
            "Generated portfolio X-Ray",
            "Ran rebalance preview",
            "Executed rebalance trades",
            "Completed risk questionnaire",
            "Generated comparison report",
            "Ran TLH scan",
            "Harvested tax losses",
            "Raised cash for distribution",
            "Updated portfolio allocations",
            "Reviewed portfolio drift",
            "Scheduled quarterly review",
            "Added new holding",
        ]

        now = datetime.now(timezone.utc)
        logs = []
        for i in range(35):
            client = clients[i % len(clients)]
            portfolio = portfolios[i % len(portfolios)] if portfolios else None
            user_id = ED_USER_ID if i % 3 != 0 else SARAH_USER_ID
            action = actions[i % len(actions)]
            created = now - timedelta(days=i, hours=i % 8, minutes=i * 7 % 60)

            log = ActivityLog(
                user_id=user_id,
                client_id=client.id,
                portfolio_id=portfolio.id if portfolio else None,
                action=action,
                details={"source": "seed", "index": i},
                created_at=created,
            )
            logs.append(log)

        db.add_all(logs)
        db.commit()
        print(f"Seeded {len(logs)} activity log entries.")
    finally:
        db.close()


def seed_trades():
    from datetime import datetime, timedelta, timezone
    db = SessionLocal()
    try:
        existing = db.query(Trade).count()
        if existing > 0:
            print(f"Trades already exist ({existing}), skipping.")
            return

        portfolios = db.query(Portfolio).filter(Portfolio.client_id.isnot(None)).all()
        if not portfolios:
            print("No portfolios found, skipping trades seed.")
            return

        now = datetime.now(timezone.utc)
        trades_data = [
            # Rebalance trades
            {"ticker": "SPY", "name": "SPDR S&P 500 ETF", "type": "buy", "qty": 15, "price": 502.50, "reason": "rebalance"},
            {"ticker": "AGG", "name": "iShares Core US Aggregate Bond", "type": "sell", "qty": 20, "price": 98.50, "reason": "rebalance"},
            {"ticker": "VTI", "name": "Vanguard Total Stock Market", "type": "buy", "qty": 25, "price": 245.00, "reason": "rebalance"},
            {"ticker": "BND", "name": "Vanguard Total Bond Market", "type": "buy", "qty": 30, "price": 72.00, "reason": "rebalance"},
            # TLH trades
            {"ticker": "ARKK", "name": "ARK Innovation ETF", "type": "sell", "qty": 50, "price": 45.00, "reason": "tlh", "gain": -1900.00},
            {"ticker": "QQQM", "name": "Invesco NASDAQ 100 ETF", "type": "buy", "qty": 12, "price": 185.00, "reason": "tlh"},
            {"ticker": "SOFI", "name": "SoFi Technologies", "type": "sell", "qty": 200, "price": 8.50, "reason": "tlh", "gain": -3400.00},
            {"ticker": "VTI", "name": "Vanguard Total Stock Market", "type": "buy", "qty": 10, "price": 245.00, "reason": "tlh"},
            # Cash raise trades
            {"ticker": "AAPL", "name": "Apple Inc", "type": "sell", "qty": 10, "price": 178.00, "reason": "cash_raise", "gain": 350.00},
            {"ticker": "MSFT", "name": "Microsoft Corp", "type": "sell", "qty": 5, "price": 415.00, "reason": "cash_raise", "gain": 500.00},
            # Cash invest trades
            {"ticker": "GOOGL", "name": "Alphabet Inc", "type": "buy", "qty": 8, "price": 142.00, "reason": "cash_invest"},
            {"ticker": "SCHD", "name": "Schwab US Dividend Equity", "type": "buy", "qty": 20, "price": 78.00, "reason": "cash_invest"},
            # Manual trades
            {"ticker": "NVDA", "name": "NVIDIA Corp", "type": "buy", "qty": 5, "price": 880.00, "reason": "manual"},
            {"ticker": "TSLA", "name": "Tesla Inc", "type": "sell", "qty": 15, "price": 175.00, "reason": "manual", "gain": -750.00},
            # Initial trades
            {"ticker": "VNQ", "name": "Vanguard Real Estate ETF", "type": "buy", "qty": 30, "price": 82.00, "reason": "initial"},
            {"ticker": "GLD", "name": "SPDR Gold Shares", "type": "buy", "qty": 10, "price": 195.00, "reason": "initial"},
            {"ticker": "VXUS", "name": "Vanguard Total International", "type": "buy", "qty": 40, "price": 56.00, "reason": "initial"},
            {"ticker": "TLT", "name": "iShares 20+ Year Treasury", "type": "sell", "qty": 20, "price": 92.00, "reason": "rebalance", "gain": -860.00},
            {"ticker": "COIN", "name": "Coinbase Global", "type": "sell", "qty": 25, "price": 160.00, "reason": "tlh", "gain": -2500.00},
            {"ticker": "IVV", "name": "iShares Core S&P 500", "type": "buy", "qty": 18, "price": 505.00, "reason": "rebalance"},
            {"ticker": "META", "name": "Meta Platforms", "type": "buy", "qty": 3, "price": 490.00, "reason": "manual"},
            {"ticker": "AMD", "name": "Advanced Micro Devices", "type": "sell", "qty": 10, "price": 155.00, "reason": "restriction"},
            {"ticker": "ITOT", "name": "iShares Core S&P Total US", "type": "buy", "qty": 15, "price": 108.00, "reason": "tlh"},
        ]

        trades = []
        for i, td in enumerate(trades_data):
            portfolio = portfolios[i % len(portfolios)]
            trade = Trade(
                portfolio_id=portfolio.id,
                trade_type=TradeTypeEnum(td["type"]),
                ticker=td["ticker"],
                security_name=td["name"],
                quantity=td["qty"],
                price=td["price"],
                total_value=round(td["qty"] * td["price"], 2),
                reason=TradeReason(td["reason"]),
                realized_gain_loss=td.get("gain"),
                status=TradeStatus.executed,
                executed_at=now - timedelta(days=i * 2, hours=i % 12),
                created_by=ED_USER_ID if i % 2 == 0 else SARAH_USER_ID,
                created_at=now - timedelta(days=i * 2, hours=i % 12),
            )
            trades.append(trade)

        db.add_all(trades)
        db.commit()
        print(f"Seeded {len(trades)} trades.")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
    seed_model_portfolios()
    seed_portfolios()
    seed_etf_constituents()
    seed_tlh_replacement_pairs()
    seed_questionnaires()
    seed_workflows()
    seed_activity_logs()
    seed_trades()
