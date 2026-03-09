```
# Database Schema — Complete

All tables use UUID PKs, TIMESTAMPTZ for dates, and follow naming conventions below.

## users
id UUID PK, email VARCHAR UNIQUE NOT NULL, full_name VARCHAR NOT NULL, firm_name VARCHAR,
role ENUM('admin','advisor','analyst','staff'), avatar_url VARCHAR, is_active BOOLEAN DEFAULT true,
created_at TIMESTAMPTZ, updated_at TIMESTAMPTZ

## clients
id UUID PK, first_name VARCHAR NOT NULL, last_name VARCHAR NOT NULL, email VARCHAR, phone VARCHAR,
company_name VARCHAR, entity_type ENUM('individual','sole_prop','partnership','s_corp','c_corp','llc','trust','estate','nonprofit'),
client_type ENUM('active','prospect','former','lead'), status ENUM('active','inactive','archived') DEFAULT 'active',
risk_tolerance_score INTEGER(1-100) nullable, risk_profile ENUM('conservative','moderate_conservative','moderate','moderate_aggressive','aggressive') nullable,
assigned_to UUID FK→users, address_line1 VARCHAR, address_line2 VARCHAR, city VARCHAR, state VARCHAR(2), zip VARCHAR(10),
annual_revenue DECIMAL(15,2), total_aum DECIMAL(15,2), ein VARCHAR(20), tax_year_end VARCHAR(5),
federal_tax_rate DECIMAL(5,2) DEFAULT 37.00, state_tax_rate DECIMAL(5,2) DEFAULT 5.75,
ltcg_rate DECIMAL(5,2) DEFAULT 20.00, stcg_rate DECIMAL(5,2) DEFAULT 37.00,
notes TEXT, tags TEXT[], created_at TIMESTAMPTZ, updated_at TIMESTAMPTZ

## portfolios
id UUID PK, client_id UUID FK→clients CASCADE, name VARCHAR NOT NULL, portfolio_type ENUM('current','proposed','model') DEFAULT 'current',
source ENUM('manual','pdf_upload','integration') DEFAULT 'manual', total_value DECIMAL(15,2), cash_balance DECIMAL(15,2) DEFAULT 0,
target_cash_pct DECIMAL(5,2) DEFAULT 2.00, cash_min_pct DECIMAL(5,2) DEFAULT 1.00, cash_max_pct DECIMAL(5,2) DEFAULT 5.00,
as_of_date DATE, status ENUM('draft','active','archived') DEFAULT 'draft', risk_profile ENUM(...) nullable,
factor_tilts JSONB (e.g. {"value":0.1,"quality":0.05}), restrictions JSONB (excluded tickers/sectors),
esg_preferences JSONB, benchmark VARCHAR DEFAULT 'SPY', metadata JSONB, created_by UUID FK→users,
created_at TIMESTAMPTZ, updated_at TIMESTAMPTZ

## holdings
id UUID PK, portfolio_id UUID FK→portfolios CASCADE, ticker VARCHAR nullable, security_name VARCHAR NOT NULL,
asset_class ENUM('equity','fixed_income','cash','alternative','real_estate','commodity','crypto','other'),
sub_class VARCHAR, quantity DECIMAL(15,6), price DECIMAL(15,4), market_value DECIMAL(15,2) NOT NULL,
cost_basis DECIMAL(15,2) nullable, unrealized_gain_loss DECIMAL(15,2) nullable,
weight_pct DECIMAL(7,4), target_weight_pct DECIMAL(7,4) nullable, drift_pct DECIMAL(7,4) nullable,
annual_income DECIMAL(15,2) nullable, expense_ratio DECIMAL(7,4) nullable, sector VARCHAR nullable,
is_locked BOOLEAN DEFAULT false, lock_reason VARCHAR nullable,
purchase_date DATE nullable, holding_period ENUM('short_term','long_term') nullable,
created_at TIMESTAMPTZ

## target_allocations
id UUID PK, portfolio_id UUID FK→portfolios CASCADE,
asset_class ENUM(...), sub_class VARCHAR nullable, target_pct DECIMAL(7,4) NOT NULL,
min_pct DECIMAL(7,4) nullable, max_pct DECIMAL(7,4) nullable

## trades
id UUID PK, portfolio_id UUID FK→portfolios CASCADE, holding_id UUID FK→holdings nullable,
trade_type ENUM('buy','sell'), ticker VARCHAR NOT NULL, security_name VARCHAR,
quantity DECIMAL(15,6), price DECIMAL(15,4), total_value DECIMAL(15,2),
reason ENUM('rebalance','tlh','cash_raise','cash_invest','manual','initial','restriction') NOT NULL,
realized_gain_loss DECIMAL(15,2) nullable, tax_impact DECIMAL(15,2) nullable,
replacement_for UUID FK→trades nullable (links TLH sell to replacement buy),
status ENUM('proposed','approved','executed','cancelled') DEFAULT 'proposed',
executed_at TIMESTAMPTZ nullable, created_by UUID FK→users, created_at TIMESTAMPTZ

## tlh_wash_sale_windows
id UUID PK, portfolio_id UUID FK→portfolios CASCADE, ticker VARCHAR NOT NULL,
sold_date DATE NOT NULL, window_end DATE NOT NULL (sold_date + 30 days),
replacement_ticker VARCHAR, trade_id UUID FK→trades

## rebalance_events
id UUID PK, portfolio_id UUID FK→portfolios CASCADE,
trigger_type ENUM('manual','scheduled','drift_threshold','cash_event'),
pre_drift_summary JSONB, trades_proposed INTEGER, trades_executed INTEGER,
total_turnover DECIMAL(15,2), status ENUM('proposed','approved','executed','cancelled'),
approved_by UUID FK→users nullable, executed_at TIMESTAMPTZ nullable, created_at TIMESTAMPTZ

## tlh_events
id UUID PK, portfolio_id UUID FK→portfolios CASCADE,
losses_harvested DECIMAL(15,2), estimated_tax_savings DECIMAL(15,2),
positions_harvested INTEGER, replacement_positions INTEGER,
rebalance_event_id UUID FK→rebalance_events nullable, created_at TIMESTAMPTZ

## cash_flow_events
id UUID PK, portfolio_id UUID FK→portfolios CASCADE,
flow_type ENUM('distribution','contribution','fee','dividend','interest'),
amount DECIMAL(15,2) NOT NULL, frequency ENUM('one_time','monthly','quarterly','annual') DEFAULT 'one_time',
next_date DATE nullable, is_recurring BOOLEAN DEFAULT false,
status ENUM('scheduled','executed','cancelled') DEFAULT 'scheduled',
executed_at TIMESTAMPTZ nullable, created_at TIMESTAMPTZ

## portfolio_xray
id UUID PK, portfolio_id UUID FK→portfolios CASCADE,
asset_class_breakdown JSONB, sector_breakdown JSONB, geographic_breakdown JSONB,
factor_exposure JSONB, fee_analysis JSONB, tax_efficiency JSONB,
concentration_risk JSONB, income_analysis JSONB,
overall_score INTEGER(0-100), talking_points JSONB, analyzed_at TIMESTAMPTZ

## comparisons
id UUID PK, client_id UUID FK→clients, current_portfolio_id UUID FK→portfolios,
proposed_portfolio_id UUID FK→portfolios, name VARCHAR, summary TEXT,
current_xray_id UUID FK→portfolio_xray, proposed_xray_id UUID FK→portfolio_xray,
improvement_details JSONB, tax_transition JSONB,
status ENUM('draft','reviewed','presented','accepted','rejected') DEFAULT 'draft',
created_by UUID FK→users, created_at TIMESTAMPTZ, updated_at TIMESTAMPTZ

## proposals
id UUID PK, client_id UUID FK→clients, comparison_id UUID FK→comparisons nullable,
title VARCHAR NOT NULL, template_name VARCHAR, content JSONB, pdf_path VARCHAR,
status ENUM('draft','generated','sent','viewed') DEFAULT 'draft',
created_by UUID FK→users, sent_at TIMESTAMPTZ nullable, created_at TIMESTAMPTZ

## risk_questionnaires
id UUID PK, client_id UUID FK→clients, responses JSONB, calculated_score INTEGER(1-100),
risk_profile ENUM(...), completed_at TIMESTAMPTZ, created_at TIMESTAMPTZ

## questionnaire_templates
id UUID PK, name VARCHAR NOT NULL, description TEXT, questions JSONB, scoring_logic JSONB,
is_default BOOLEAN DEFAULT false, created_by UUID FK→users, created_at TIMESTAMPTZ

## model_portfolios
id UUID PK, name VARCHAR NOT NULL, description TEXT, risk_profile ENUM(...),
target_allocations JSONB, holdings JSONB, factor_tilts JSONB,
benchmark VARCHAR DEFAULT 'SPY', is_active BOOLEAN DEFAULT true,
created_by UUID FK→users, created_at TIMESTAMPTZ, updated_at TIMESTAMPTZ

## etf_constituent_map
id UUID PK, etf_ticker VARCHAR NOT NULL, constituent_ticker VARCHAR NOT NULL,
weight_pct DECIMAL(7,4), sector VARCHAR nullable, updated_at TIMESTAMPTZ
(Seed with top-25 holdings for: SPY, QQQ, VTI, VXUS, AGG, BND, VNQ, GLD)

## tlh_replacement_pairs
id UUID PK, primary_ticker VARCHAR NOT NULL, replacement_ticker VARCHAR NOT NULL,
asset_class VARCHAR, rationale VARCHAR, is_active BOOLEAN DEFAULT true

## uploaded_statements
id UUID PK, client_id UUID FK→clients, portfolio_id UUID FK→portfolios nullable,
filename VARCHAR NOT NULL, file_path VARCHAR NOT NULL, file_size INTEGER,
extraction_status ENUM('pending','processing','completed','failed') DEFAULT 'pending',
extraction_result JSONB, extraction_confidence DECIMAL(5,2),
uploaded_by UUID FK→users, created_at TIMESTAMPTZ, processed_at TIMESTAMPTZ

## documents
id UUID PK, client_id UUID FK→clients, doc_type ENUM('statement','proposal','report','tax_return','other'),
filename VARCHAR NOT NULL, file_path VARCHAR NOT NULL, file_type VARCHAR, file_size INTEGER,
uploaded_by UUID FK→users, created_at TIMESTAMPTZ

## activity_log
id UUID PK, user_id UUID FK→users, client_id UUID FK→clients nullable,
portfolio_id UUID FK→portfolios nullable,
action VARCHAR NOT NULL, details JSONB, created_at TIMESTAMPTZ

## workflows
id UUID PK, name VARCHAR NOT NULL, description TEXT,
trigger_type ENUM('manual','schedule','event'), trigger_config JSONB,
steps JSONB, is_active BOOLEAN DEFAULT true,
created_by UUID FK→users, created_at TIMESTAMPTZ, updated_at TIMESTAMPTZ

## workflow_runs
id UUID PK, workflow_id UUID FK→workflows, status ENUM('running','completed','failed','cancelled'),
started_at TIMESTAMPTZ, completed_at TIMESTAMPTZ, results JSONB

## SEED DATA REQUIREMENTS
- 15 clients: 3 individual, 2 S-corp, 2 LLC, 1 C-corp, 2 partnership, 1 trust, 2 sole_prop, 1 estate, 1 nonprofit
- Georgia addresses (Atlanta, Savannah, Augusta, Marietta, Roswell, Alpharetta, Decatur, Athens)
- 2 users: Ed (admin), Sarah (analyst)
- 5 model portfolios (Conservative, Moderate, Balanced, Growth, Aggressive)
- 5 client portfolios with 10-30 holdings each (real tickers: AAPL, MSFT, GOOGL, AMZN, VTI, SPY, QQQ, BND, AGG, VXUS, TLT, GLD, VNQ, SCHD, etc.)
- Mix of portfolios: some well-balanced, some drifted, some with harvesting opportunities (embed unrealized losses in at least 2 portfolios)
- ETF constituent maps for SPY, QQQ, VTI (top 25 each)
- TLH replacement pairs: SPY↔IVV, QQQ↔QQQM, VTI↔ITOT, AGG↔BND, VXUS↔IXUS, VNQ↔SCHH, GLD↔IAU, SCHD↔VYM
- 2 completed risk questionnaires
- 1 comparison (current vs model)
- 30+ activity log entries spanning last 30 days
- 20+ trades across portfolios (mix of rebalance, tlh, cash_raise)