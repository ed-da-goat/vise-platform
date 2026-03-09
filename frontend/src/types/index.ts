export interface User {
  id: string
  email: string
  full_name: string
  firm_name?: string
  role: 'admin' | 'advisor' | 'analyst' | 'staff'
  avatar_url?: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export type EntityType = 'individual' | 'sole_prop' | 'partnership' | 's_corp' | 'c_corp' | 'llc' | 'trust' | 'estate' | 'nonprofit'
export type ClientType = 'active' | 'prospect' | 'former' | 'lead'
export type ClientStatus = 'active' | 'inactive' | 'archived'
export type RiskProfile = 'conservative' | 'moderate_conservative' | 'moderate' | 'moderate_aggressive' | 'aggressive'
export type AssetClass = 'equity' | 'fixed_income' | 'cash' | 'alternative' | 'real_estate' | 'commodity' | 'crypto' | 'other'
export type PortfolioType = 'current' | 'proposed' | 'model'
export type TradeType = 'buy' | 'sell'
export type TradeReason = 'rebalance' | 'tlh' | 'cash_raise' | 'cash_invest' | 'manual' | 'initial' | 'restriction'

export interface Client {
  id: string
  first_name: string
  last_name: string
  email?: string
  phone?: string
  company_name?: string
  entity_type: EntityType
  client_type: ClientType
  status: ClientStatus
  risk_tolerance_score?: number
  risk_profile?: RiskProfile
  assigned_to?: string
  assigned_user?: User
  address_line1?: string
  city?: string
  state?: string
  zip?: string
  total_aum?: number
  notes?: string
  tags?: string[]
  created_at: string
  updated_at: string
}

export interface Portfolio {
  id: string
  client_id: string
  name: string
  portfolio_type: PortfolioType
  total_value?: number
  cash_balance?: number
  target_cash_pct?: number
  as_of_date?: string
  status: 'draft' | 'active' | 'archived'
  risk_profile?: RiskProfile
  factor_tilts?: Record<string, number>
  restrictions?: Record<string, unknown>
  benchmark?: string
  holdings?: Holding[]
  created_at: string
  updated_at: string
}

export interface Holding {
  id: string
  portfolio_id: string
  ticker?: string
  security_name: string
  asset_class: AssetClass
  sub_class?: string
  quantity?: number
  price?: number
  market_value: number
  cost_basis?: number
  unrealized_gain_loss?: number
  weight_pct?: number
  target_weight_pct?: number
  drift_pct?: number
  expense_ratio?: number
  sector?: string
  is_locked: boolean
  purchase_date?: string
  holding_period?: 'short_term' | 'long_term'
}

export interface Trade {
  id: string
  portfolio_id: string
  trade_type: TradeType
  ticker: string
  security_name?: string
  quantity?: number
  price?: number
  total_value?: number
  reason: TradeReason
  realized_gain_loss?: number
  tax_impact?: number
  status: 'proposed' | 'approved' | 'executed' | 'cancelled'
  executed_at?: string
  created_at: string
}

export interface ActivityLog {
  id: string
  user_id: string
  user?: User
  client_id?: string
  portfolio_id?: string
  action: string
  details?: Record<string, unknown>
  created_at: string
}

export interface DashboardStats {
  total_clients: number
  total_aum: number
  total_portfolios: number
  total_proposals: number
}

export interface ModelPortfolio {
  id: string
  name: string
  description?: string
  risk_profile: RiskProfile
  target_allocations: Record<string, number>
  holdings?: Record<string, unknown>[]
  factor_tilts?: Record<string, number>
  benchmark: string
  is_active: boolean
}

export interface PortfolioXRay {
  id: string
  portfolio_id: string
  asset_class_breakdown: Record<string, number>
  sector_breakdown: Record<string, number>
  geographic_breakdown: Record<string, number>
  factor_exposure: Record<string, number>
  fee_analysis: Record<string, unknown>
  tax_efficiency: Record<string, unknown>
  concentration_risk: Record<string, unknown>
  income_analysis: Record<string, unknown>
  overall_score: number
  talking_points: string[]
  analyzed_at: string
}

export interface Comparison {
  id: string
  client_id: string
  current_portfolio_id: string
  proposed_portfolio_id: string
  name: string
  summary?: string
  improvement_details?: Record<string, unknown>
  tax_transition?: Record<string, unknown>
  status: 'draft' | 'reviewed' | 'presented' | 'accepted' | 'rejected'
  created_at: string
}

export interface Workflow {
  id: string
  name: string
  description?: string
  trigger_type: 'manual' | 'schedule' | 'event'
  trigger_config?: Record<string, unknown>
  steps: Record<string, unknown>[]
  is_active: boolean
  created_at: string
}

export interface WorkflowRun {
  id: string
  workflow_id: string
  status: 'running' | 'completed' | 'failed' | 'cancelled'
  started_at: string
  completed_at?: string
  results?: Record<string, unknown>
}

export interface RiskQuestionnaire {
  id: string
  client_id: string
  responses: Record<string, unknown>
  calculated_score: number
  risk_profile: RiskProfile
  completed_at?: string
}

export interface Proposal {
  id: string
  client_id: string
  comparison_id?: string
  title: string
  status: 'draft' | 'generated' | 'sent' | 'viewed'
  file_url?: string
  client?: Client
  created_at: string
  updated_at?: string
}

export interface CashFlowEvent {
  id: string
  portfolio_id: string
  flow_type: 'distribution' | 'contribution' | 'fee' | 'dividend' | 'interest'
  amount: number
  frequency: 'one_time' | 'monthly' | 'quarterly' | 'annual'
  next_date?: string
  is_recurring: boolean
  status: 'scheduled' | 'executed' | 'cancelled'
}
