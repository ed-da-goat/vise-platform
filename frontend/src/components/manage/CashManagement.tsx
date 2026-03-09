import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  DollarSign,
  ArrowDownCircle,
  ArrowUpCircle,
  ChevronDown,
  Plus,
  Calendar,
  Wallet,
} from 'lucide-react'
import { Card } from '../ui/Card'
import { Button } from '../ui/Button'
import { Badge } from '../ui/Badge'
import { Modal } from '../ui/Modal'
import { EmptyState } from '../ui/EmptyState'
import { SkeletonLoader } from '../ui/SkeletonLoader'
import api from '../../utils/api'
import { formatCurrency, formatPercent, formatDate } from '../../utils/format'
import type { Portfolio, CashFlowEvent } from '../../types'

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface CashStatus {
  current_cash_pct: number
  target_cash_pct: number
  min_cash_pct: number
  max_cash_pct: number
  cash_balance: number
  total_value: number
}

interface ProposedTrade {
  ticker: string
  security_name?: string
  quantity: number
  price: number
  total_value: number
  reason: string
  trade_type: 'buy' | 'sell'
}

interface CashManagementProps {
  portfolios: Portfolio[]
  loading: boolean
}

/* ------------------------------------------------------------------ */
/*  Styles                                                             */
/* ------------------------------------------------------------------ */

const sectionStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 20,
}

const selectorRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 12,
}

const selectorLabelStyle: React.CSSProperties = {
  fontSize: 14,
  fontWeight: 500,
  color: 'var(--text-secondary, #6e6e73)',
}

const selectStyle: React.CSSProperties = {
  height: 40,
  padding: '0 36px 0 14px',
  fontSize: 14,
  fontWeight: 500,
  fontFamily: 'inherit',
  color: 'var(--text-primary, #1d1d1f)',
  backgroundColor: 'var(--bg-secondary, #f5f5f7)',
  border: '1px solid var(--border, rgba(0,0,0,0.08))',
  borderRadius: 'var(--radius-md, 12px)',
  outline: 'none',
  cursor: 'pointer',
  appearance: 'none',
  backgroundImage: 'none',
  minWidth: 220,
}

const selectWrapperStyle: React.CSSProperties = {
  position: 'relative',
  display: 'inline-flex',
  alignItems: 'center',
}

const selectChevronStyle: React.CSSProperties = {
  position: 'absolute',
  right: 10,
  pointerEvents: 'none',
  color: 'var(--text-secondary, #6e6e73)',
}

const statusGridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
  gap: 16,
}

const statusCardInnerStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 16,
}

const statusLabelStyle: React.CSSProperties = {
  fontSize: 13,
  fontWeight: 500,
  color: 'var(--text-secondary, #6e6e73)',
  letterSpacing: '-0.01em',
}

const statusValueStyle: React.CSSProperties = {
  fontSize: 28,
  fontWeight: 700,
  letterSpacing: '-0.03em',
  fontVariantNumeric: 'tabular-nums',
  margin: 0,
  color: 'var(--text-primary, #1d1d1f)',
}

const bandRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  fontSize: 13,
  color: 'var(--text-secondary, #6e6e73)',
}

const bandBarContainerStyle: React.CSSProperties = {
  flex: 1,
  height: 8,
  backgroundColor: 'var(--bg-secondary, #f5f5f7)',
  borderRadius: 4,
  position: 'relative',
  overflow: 'hidden',
}

const sectionTitleStyle: React.CSSProperties = {
  fontSize: 17,
  fontWeight: 600,
  color: 'var(--text-primary, #1d1d1f)',
  letterSpacing: '-0.02em',
  margin: 0,
}

const sectionSubtitleStyle: React.CSSProperties = {
  fontSize: 13,
  color: 'var(--text-secondary, #6e6e73)',
  marginTop: 2,
}

const actionGridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
  gap: 16,
}

const inputGroupStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 8,
}

const inputLabelStyle: React.CSSProperties = {
  fontSize: 13,
  fontWeight: 500,
  color: 'var(--text-secondary, #6e6e73)',
}

const inputStyle: React.CSSProperties = {
  height: 44,
  padding: '0 14px',
  fontSize: 16,
  fontWeight: 500,
  fontFamily: 'inherit',
  fontVariantNumeric: 'tabular-nums',
  color: 'var(--text-primary, #1d1d1f)',
  backgroundColor: 'var(--bg-secondary, #f5f5f7)',
  border: '1px solid var(--border, rgba(0,0,0,0.08))',
  borderRadius: 'var(--radius-md, 12px)',
  outline: 'none',
  width: '100%',
  boxSizing: 'border-box',
}

const actionCardHeaderStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  marginBottom: 16,
}

const actionIconStyle = (color: string): React.CSSProperties => ({
  width: 36,
  height: 36,
  borderRadius: 10,
  backgroundColor: color === '#FF3B30' ? 'rgba(255,59,48,0.08)' : 'rgba(52,199,89,0.08)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
})

const tableContainerStyle: React.CSSProperties = {
  overflowX: 'auto',
  WebkitOverflowScrolling: 'touch',
}

const tableStyle: React.CSSProperties = {
  width: '100%',
  borderCollapse: 'collapse',
  fontSize: 14,
}

const thStyle: React.CSSProperties = {
  textAlign: 'left',
  padding: '10px 12px',
  fontSize: 12,
  fontWeight: 600,
  color: 'var(--text-secondary, #6e6e73)',
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
  borderBottom: '1px solid var(--divider, #f0f0f0)',
  whiteSpace: 'nowrap',
}

const thRightStyle: React.CSSProperties = {
  ...thStyle,
  textAlign: 'right',
}

const tdStyle: React.CSSProperties = {
  padding: '12px 12px',
  borderBottom: '0.5px solid var(--divider, #f0f0f0)',
  color: 'var(--text-primary, #1d1d1f)',
  whiteSpace: 'nowrap',
}

const tdRightStyle: React.CSSProperties = {
  ...tdStyle,
  textAlign: 'right',
  fontVariantNumeric: 'tabular-nums',
}

const tickerStyle: React.CSSProperties = {
  fontSize: 14,
  fontWeight: 600,
  color: 'var(--text-primary, #1d1d1f)',
  letterSpacing: '-0.01em',
}

const nameStyle: React.CSSProperties = {
  fontSize: 12,
  color: 'var(--text-secondary, #6e6e73)',
  marginTop: 1,
}

const modalFormStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 16,
}

const modalActionsStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'flex-end',
  gap: 10,
  marginTop: 24,
}

const emptyTradesStyle: React.CSSProperties = {
  padding: '24px 0',
  textAlign: 'center',
  fontSize: 14,
  color: 'var(--text-secondary, #6e6e73)',
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function getCashStatusColor(currentPct: number, minPct: number, maxPct: number): string {
  if (currentPct < minPct || currentPct > maxPct) return '#FF3B30'
  const buffer = (maxPct - minPct) * 0.2
  if (currentPct < minPct + buffer || currentPct > maxPct - buffer) return '#FF9500'
  return '#34C759'
}

function getCashStatusLabel(currentPct: number, minPct: number, maxPct: number): string {
  if (currentPct < minPct) return 'Below Minimum'
  if (currentPct > maxPct) return 'Above Maximum'
  const buffer = (maxPct - minPct) * 0.2
  if (currentPct < minPct + buffer) return 'Near Minimum'
  if (currentPct > maxPct - buffer) return 'Near Maximum'
  return 'Within Target'
}

function getCashBadgeVariant(
  currentPct: number,
  minPct: number,
  maxPct: number
): 'success' | 'warning' | 'destructive' {
  if (currentPct < minPct || currentPct > maxPct) return 'destructive'
  const buffer = (maxPct - minPct) * 0.2
  if (currentPct < minPct + buffer || currentPct > maxPct - buffer) return 'warning'
  return 'success'
}

function getFrequencyLabel(freq: string): string {
  switch (freq) {
    case 'one_time': return 'One Time'
    case 'monthly': return 'Monthly'
    case 'quarterly': return 'Quarterly'
    case 'annual': return 'Annual'
    default: return freq
  }
}

function getFlowTypeLabel(type: string): string {
  switch (type) {
    case 'distribution': return 'Distribution'
    case 'contribution': return 'Contribution'
    case 'fee': return 'Fee'
    case 'dividend': return 'Dividend'
    case 'interest': return 'Interest'
    default: return type
  }
}

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export default function CashManagement({ portfolios, loading: portfoliosLoading }: CashManagementProps) {
  const [selectedPortfolioId, setSelectedPortfolioId] = useState<string>('')
  const [cashStatus, setCashStatus] = useState<CashStatus | null>(null)
  const [cashFlows, setCashFlows] = useState<CashFlowEvent[]>([])
  const [fetchingStatus, setFetchingStatus] = useState(false)

  // Raise cash state
  const [raiseCashAmount, setRaiseCashAmount] = useState<string>('')
  const [raiseCashTrades, setRaiseCashTrades] = useState<ProposedTrade[]>([])
  const [raisingCash, setRaisingCash] = useState(false)

  // Invest cash state
  const [investCashAmount, setInvestCashAmount] = useState<string>('')
  const [investCashTrades, setInvestCashTrades] = useState<ProposedTrade[]>([])
  const [investingCash, setInvestingCash] = useState(false)

  // Flow modal state
  const [showFlowModal, setShowFlowModal] = useState(false)
  const [flowModalType, setFlowModalType] = useState<'distribution' | 'contribution'>('distribution')
  const [flowAmount, setFlowAmount] = useState('')
  const [flowFrequency, setFlowFrequency] = useState<'one_time' | 'monthly' | 'quarterly' | 'annual'>('monthly')
  const [submittingFlow, setSubmittingFlow] = useState(false)

  // Auto-select first portfolio
  useEffect(() => {
    if (portfolios.length > 0 && !selectedPortfolioId) {
      setSelectedPortfolioId(portfolios[0].id)
    }
  }, [portfolios, selectedPortfolioId])

  const fetchCashData = useCallback(async (portfolioId: string) => {
    if (!portfolioId) return
    setFetchingStatus(true)
    try {
      const [statusRes, flowsRes] = await Promise.allSettled([
        api.get<CashStatus>(`/portfolios/${portfolioId}/cash/status`),
        api.get<CashFlowEvent[]>(`/portfolios/${portfolioId}/cash/flows`),
      ])
      if (statusRes.status === 'fulfilled') {
        setCashStatus(statusRes.value.data)
      } else {
        // Fallback if endpoint is unavailable: derive from portfolio data
        const portfolio = portfolios.find((p) => p.id === portfolioId)
        setCashStatus({
          current_cash_pct: portfolio?.total_value
            ? ((portfolio.cash_balance ?? 0) / portfolio.total_value) * 100
            : 0,
          target_cash_pct: portfolio?.target_cash_pct ?? 2,
          min_cash_pct: 1,
          max_cash_pct: 5,
          cash_balance: portfolio?.cash_balance ?? 0,
          total_value: portfolio?.total_value ?? 0,
        })
      }
      if (flowsRes.status === 'fulfilled') {
        setCashFlows(Array.isArray(flowsRes.value.data) ? flowsRes.value.data : [])
      } else {
        setCashFlows([])
      }
    } catch {
      setCashStatus(null)
      setCashFlows([])
    } finally {
      setFetchingStatus(false)
    }
  }, [portfolios])

  useEffect(() => {
    if (selectedPortfolioId) {
      fetchCashData(selectedPortfolioId)
      // Clear previous trade proposals
      setRaiseCashTrades([])
      setInvestCashTrades([])
      setRaiseCashAmount('')
      setInvestCashAmount('')
    }
  }, [selectedPortfolioId, fetchCashData])

  const handleRaiseCash = async () => {
    const amount = parseFloat(raiseCashAmount)
    if (!amount || amount <= 0 || !selectedPortfolioId) return
    setRaisingCash(true)
    try {
      const res = await api.post<{ trades: ProposedTrade[] }>(
        `/portfolios/${selectedPortfolioId}/cash/raise`,
        null,
        { params: { amount } }
      )
      setRaiseCashTrades(res.data.trades ?? [])
    } catch {
      setRaiseCashTrades([])
    } finally {
      setRaisingCash(false)
    }
  }

  const handleInvestCash = async () => {
    const amount = parseFloat(investCashAmount)
    if (!amount || amount <= 0 || !selectedPortfolioId) return
    setInvestingCash(true)
    try {
      const res = await api.post<{ trades: ProposedTrade[] }>(
        `/portfolios/${selectedPortfolioId}/cash/invest`,
        null,
        { params: { amount } }
      )
      setInvestCashTrades(res.data.trades ?? [])
    } catch {
      setInvestCashTrades([])
    } finally {
      setInvestingCash(false)
    }
  }

  const handleAddFlow = async () => {
    const amount = parseFloat(flowAmount)
    if (!amount || amount <= 0 || !selectedPortfolioId) return
    setSubmittingFlow(true)
    try {
      await api.post(`/portfolios/${selectedPortfolioId}/cash/flows`, {
        flow_type: flowModalType,
        amount,
        frequency: flowFrequency,
        is_recurring: flowFrequency !== 'one_time',
      })
      await fetchCashData(selectedPortfolioId)
    } catch {
      // Silently handle
    } finally {
      setSubmittingFlow(false)
      setShowFlowModal(false)
      setFlowAmount('')
    }
  }

  const openFlowModal = (type: 'distribution' | 'contribution') => {
    setFlowModalType(type)
    setFlowAmount('')
    setFlowFrequency('monthly')
    setShowFlowModal(true)
  }

  if (portfoliosLoading) {
    return (
      <div style={sectionStyle}>
        <SkeletonLoader variant="card" height={100} />
        <SkeletonLoader variant="card" height={200} />
      </div>
    )
  }

  if (portfolios.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={DollarSign}
          title="No portfolios available"
          description="Create portfolios to manage cash positions and scheduled flows."
        />
      </Card>
    )
  }

  const statusColor = cashStatus
    ? getCashStatusColor(cashStatus.current_cash_pct, cashStatus.min_cash_pct, cashStatus.max_cash_pct)
    : '#34C759'
  const statusLabel = cashStatus
    ? getCashStatusLabel(cashStatus.current_cash_pct, cashStatus.min_cash_pct, cashStatus.max_cash_pct)
    : 'Unknown'
  const badgeVariant = cashStatus
    ? getCashBadgeVariant(cashStatus.current_cash_pct, cashStatus.min_cash_pct, cashStatus.max_cash_pct)
    : 'success'

  // Compute band fill position as percent of the bar
  const bandRange = cashStatus ? cashStatus.max_cash_pct - cashStatus.min_cash_pct : 4
  const fillPct = cashStatus
    ? Math.min(100, Math.max(0, ((cashStatus.current_cash_pct - cashStatus.min_cash_pct) / (bandRange || 1)) * 100))
    : 50

  return (
    <div style={sectionStyle}>
      {/* Portfolio selector */}
      <div style={selectorRowStyle}>
        <span style={selectorLabelStyle}>Portfolio</span>
        <div style={selectWrapperStyle}>
          <select
            style={selectStyle}
            value={selectedPortfolioId}
            onChange={(e) => setSelectedPortfolioId(e.target.value)}
          >
            {portfolios.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <ChevronDown size={16} style={selectChevronStyle} />
        </div>
      </div>

      {/* Cash Status */}
      {fetchingStatus ? (
        <div style={statusGridStyle}>
          <SkeletonLoader variant="card" height={140} />
          <SkeletonLoader variant="card" height={140} />
        </div>
      ) : cashStatus ? (
        <motion.div
          style={statusGridStyle}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          <Card>
            <div style={statusCardInnerStyle}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={statusLabelStyle}>Cash Balance</span>
                <Badge variant={badgeVariant}>{statusLabel}</Badge>
              </div>
              <p style={statusValueStyle}>{formatCurrency(cashStatus.cash_balance)}</p>
              <div style={bandRowStyle}>
                <span style={{ fontVariantNumeric: 'tabular-nums', fontWeight: 600 }}>
                  {formatPercent(cashStatus.current_cash_pct)}
                </span>
                <span>of portfolio</span>
              </div>
            </div>
          </Card>
          <Card>
            <div style={statusCardInnerStyle}>
              <span style={statusLabelStyle}>Target Range</span>
              <div style={{
                display: 'flex',
                alignItems: 'baseline',
                gap: 6,
                marginTop: 4,
              }}>
                <span style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.03em', color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums' }}>
                  {formatPercent(cashStatus.target_cash_pct)}
                </span>
                <span style={{ fontSize: 13, color: 'var(--text-secondary, #6e6e73)' }}>target</span>
              </div>
              <div style={{ marginTop: 8 }}>
                <div style={bandRowStyle}>
                  <span style={{ fontSize: 12, fontVariantNumeric: 'tabular-nums' }}>
                    {formatPercent(cashStatus.min_cash_pct)}
                  </span>
                  <div style={bandBarContainerStyle}>
                    {/* Target zone */}
                    <div style={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      top: 0,
                      bottom: 0,
                      backgroundColor: 'rgba(52,199,89,0.15)',
                      borderRadius: 4,
                    }} />
                    {/* Current position indicator */}
                    <div style={{
                      position: 'absolute',
                      left: `${fillPct}%`,
                      top: -2,
                      width: 12,
                      height: 12,
                      borderRadius: '50%',
                      backgroundColor: statusColor,
                      border: '2px solid var(--bg-primary, #ffffff)',
                      boxShadow: '0 1px 4px rgba(0,0,0,0.15)',
                      transform: 'translateX(-50%)',
                    }} />
                  </div>
                  <span style={{ fontSize: 12, fontVariantNumeric: 'tabular-nums' }}>
                    {formatPercent(cashStatus.max_cash_pct)}
                  </span>
                </div>
              </div>
            </div>
          </Card>
        </motion.div>
      ) : null}

      {/* Raise Cash / Invest Cash actions */}
      <div style={actionGridStyle}>
        {/* Raise Cash */}
        <Card>
          <div style={actionCardHeaderStyle}>
            <div style={actionIconStyle('#FF3B30')}>
              <ArrowUpCircle size={18} color="#FF3B30" />
            </div>
            <div>
              <h3 style={sectionTitleStyle}>Raise Cash</h3>
              <p style={{ ...sectionSubtitleStyle, margin: 0, marginTop: 2 }}>
                Sell holdings to raise cash
              </p>
            </div>
          </div>

          <div style={inputGroupStyle}>
            <label style={inputLabelStyle}>Amount to raise ($)</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                type="number"
                style={inputStyle}
                placeholder="10,000"
                value={raiseCashAmount}
                onChange={(e) => setRaiseCashAmount(e.target.value)}
                min={0}
              />
              <Button
                variant="primary"
                size="md"
                onClick={handleRaiseCash}
                loading={raisingCash}
                disabled={!raiseCashAmount || parseFloat(raiseCashAmount) <= 0}
              >
                Preview
              </Button>
            </div>
          </div>

          {/* Proposed sell list */}
          {raiseCashTrades.length > 0 && (
            <motion.div
              style={{ ...tableContainerStyle, marginTop: 16 }}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
            >
              <table style={tableStyle}>
                <thead>
                  <tr>
                    <th style={thStyle}>Security</th>
                    <th style={thRightStyle}>Quantity</th>
                    <th style={thRightStyle}>Value</th>
                    <th style={thStyle}>Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {raiseCashTrades.map((trade) => (
                    <tr key={trade.ticker}>
                      <td style={tdStyle}>
                        <div style={tickerStyle}>{trade.ticker}</div>
                        {trade.security_name && <div style={nameStyle}>{trade.security_name}</div>}
                      </td>
                      <td style={tdRightStyle}>{trade.quantity.toFixed(2)}</td>
                      <td style={{ ...tdRightStyle, color: '#FF3B30', fontWeight: 600 }}>
                        {formatCurrency(trade.total_value)}
                      </td>
                      <td style={tdStyle}>
                        <span style={{ fontSize: 12, color: 'var(--text-secondary, #6e6e73)' }}>
                          {trade.reason}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </motion.div>
          )}
          {raisingCash === false && raiseCashAmount && raiseCashTrades.length === 0 && parseFloat(raiseCashAmount) > 0 && (
            <p style={emptyTradesStyle}>Enter an amount and click Preview to see proposed sells.</p>
          )}
        </Card>

        {/* Invest Cash */}
        <Card>
          <div style={actionCardHeaderStyle}>
            <div style={actionIconStyle('#34C759')}>
              <ArrowDownCircle size={18} color="#34C759" />
            </div>
            <div>
              <h3 style={sectionTitleStyle}>Invest Cash</h3>
              <p style={{ ...sectionSubtitleStyle, margin: 0, marginTop: 2 }}>
                Deploy cash toward target allocation
              </p>
            </div>
          </div>

          <div style={inputGroupStyle}>
            <label style={inputLabelStyle}>Amount to invest ($)</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                type="number"
                style={inputStyle}
                placeholder="10,000"
                value={investCashAmount}
                onChange={(e) => setInvestCashAmount(e.target.value)}
                min={0}
              />
              <Button
                variant="primary"
                size="md"
                onClick={handleInvestCash}
                loading={investingCash}
                disabled={!investCashAmount || parseFloat(investCashAmount) <= 0}
              >
                Preview
              </Button>
            </div>
          </div>

          {/* Proposed buy list */}
          {investCashTrades.length > 0 && (
            <motion.div
              style={{ ...tableContainerStyle, marginTop: 16 }}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
            >
              <table style={tableStyle}>
                <thead>
                  <tr>
                    <th style={thStyle}>Security</th>
                    <th style={thRightStyle}>Quantity</th>
                    <th style={thRightStyle}>Value</th>
                    <th style={thStyle}>Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {investCashTrades.map((trade) => (
                    <tr key={trade.ticker}>
                      <td style={tdStyle}>
                        <div style={tickerStyle}>{trade.ticker}</div>
                        {trade.security_name && <div style={nameStyle}>{trade.security_name}</div>}
                      </td>
                      <td style={tdRightStyle}>{trade.quantity.toFixed(2)}</td>
                      <td style={{ ...tdRightStyle, color: '#34C759', fontWeight: 600 }}>
                        {formatCurrency(trade.total_value)}
                      </td>
                      <td style={tdStyle}>
                        <span style={{ fontSize: 12, color: 'var(--text-secondary, #6e6e73)' }}>
                          {trade.reason}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </motion.div>
          )}
          {investingCash === false && investCashAmount && investCashTrades.length === 0 && parseFloat(investCashAmount) > 0 && (
            <p style={emptyTradesStyle}>Enter an amount and click Preview to see proposed buys.</p>
          )}
        </Card>
      </div>

      {/* Cash Flow Schedule */}
      <Card>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Calendar size={16} color="var(--text-secondary, #6e6e73)" />
              <h3 style={sectionTitleStyle}>Cash Flow Schedule</h3>
            </div>
            <p style={sectionSubtitleStyle}>
              Scheduled distributions, contributions, and recurring flows for this portfolio.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <Button variant="secondary" size="sm" onClick={() => openFlowModal('contribution')}>
              <Plus size={14} />
              Contribution
            </Button>
            <Button variant="secondary" size="sm" onClick={() => openFlowModal('distribution')}>
              <Plus size={14} />
              Distribution
            </Button>
          </div>
        </div>

        {fetchingStatus ? (
          <SkeletonLoader variant="table" count={4} />
        ) : cashFlows.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title="No scheduled flows"
            description="Add distributions or contributions to manage cash flow for this portfolio."
          />
        ) : (
          <motion.div
            style={tableContainerStyle}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <table style={tableStyle}>
              <thead>
                <tr>
                  <th style={thStyle}>Type</th>
                  <th style={thRightStyle}>Amount</th>
                  <th style={thStyle}>Frequency</th>
                  <th style={thStyle}>Next Date</th>
                  <th style={thStyle}>Status</th>
                </tr>
              </thead>
              <tbody>
                {cashFlows.map((flow) => (
                  <tr key={flow.id}>
                    <td style={tdStyle}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        {flow.flow_type === 'distribution' || flow.flow_type === 'fee' ? (
                          <ArrowUpCircle size={14} color="#FF3B30" />
                        ) : (
                          <ArrowDownCircle size={14} color="#34C759" />
                        )}
                        <span style={{ fontWeight: 500 }}>{getFlowTypeLabel(flow.flow_type)}</span>
                      </div>
                    </td>
                    <td style={{
                      ...tdRightStyle,
                      fontWeight: 600,
                      color: flow.flow_type === 'distribution' || flow.flow_type === 'fee'
                        ? '#FF3B30'
                        : '#34C759',
                    }}>
                      {formatCurrency(flow.amount)}
                    </td>
                    <td style={tdStyle}>{getFrequencyLabel(flow.frequency)}</td>
                    <td style={tdStyle}>
                      {flow.next_date ? formatDate(flow.next_date) : '\u2014'}
                    </td>
                    <td style={tdStyle}>
                      <Badge
                        variant={
                          flow.status === 'scheduled'
                            ? 'info'
                            : flow.status === 'executed'
                              ? 'success'
                              : 'default'
                        }
                      >
                        {flow.status.charAt(0).toUpperCase() + flow.status.slice(1)}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </motion.div>
        )}
      </Card>

      {/* Add Flow Modal */}
      <AnimatePresence>
        {showFlowModal && (
          <Modal
            isOpen={showFlowModal}
            onClose={() => setShowFlowModal(false)}
            title={flowModalType === 'distribution' ? 'Add Distribution' : 'Add Contribution'}
            size="sm"
          >
            <div style={modalFormStyle}>
              <div style={inputGroupStyle}>
                <label style={inputLabelStyle}>Amount ($)</label>
                <input
                  type="number"
                  style={inputStyle}
                  placeholder="5,000"
                  value={flowAmount}
                  onChange={(e) => setFlowAmount(e.target.value)}
                  min={0}
                  autoFocus
                />
              </div>
              <div style={inputGroupStyle}>
                <label style={inputLabelStyle}>Frequency</label>
                <div style={selectWrapperStyle}>
                  <select
                    style={{ ...selectStyle, width: '100%', minWidth: 0 }}
                    value={flowFrequency}
                    onChange={(e) =>
                      setFlowFrequency(e.target.value as 'one_time' | 'monthly' | 'quarterly' | 'annual')
                    }
                  >
                    <option value="one_time">One Time</option>
                    <option value="monthly">Monthly</option>
                    <option value="quarterly">Quarterly</option>
                    <option value="annual">Annual</option>
                  </select>
                  <ChevronDown size={16} style={selectChevronStyle} />
                </div>
              </div>
            </div>
            <div style={modalActionsStyle}>
              <Button variant="secondary" size="sm" onClick={() => setShowFlowModal(false)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleAddFlow}
                loading={submittingFlow}
                disabled={!flowAmount || parseFloat(flowAmount) <= 0}
              >
                {flowModalType === 'distribution' ? (
                  <>
                    <ArrowUpCircle size={14} />
                    Add Distribution
                  </>
                ) : (
                  <>
                    <ArrowDownCircle size={14} />
                    Add Contribution
                  </>
                )}
              </Button>
            </div>
          </Modal>
        )}
      </AnimatePresence>
    </div>
  )
}
