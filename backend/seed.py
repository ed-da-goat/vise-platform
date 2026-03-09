"""
Seed script for VISE Platform.
Creates 2 users and 15 Georgia-based clients with realistic data.
Idempotent — checks for existing data before inserting.
"""

import uuid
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


if __name__ == "__main__":
    seed()
