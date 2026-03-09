import uuid
from datetime import datetime, date, timezone
from decimal import Decimal
from typing import Optional, List

from sqlalchemy import (
    String, Integer, Boolean, Text, Date, Enum, ForeignKey,
    DECIMAL, TIMESTAMP, func, ARRAY
)
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.database import Base


def utcnow():
    return datetime.now(timezone.utc)


import enum


class UserRole(str, enum.Enum):
    admin = "admin"
    advisor = "advisor"
    analyst = "analyst"
    staff = "staff"


class EntityType(str, enum.Enum):
    individual = "individual"
    sole_prop = "sole_prop"
    partnership = "partnership"
    s_corp = "s_corp"
    c_corp = "c_corp"
    llc = "llc"
    trust = "trust"
    estate = "estate"
    nonprofit = "nonprofit"


class ClientType(str, enum.Enum):
    active = "active"
    prospect = "prospect"
    former = "former"
    lead = "lead"


class ClientStatus(str, enum.Enum):
    active = "active"
    inactive = "inactive"
    archived = "archived"


class RiskProfile(str, enum.Enum):
    conservative = "conservative"
    moderate_conservative = "moderate_conservative"
    moderate = "moderate"
    moderate_aggressive = "moderate_aggressive"
    aggressive = "aggressive"


class PortfolioType(str, enum.Enum):
    current = "current"
    proposed = "proposed"
    model = "model"


class PortfolioSource(str, enum.Enum):
    manual = "manual"
    pdf_upload = "pdf_upload"
    integration = "integration"


class PortfolioStatus(str, enum.Enum):
    draft = "draft"
    active = "active"
    archived = "archived"


class AssetClass(str, enum.Enum):
    equity = "equity"
    fixed_income = "fixed_income"
    cash = "cash"
    alternative = "alternative"
    real_estate = "real_estate"
    commodity = "commodity"
    crypto = "crypto"
    other = "other"


class HoldingPeriod(str, enum.Enum):
    short_term = "short_term"
    long_term = "long_term"


class TradeTypeEnum(str, enum.Enum):
    buy = "buy"
    sell = "sell"


class TradeReason(str, enum.Enum):
    rebalance = "rebalance"
    tlh = "tlh"
    cash_raise = "cash_raise"
    cash_invest = "cash_invest"
    manual = "manual"
    initial = "initial"
    restriction = "restriction"


class TradeStatus(str, enum.Enum):
    proposed = "proposed"
    approved = "approved"
    executed = "executed"
    cancelled = "cancelled"


class RebalanceTrigger(str, enum.Enum):
    manual = "manual"
    scheduled = "scheduled"
    drift_threshold = "drift_threshold"
    cash_event = "cash_event"


class FlowType(str, enum.Enum):
    distribution = "distribution"
    contribution = "contribution"
    fee = "fee"
    dividend = "dividend"
    interest = "interest"


class Frequency(str, enum.Enum):
    one_time = "one_time"
    monthly = "monthly"
    quarterly = "quarterly"
    annual = "annual"


class CashFlowStatus(str, enum.Enum):
    scheduled = "scheduled"
    executed = "executed"
    cancelled = "cancelled"


class ComparisonStatus(str, enum.Enum):
    draft = "draft"
    reviewed = "reviewed"
    presented = "presented"
    accepted = "accepted"
    rejected = "rejected"


class ProposalStatus(str, enum.Enum):
    draft = "draft"
    generated = "generated"
    sent = "sent"
    viewed = "viewed"


class ExtractionStatus(str, enum.Enum):
    pending = "pending"
    processing = "processing"
    completed = "completed"
    failed = "failed"


class DocType(str, enum.Enum):
    statement = "statement"
    proposal = "proposal"
    report = "report"
    tax_return = "tax_return"
    other = "other"


class TriggerType(str, enum.Enum):
    manual = "manual"
    schedule = "schedule"
    event = "event"


class WorkflowRunStatus(str, enum.Enum):
    running = "running"
    completed = "completed"
    failed = "failed"
    cancelled = "cancelled"


# ─── Models ──────────────────────────────────────────────────────────────


class User(Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    firm_name: Mapped[Optional[str]] = mapped_column(String(255))
    role: Mapped[UserRole] = mapped_column(Enum(UserRole, name="user_role"), nullable=False)
    avatar_url: Mapped[Optional[str]] = mapped_column(String(512))
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(TIMESTAMP(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(TIMESTAMP(timezone=True), server_default=func.now(), onupdate=utcnow)

    clients: Mapped[List["Client"]] = relationship(back_populates="assigned_user", foreign_keys="Client.assigned_to")


class Client(Base):
    __tablename__ = "clients"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    first_name: Mapped[str] = mapped_column(String(255), nullable=False)
    last_name: Mapped[str] = mapped_column(String(255), nullable=False)
    email: Mapped[Optional[str]] = mapped_column(String(255))
    phone: Mapped[Optional[str]] = mapped_column(String(50))
    company_name: Mapped[Optional[str]] = mapped_column(String(255))
    entity_type: Mapped[EntityType] = mapped_column(Enum(EntityType, name="entity_type"), nullable=False)
    client_type: Mapped[ClientType] = mapped_column(Enum(ClientType, name="client_type"), nullable=False, default=ClientType.active)
    status: Mapped[ClientStatus] = mapped_column(Enum(ClientStatus, name="client_status"), nullable=False, default=ClientStatus.active)
    risk_tolerance_score: Mapped[Optional[int]] = mapped_column(Integer)
    risk_profile: Mapped[Optional[RiskProfile]] = mapped_column(Enum(RiskProfile, name="risk_profile"))
    assigned_to: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"))
    address_line1: Mapped[Optional[str]] = mapped_column(String(255))
    address_line2: Mapped[Optional[str]] = mapped_column(String(255))
    city: Mapped[Optional[str]] = mapped_column(String(100))
    state: Mapped[Optional[str]] = mapped_column(String(2))
    zip: Mapped[Optional[str]] = mapped_column(String(10))
    annual_revenue: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(15, 2))
    total_aum: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(15, 2))
    ein: Mapped[Optional[str]] = mapped_column(String(20))
    tax_year_end: Mapped[Optional[str]] = mapped_column(String(5))
    federal_tax_rate: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(5, 2), default=37.00)
    state_tax_rate: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(5, 2), default=5.75)
    ltcg_rate: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(5, 2), default=20.00)
    stcg_rate: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(5, 2), default=37.00)
    notes: Mapped[Optional[str]] = mapped_column(Text)
    tags: Mapped[Optional[list]] = mapped_column(ARRAY(String))
    created_at: Mapped[datetime] = mapped_column(TIMESTAMP(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(TIMESTAMP(timezone=True), server_default=func.now(), onupdate=utcnow)

    assigned_user: Mapped[Optional["User"]] = relationship(back_populates="clients", foreign_keys=[assigned_to])
    portfolios: Mapped[List["Portfolio"]] = relationship(back_populates="client", cascade="all, delete-orphan")
    documents: Mapped[List["Document"]] = relationship(back_populates="client")
    activity_logs: Mapped[List["ActivityLog"]] = relationship(back_populates="client")
    risk_questionnaires: Mapped[List["RiskQuestionnaire"]] = relationship(back_populates="client")
    comparisons: Mapped[List["Comparison"]] = relationship(back_populates="client")
    proposals: Mapped[List["Proposal"]] = relationship(back_populates="client")


class Portfolio(Base):
    __tablename__ = "portfolios"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    client_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("clients.id", ondelete="CASCADE"))
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    portfolio_type: Mapped[PortfolioType] = mapped_column(Enum(PortfolioType, name="portfolio_type"), default=PortfolioType.current)
    source: Mapped[PortfolioSource] = mapped_column(Enum(PortfolioSource, name="portfolio_source"), default=PortfolioSource.manual)
    total_value: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(15, 2))
    cash_balance: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(15, 2), default=0)
    target_cash_pct: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(5, 2), default=2.00)
    cash_min_pct: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(5, 2), default=1.00)
    cash_max_pct: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(5, 2), default=5.00)
    as_of_date: Mapped[Optional[date]] = mapped_column(Date)
    status: Mapped[PortfolioStatus] = mapped_column(Enum(PortfolioStatus, name="portfolio_status"), default=PortfolioStatus.draft)
    risk_profile: Mapped[Optional[RiskProfile]] = mapped_column(Enum(RiskProfile, name="risk_profile", create_type=False))
    factor_tilts: Mapped[Optional[dict]] = mapped_column(JSONB)
    restrictions: Mapped[Optional[dict]] = mapped_column(JSONB)
    esg_preferences: Mapped[Optional[dict]] = mapped_column(JSONB)
    benchmark: Mapped[Optional[str]] = mapped_column(String(20), default="SPY")
    metadata_: Mapped[Optional[dict]] = mapped_column("metadata", JSONB)
    created_by: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"))
    created_at: Mapped[datetime] = mapped_column(TIMESTAMP(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(TIMESTAMP(timezone=True), server_default=func.now(), onupdate=utcnow)

    client: Mapped[Optional["Client"]] = relationship(back_populates="portfolios")
    holdings: Mapped[List["Holding"]] = relationship(back_populates="portfolio", cascade="all, delete-orphan")
    target_allocations: Mapped[List["TargetAllocation"]] = relationship(back_populates="portfolio", cascade="all, delete-orphan")
    trades: Mapped[List["Trade"]] = relationship(back_populates="portfolio")
    rebalance_events: Mapped[List["RebalanceEvent"]] = relationship(back_populates="portfolio")
    tlh_events: Mapped[List["TLHEvent"]] = relationship(back_populates="portfolio")
    cash_flow_events: Mapped[List["CashFlowEvent"]] = relationship(back_populates="portfolio")
    xrays: Mapped[List["PortfolioXRay"]] = relationship(back_populates="portfolio")
    wash_sale_windows: Mapped[List["TLHWashSaleWindow"]] = relationship(back_populates="portfolio")


class Holding(Base):
    __tablename__ = "holdings"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    portfolio_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("portfolios.id", ondelete="CASCADE"))
    ticker: Mapped[Optional[str]] = mapped_column(String(20))
    security_name: Mapped[str] = mapped_column(String(255), nullable=False)
    asset_class: Mapped[AssetClass] = mapped_column(Enum(AssetClass, name="asset_class"), nullable=False)
    sub_class: Mapped[Optional[str]] = mapped_column(String(100))
    quantity: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(15, 6))
    price: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(15, 4))
    market_value: Mapped[Decimal] = mapped_column(DECIMAL(15, 2), nullable=False)
    cost_basis: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(15, 2))
    unrealized_gain_loss: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(15, 2))
    weight_pct: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(7, 4))
    target_weight_pct: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(7, 4))
    drift_pct: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(7, 4))
    annual_income: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(15, 2))
    expense_ratio: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(7, 4))
    sector: Mapped[Optional[str]] = mapped_column(String(100))
    is_locked: Mapped[bool] = mapped_column(Boolean, default=False)
    lock_reason: Mapped[Optional[str]] = mapped_column(String(255))
    purchase_date: Mapped[Optional[date]] = mapped_column(Date)
    holding_period: Mapped[Optional[HoldingPeriod]] = mapped_column(Enum(HoldingPeriod, name="holding_period"))
    created_at: Mapped[datetime] = mapped_column(TIMESTAMP(timezone=True), server_default=func.now())

    portfolio: Mapped["Portfolio"] = relationship(back_populates="holdings")


class TargetAllocation(Base):
    __tablename__ = "target_allocations"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    portfolio_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("portfolios.id", ondelete="CASCADE"))
    asset_class: Mapped[AssetClass] = mapped_column(Enum(AssetClass, name="asset_class", create_type=False), nullable=False)
    sub_class: Mapped[Optional[str]] = mapped_column(String(100))
    target_pct: Mapped[Decimal] = mapped_column(DECIMAL(7, 4), nullable=False)
    min_pct: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(7, 4))
    max_pct: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(7, 4))

    portfolio: Mapped["Portfolio"] = relationship(back_populates="target_allocations")


class Trade(Base):
    __tablename__ = "trades"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    portfolio_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("portfolios.id", ondelete="CASCADE"))
    holding_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("holdings.id"))
    trade_type: Mapped[TradeTypeEnum] = mapped_column(Enum(TradeTypeEnum, name="trade_type"), nullable=False)
    ticker: Mapped[str] = mapped_column(String(20), nullable=False)
    security_name: Mapped[Optional[str]] = mapped_column(String(255))
    quantity: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(15, 6))
    price: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(15, 4))
    total_value: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(15, 2))
    reason: Mapped[TradeReason] = mapped_column(Enum(TradeReason, name="trade_reason"), nullable=False)
    realized_gain_loss: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(15, 2))
    tax_impact: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(15, 2))
    replacement_for: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("trades.id"))
    status: Mapped[TradeStatus] = mapped_column(Enum(TradeStatus, name="trade_status"), default=TradeStatus.proposed)
    executed_at: Mapped[Optional[datetime]] = mapped_column(TIMESTAMP(timezone=True))
    created_by: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"))
    created_at: Mapped[datetime] = mapped_column(TIMESTAMP(timezone=True), server_default=func.now())

    portfolio: Mapped["Portfolio"] = relationship(back_populates="trades")


class TLHWashSaleWindow(Base):
    __tablename__ = "tlh_wash_sale_windows"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    portfolio_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("portfolios.id", ondelete="CASCADE"))
    ticker: Mapped[str] = mapped_column(String(20), nullable=False)
    sold_date: Mapped[date] = mapped_column(Date, nullable=False)
    window_end: Mapped[date] = mapped_column(Date, nullable=False)
    replacement_ticker: Mapped[Optional[str]] = mapped_column(String(20))
    trade_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("trades.id"))

    portfolio: Mapped["Portfolio"] = relationship(back_populates="wash_sale_windows")


class RebalanceEvent(Base):
    __tablename__ = "rebalance_events"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    portfolio_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("portfolios.id", ondelete="CASCADE"))
    trigger_type: Mapped[RebalanceTrigger] = mapped_column(Enum(RebalanceTrigger, name="rebalance_trigger"), nullable=False)
    pre_drift_summary: Mapped[Optional[dict]] = mapped_column(JSONB)
    trades_proposed: Mapped[Optional[int]] = mapped_column(Integer)
    trades_executed: Mapped[Optional[int]] = mapped_column(Integer)
    total_turnover: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(15, 2))
    status: Mapped[TradeStatus] = mapped_column(Enum(TradeStatus, name="trade_status", create_type=False), nullable=False)
    approved_by: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"))
    executed_at: Mapped[Optional[datetime]] = mapped_column(TIMESTAMP(timezone=True))
    created_at: Mapped[datetime] = mapped_column(TIMESTAMP(timezone=True), server_default=func.now())

    portfolio: Mapped["Portfolio"] = relationship(back_populates="rebalance_events")


class TLHEvent(Base):
    __tablename__ = "tlh_events"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    portfolio_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("portfolios.id", ondelete="CASCADE"))
    losses_harvested: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(15, 2))
    estimated_tax_savings: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(15, 2))
    positions_harvested: Mapped[Optional[int]] = mapped_column(Integer)
    replacement_positions: Mapped[Optional[int]] = mapped_column(Integer)
    rebalance_event_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("rebalance_events.id"))
    created_at: Mapped[datetime] = mapped_column(TIMESTAMP(timezone=True), server_default=func.now())

    portfolio: Mapped["Portfolio"] = relationship(back_populates="tlh_events")


class CashFlowEvent(Base):
    __tablename__ = "cash_flow_events"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    portfolio_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("portfolios.id", ondelete="CASCADE"))
    flow_type: Mapped[FlowType] = mapped_column(Enum(FlowType, name="flow_type"), nullable=False)
    amount: Mapped[Decimal] = mapped_column(DECIMAL(15, 2), nullable=False)
    frequency: Mapped[Frequency] = mapped_column(Enum(Frequency, name="frequency"), default=Frequency.one_time)
    next_date: Mapped[Optional[date]] = mapped_column(Date)
    is_recurring: Mapped[bool] = mapped_column(Boolean, default=False)
    status: Mapped[CashFlowStatus] = mapped_column(Enum(CashFlowStatus, name="cash_flow_status"), default=CashFlowStatus.scheduled)
    executed_at: Mapped[Optional[datetime]] = mapped_column(TIMESTAMP(timezone=True))
    created_at: Mapped[datetime] = mapped_column(TIMESTAMP(timezone=True), server_default=func.now())

    portfolio: Mapped["Portfolio"] = relationship(back_populates="cash_flow_events")


class PortfolioXRay(Base):
    __tablename__ = "portfolio_xray"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    portfolio_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("portfolios.id", ondelete="CASCADE"))
    asset_class_breakdown: Mapped[Optional[dict]] = mapped_column(JSONB)
    sector_breakdown: Mapped[Optional[dict]] = mapped_column(JSONB)
    geographic_breakdown: Mapped[Optional[dict]] = mapped_column(JSONB)
    factor_exposure: Mapped[Optional[dict]] = mapped_column(JSONB)
    fee_analysis: Mapped[Optional[dict]] = mapped_column(JSONB)
    tax_efficiency: Mapped[Optional[dict]] = mapped_column(JSONB)
    concentration_risk: Mapped[Optional[dict]] = mapped_column(JSONB)
    income_analysis: Mapped[Optional[dict]] = mapped_column(JSONB)
    overall_score: Mapped[Optional[int]] = mapped_column(Integer)
    talking_points: Mapped[Optional[list]] = mapped_column(JSONB)
    analyzed_at: Mapped[Optional[datetime]] = mapped_column(TIMESTAMP(timezone=True))

    portfolio: Mapped["Portfolio"] = relationship(back_populates="xrays")


class Comparison(Base):
    __tablename__ = "comparisons"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    client_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("clients.id"))
    current_portfolio_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("portfolios.id"))
    proposed_portfolio_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("portfolios.id"))
    name: Mapped[Optional[str]] = mapped_column(String(255))
    summary: Mapped[Optional[str]] = mapped_column(Text)
    current_xray_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("portfolio_xray.id"))
    proposed_xray_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("portfolio_xray.id"))
    improvement_details: Mapped[Optional[dict]] = mapped_column(JSONB)
    tax_transition: Mapped[Optional[dict]] = mapped_column(JSONB)
    status: Mapped[ComparisonStatus] = mapped_column(Enum(ComparisonStatus, name="comparison_status"), default=ComparisonStatus.draft)
    created_by: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"))
    created_at: Mapped[datetime] = mapped_column(TIMESTAMP(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(TIMESTAMP(timezone=True), server_default=func.now(), onupdate=utcnow)

    client: Mapped["Client"] = relationship(back_populates="comparisons")
    current_portfolio: Mapped["Portfolio"] = relationship(foreign_keys=[current_portfolio_id])
    proposed_portfolio: Mapped["Portfolio"] = relationship(foreign_keys=[proposed_portfolio_id])


class Proposal(Base):
    __tablename__ = "proposals"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    client_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("clients.id"))
    comparison_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("comparisons.id"))
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    template_name: Mapped[Optional[str]] = mapped_column(String(100))
    content: Mapped[Optional[dict]] = mapped_column(JSONB)
    pdf_path: Mapped[Optional[str]] = mapped_column(String(512))
    status: Mapped[ProposalStatus] = mapped_column(Enum(ProposalStatus, name="proposal_status"), default=ProposalStatus.draft)
    created_by: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"))
    sent_at: Mapped[Optional[datetime]] = mapped_column(TIMESTAMP(timezone=True))
    created_at: Mapped[datetime] = mapped_column(TIMESTAMP(timezone=True), server_default=func.now())

    client: Mapped["Client"] = relationship(back_populates="proposals")


class RiskQuestionnaire(Base):
    __tablename__ = "risk_questionnaires"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    client_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("clients.id"))
    responses: Mapped[Optional[dict]] = mapped_column(JSONB)
    calculated_score: Mapped[Optional[int]] = mapped_column(Integer)
    risk_profile: Mapped[Optional[RiskProfile]] = mapped_column(Enum(RiskProfile, name="risk_profile", create_type=False))
    completed_at: Mapped[Optional[datetime]] = mapped_column(TIMESTAMP(timezone=True))
    created_at: Mapped[datetime] = mapped_column(TIMESTAMP(timezone=True), server_default=func.now())

    client: Mapped["Client"] = relationship(back_populates="risk_questionnaires")


class QuestionnaireTemplate(Base):
    __tablename__ = "questionnaire_templates"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text)
    questions: Mapped[Optional[dict]] = mapped_column(JSONB)
    scoring_logic: Mapped[Optional[dict]] = mapped_column(JSONB)
    is_default: Mapped[bool] = mapped_column(Boolean, default=False)
    created_by: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"))
    created_at: Mapped[datetime] = mapped_column(TIMESTAMP(timezone=True), server_default=func.now())


class ModelPortfolio(Base):
    __tablename__ = "model_portfolios"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text)
    risk_profile: Mapped[Optional[RiskProfile]] = mapped_column(Enum(RiskProfile, name="risk_profile", create_type=False))
    target_allocations: Mapped[Optional[dict]] = mapped_column(JSONB)
    holdings: Mapped[Optional[list]] = mapped_column(JSONB)
    factor_tilts: Mapped[Optional[dict]] = mapped_column(JSONB)
    benchmark: Mapped[Optional[str]] = mapped_column(String(20), default="SPY")
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_by: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"))
    created_at: Mapped[datetime] = mapped_column(TIMESTAMP(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(TIMESTAMP(timezone=True), server_default=func.now(), onupdate=utcnow)


class ETFConstituentMap(Base):
    __tablename__ = "etf_constituent_map"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    etf_ticker: Mapped[str] = mapped_column(String(20), nullable=False)
    constituent_ticker: Mapped[str] = mapped_column(String(20), nullable=False)
    weight_pct: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(7, 4))
    sector: Mapped[Optional[str]] = mapped_column(String(100))
    updated_at: Mapped[Optional[datetime]] = mapped_column(TIMESTAMP(timezone=True), server_default=func.now())


class TLHReplacementPair(Base):
    __tablename__ = "tlh_replacement_pairs"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    primary_ticker: Mapped[str] = mapped_column(String(20), nullable=False)
    replacement_ticker: Mapped[str] = mapped_column(String(20), nullable=False)
    asset_class: Mapped[Optional[str]] = mapped_column(String(50))
    rationale: Mapped[Optional[str]] = mapped_column(String(255))
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)


class UploadedStatement(Base):
    __tablename__ = "uploaded_statements"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    client_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("clients.id"))
    portfolio_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("portfolios.id"))
    filename: Mapped[str] = mapped_column(String(255), nullable=False)
    file_path: Mapped[str] = mapped_column(String(512), nullable=False)
    file_size: Mapped[Optional[int]] = mapped_column(Integer)
    extraction_status: Mapped[ExtractionStatus] = mapped_column(Enum(ExtractionStatus, name="extraction_status"), default=ExtractionStatus.pending)
    extraction_result: Mapped[Optional[dict]] = mapped_column(JSONB)
    extraction_confidence: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(5, 2))
    uploaded_by: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"))
    created_at: Mapped[datetime] = mapped_column(TIMESTAMP(timezone=True), server_default=func.now())
    processed_at: Mapped[Optional[datetime]] = mapped_column(TIMESTAMP(timezone=True))


class Document(Base):
    __tablename__ = "documents"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    client_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("clients.id"))
    doc_type: Mapped[DocType] = mapped_column(Enum(DocType, name="doc_type"), nullable=False)
    filename: Mapped[str] = mapped_column(String(255), nullable=False)
    file_path: Mapped[str] = mapped_column(String(512), nullable=False)
    file_type: Mapped[Optional[str]] = mapped_column(String(50))
    file_size: Mapped[Optional[int]] = mapped_column(Integer)
    uploaded_by: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"))
    created_at: Mapped[datetime] = mapped_column(TIMESTAMP(timezone=True), server_default=func.now())

    client: Mapped["Client"] = relationship(back_populates="documents")


class ActivityLog(Base):
    __tablename__ = "activity_log"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"))
    client_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("clients.id"))
    portfolio_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("portfolios.id"))
    action: Mapped[str] = mapped_column(String(255), nullable=False)
    details: Mapped[Optional[dict]] = mapped_column(JSONB)
    created_at: Mapped[datetime] = mapped_column(TIMESTAMP(timezone=True), server_default=func.now())

    user: Mapped["User"] = relationship()
    client: Mapped[Optional["Client"]] = relationship(back_populates="activity_logs")


class Workflow(Base):
    __tablename__ = "workflows"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text)
    trigger_type: Mapped[TriggerType] = mapped_column(Enum(TriggerType, name="trigger_type"), nullable=False)
    trigger_config: Mapped[Optional[dict]] = mapped_column(JSONB)
    steps: Mapped[Optional[list]] = mapped_column(JSONB)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_by: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"))
    created_at: Mapped[datetime] = mapped_column(TIMESTAMP(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(TIMESTAMP(timezone=True), server_default=func.now(), onupdate=utcnow)

    runs: Mapped[List["WorkflowRun"]] = relationship(back_populates="workflow")


class WorkflowRun(Base):
    __tablename__ = "workflow_runs"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    workflow_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("workflows.id"))
    status: Mapped[WorkflowRunStatus] = mapped_column(Enum(WorkflowRunStatus, name="workflow_run_status"), nullable=False)
    started_at: Mapped[Optional[datetime]] = mapped_column(TIMESTAMP(timezone=True), server_default=func.now())
    completed_at: Mapped[Optional[datetime]] = mapped_column(TIMESTAMP(timezone=True))
    results: Mapped[Optional[dict]] = mapped_column(JSONB)

    workflow: Mapped["Workflow"] = relationship(back_populates="runs")
