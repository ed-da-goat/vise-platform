import { useState, useEffect, useMemo, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ChevronLeft,
  RefreshCw,
  CheckCircle,
  AlertTriangle,
  Briefcase,
} from 'lucide-react'
import { Card } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Breadcrumbs } from '../components/ui/Breadcrumbs'
import { SkeletonLoader } from '../components/ui/SkeletonLoader'
import { EmptyState } from '../components/ui/EmptyState'
import { Modal } from '../components/ui/Modal'
import { AllocationTable } from '../components/charts/AllocationTable'
import api from '../utils/api'
import { formatCurrency, formatPercent, formatCompactCurrency } from '../utils/format'
import type { Portfolio, Trade, Holding } from '../types'

/* ------------------------------------------------------------------ */
/*  Inline styles                                                     */
/* ------------------------------------------------------------------ */

const pageStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 24,
}

const backRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 16,
}

const backButtonStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
  background: 'none',
  border: 'none',
  color: 'var(--accent, #0071e3)',
  fontSize: 15,
  fontWeight: 500,
  cursor: 'pointer',
  padding: '4px 0',
  fontFamily: 'inherit',
  letterSpacing: '-0.01em',
}

const headerStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
}

const headerLeftStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 8,
}

const nameStyle: React.CSSProperties = {
  fontSize: 28,
  fontWeight: 700,
  letterSpacing: '-0.03em',
  color: 'var(--text-primary)',
  margin: 0,
}

const badgesRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
}

const sectionTitleStyle: React.CSSProperties = {
  fontSize: 17,
  fontWeight: 600,
  color: 'var(--text-primary)',
  margin: '0 0 16px',
  letterSpacing: '-0.02em',
}

const summaryGridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(3, 1fr)',
  gap: 16,
}

const summaryLabelStyle: React.CSSProperties = {
  fontSize: 13,
  fontWeight: 500,
  color: 'var(--text-secondary, #6e6e73)',
  marginBottom: 4,
}

const summaryValueStyle: React.CSSProperties = {
  fontSize: 22,
  fontWeight: 700,
  color: 'var(--text-primary)',
  letterSpacing: '-0.02em',
  fontVariantNumeric: 'tabular-nums',
}

const tableWrapperStyle: React.CSSProperties = {
  overflowX: 'auto',
  borderRadius: 'var(--radius-md, 12px)',
  border: '0.5px solid var(--border, rgba(0,0,0,0.08))',
}

const tableStyle: React.CSSProperties = {
  width: '100%',
  borderCollapse: 'collapse',
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, sans-serif',
}

const thStyle: React.CSSProperties = {
  padding: '10px 14px',
  textAlign: 'left',
  fontSize: 12,
  fontWeight: 600,
  letterSpacing: '0.02em',
  textTransform: 'uppercase',
  color: 'var(--text-tertiary, #86868b)',
  borderBottom: '1px solid var(--border, rgba(0,0,0,0.08))',
}

const tdStyle: React.CSSProperties = {
  padding: '12px 14px',
  fontSize: 14,
  color: 'var(--text-primary, #1d1d1f)',
  borderBottom: '0.5px solid var(--border, rgba(0,0,0,0.06))',
}

const checkboxStyle: React.CSSProperties = {
  width: 18,
  height: 18,
  cursor: 'pointer',
  accentColor: 'var(--accent, #0071e3)',
}

const actionsRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'flex-end',
  gap: 12,
  marginTop: 8,
}

const confirmBodyStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 16,
}

const confirmTextStyle: React.CSSProperties = {
  fontSize: 15,
  color: 'var(--text-primary)',
  lineHeight: 1.5,
}

const confirmActionsStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'flex-end',
  gap: 12,
  marginTop: 8,
}

const driftScoreStyle = (drift: number): React.CSSProperties => ({
  fontSize: 28,
  fontWeight: 700,
  color: drift < 2 ? '#34C759' : drift < 5 ? '#FF9500' : '#FF3B30',
  letterSpacing: '-0.02em',
  fontVariantNumeric: 'tabular-nums',
})

/* ------------------------------------------------------------------ */
/*  Helpers                                                           */
/* ------------------------------------------------------------------ */

interface RebalancePreview {
  trades: Trade[]
  drift_score?: number
  total_turnover?: number
  estimated_tax_impact?: number
}

function computeOverallDrift(holdings: Holding[]): number {
  if (!holdings || holdings.length === 0) return 0
  let maxDrift = 0
  for (const h of holdings) {
    const d = Math.abs(h.drift_pct ?? 0)
    if (d > maxDrift) maxDrift = d
  }
  if (maxDrift === 0) {
    for (const h of holdings) {
      if (h.weight_pct != null && h.target_weight_pct != null) {
        const d = Math.abs(h.weight_pct - h.target_weight_pct)
        if (d > maxDrift) maxDrift = d
      }
    }
  }
  return maxDrift
}

function buildAllocationTableData(holdings: Holding[]) {
  const currentMap: Record<string, number> = {}
  for (const h of holdings) {
    const ac = h.asset_class || 'other'
    currentMap[ac] = (currentMap[ac] || 0) + h.market_value
  }
  const total = Object.values(currentMap).reduce((s, v) => s + v, 0)
  if (total === 0) return []

  const targetMap: Record<string, number> = {}
  for (const h of holdings) {
    const ac = h.asset_class || 'other'
    if (h.target_weight_pct != null) {
      targetMap[ac] = h.target_weight_pct
    }
  }

  return Object.entries(currentMap)
    .map(([asset_class, value]) => ({
      asset_class,
      current_pct: (value / total) * 100,
      target_pct: targetMap[asset_class] ?? (value / total) * 100,
    }))
    .sort((a, b) => b.current_pct - a.current_pct)
}

function getDriftVariant(drift: number): 'success' | 'warning' | 'destructive' {
  if (drift < 2) return 'success'
  if (drift < 5) return 'warning'
  return 'destructive'
}

function getDriftLabel(drift: number): string {
  if (drift < 2) return 'On Target'
  if (drift < 5) return 'Minor Drift'
  return 'Needs Rebalance'
}

/* ------------------------------------------------------------------ */
/*  Component                                                         */
/* ------------------------------------------------------------------ */

export default function RebalancePreviewPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const [portfolio, setPortfolio] = useState<Portfolio | null>(null)
  const [preview, setPreview] = useState<RebalancePreview | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadingPreview, setLoadingPreview] = useState(false)
  const [executing, setExecuting] = useState(false)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [confirmModal, setConfirmModal] = useState<'all' | 'selected' | null>(null)
  const [executed, setExecuted] = useState(false)

  // Fetch portfolio
  useEffect(() => {
    if (!id) return
    let cancelled = false

    async function fetchPortfolio() {
      setLoading(true)
      try {
        const res = await api.get<Portfolio>(`/portfolios/${id}`)
        if (!cancelled) setPortfolio(res.data)
      } catch {
        if (!cancelled) setPortfolio(null)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchPortfolio()
    return () => { cancelled = true }
  }, [id])

  // Fetch rebalance preview
  const fetchPreview = useCallback(async () => {
    if (!id) return
    setLoadingPreview(true)
    try {
      const res = await api.post<RebalancePreview>(`/portfolios/${id}/rebalance/preview`)
      setPreview(res.data)
      // Select all trades by default
      if (res.data.trades) {
        setSelectedIds(new Set(res.data.trades.map((t) => t.id)))
      }
    } catch {
      // If preview endpoint fails, set empty preview
      setPreview({ trades: [] })
    } finally {
      setLoadingPreview(false)
    }
  }, [id])

  useEffect(() => {
    if (portfolio) {
      fetchPreview()
    }
  }, [portfolio, fetchPreview])

  // Execute rebalance
  const executeRebalance = useCallback(async (tradeIds?: string[]) => {
    if (!id) return
    setExecuting(true)
    try {
      const payload = tradeIds ? { trade_ids: tradeIds } : {}
      await api.post(`/portfolios/${id}/rebalance/execute`, payload)
      setExecuted(true)
      setConfirmModal(null)
    } catch {
      // Silently handle error
    } finally {
      setExecuting(false)
    }
  }, [id])

  const holdings = useMemo(() => portfolio?.holdings || [], [portfolio])
  const allocationData = useMemo(() => buildAllocationTableData(holdings), [holdings])
  const overallDrift = useMemo(() => {
    if (preview?.drift_score != null) return preview.drift_score
    return computeOverallDrift(holdings)
  }, [preview, holdings])

  const trades = preview?.trades || []
  const totalTurnover = preview?.total_turnover ??
    trades.reduce((sum, t) => sum + Math.abs(t.total_value || 0), 0)
  const estimatedTaxImpact = preview?.estimated_tax_impact ??
    trades.reduce((sum, t) => sum + (t.tax_impact || 0), 0)

  const allSelected = trades.length > 0 && selectedIds.size === trades.length
  const someSelected = selectedIds.size > 0

  const toggleAll = () => {
    if (allSelected) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(trades.map((t) => t.id)))
    }
  }

  const toggleOne = (tradeId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(tradeId)) {
        next.delete(tradeId)
      } else {
        next.add(tradeId)
      }
      return next
    })
  }

  /* ---- Loading state ---- */
  if (loading) {
    return (
      <div style={pageStyle}>
        <SkeletonLoader variant="text" width="30%" height={16} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <SkeletonLoader variant="text" width="50%" height={28} />
          <SkeletonLoader variant="text" width="25%" height={14} />
        </div>
        <div style={summaryGridStyle}>
          <SkeletonLoader variant="card" height={100} />
          <SkeletonLoader variant="card" height={100} />
          <SkeletonLoader variant="card" height={100} />
        </div>
        <SkeletonLoader variant="card" height={300} />
      </div>
    )
  }

  /* ---- Not found ---- */
  if (!portfolio) {
    return (
      <div style={pageStyle}>
        <EmptyState
          icon={Briefcase}
          title="Portfolio not found"
          description="The portfolio you're looking for doesn't exist or has been removed."
          actionLabel="Back to Manage"
          onAction={() => navigate('/manage')}
        />
      </div>
    )
  }

  /* ---- Executed success state ---- */
  if (executed) {
    return (
      <div style={pageStyle}>
        <div style={backRowStyle}>
          <button style={backButtonStyle} onClick={() => navigate('/manage')}>
            <ChevronLeft size={18} strokeWidth={2} />
            Manage
          </button>
        </div>

        <Card>
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4 }}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '48px 24px',
              textAlign: 'center',
            }}
          >
            <div style={{
              width: 64,
              height: 64,
              borderRadius: 16,
              backgroundColor: 'rgba(52,199,89,0.08)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 20,
            }}>
              <CheckCircle size={28} color="#34C759" strokeWidth={1.5} />
            </div>
            <h3 style={{
              fontSize: 20,
              fontWeight: 600,
              color: 'var(--text-primary)',
              margin: 0,
              letterSpacing: '-0.02em',
            }}>
              Rebalance Executed
            </h3>
            <p style={{
              fontSize: 15,
              color: 'var(--text-secondary, #6e6e73)',
              marginTop: 8,
              maxWidth: 400,
              lineHeight: 1.5,
            }}>
              The rebalancing trades for {portfolio.name} have been successfully executed.
            </p>
            <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
              <Button variant="secondary" size="md" onClick={() => navigate('/manage')}>
                Back to Manage
              </Button>
              <Button variant="primary" size="md" onClick={() => navigate(`/portfolios/${id}`)}>
                View Portfolio
              </Button>
            </div>
          </motion.div>
        </Card>
      </div>
    )
  }

  /* ---- Main content ---- */
  return (
    <div style={pageStyle}>
      {/* Breadcrumbs & Back */}
      <div style={backRowStyle}>
        <button style={backButtonStyle} onClick={() => navigate('/manage')}>
          <ChevronLeft size={18} strokeWidth={2} />
          Manage
        </button>
        <Breadcrumbs
          items={[
            { label: 'Dashboard', href: '/' },
            { label: 'Manage', href: '/manage' },
            { label: 'Rebalance' },
            { label: portfolio.name },
          ]}
        />
      </div>

      {/* Header */}
      <motion.div
        style={headerStyle}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div style={headerLeftStyle}>
          <h1 style={nameStyle}>{portfolio.name}</h1>
          <div style={badgesRowStyle}>
            <Badge variant={getDriftVariant(overallDrift)}>
              {getDriftLabel(overallDrift)}
            </Badge>
            <Badge variant="info">
              {formatPercent(overallDrift)} drift
            </Badge>
            {portfolio.total_value != null && portfolio.total_value > 0 && (
              <Badge variant="default">
                {formatCompactCurrency(portfolio.total_value)}
              </Badge>
            )}
          </div>
        </div>
        <Button
          variant="secondary"
          size="md"
          onClick={fetchPreview}
          loading={loadingPreview}
        >
          <RefreshCw size={16} strokeWidth={2} />
          Refresh Preview
        </Button>
      </motion.div>

      {/* Section 1: Drift Analysis */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
      >
        <Card>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
            <h2 style={sectionTitleStyle}>Drift Analysis</h2>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 13, color: 'var(--text-secondary, #6e6e73)', marginBottom: 2 }}>
                Overall Drift
              </div>
              <div style={driftScoreStyle(overallDrift)}>
                {formatPercent(overallDrift)}
              </div>
            </div>
          </div>
          {allocationData.length > 0 ? (
            <AllocationTable data={allocationData} />
          ) : (
            <p style={{ fontSize: 14, color: 'var(--text-tertiary, #86868b)', margin: 0, fontStyle: 'italic' }}>
              No allocation data available.
            </p>
          )}
        </Card>
      </motion.div>

      {/* Section 2: Proposed Trades */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.2 }}
      >
        <Card>
          <h2 style={sectionTitleStyle}>Proposed Trades</h2>
          {loadingPreview ? (
            <SkeletonLoader variant="table" count={5} />
          ) : trades.length === 0 ? (
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              padding: '32px 24px',
              textAlign: 'center',
            }}>
              <div style={{
                width: 48,
                height: 48,
                borderRadius: 12,
                backgroundColor: 'rgba(52,199,89,0.08)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 12,
              }}>
                <CheckCircle size={24} color="#34C759" strokeWidth={1.5} />
              </div>
              <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
                Portfolio is balanced
              </p>
              <p style={{ fontSize: 14, color: 'var(--text-secondary, #6e6e73)', marginTop: 4 }}>
                No trades are needed at this time.
              </p>
            </div>
          ) : (
            <>
              <div style={tableWrapperStyle}>
                <table style={tableStyle}>
                  <thead>
                    <tr>
                      <th style={{ ...thStyle, width: 40 }}>
                        <input
                          type="checkbox"
                          checked={allSelected}
                          onChange={toggleAll}
                          style={checkboxStyle}
                          aria-label="Select all trades"
                        />
                      </th>
                      <th style={thStyle}>Type</th>
                      <th style={thStyle}>Ticker</th>
                      <th style={thStyle}>Security</th>
                      <th style={{ ...thStyle, textAlign: 'right' }}>Qty</th>
                      <th style={{ ...thStyle, textAlign: 'right' }}>Price</th>
                      <th style={{ ...thStyle, textAlign: 'right' }}>Value</th>
                      <th style={thStyle}>Reason</th>
                    </tr>
                  </thead>
                  <tbody>
                    {trades.map((trade, i) => {
                      const isBuy = trade.trade_type === 'buy'
                      const isSelected = selectedIds.has(trade.id)

                      return (
                        <motion.tr
                          key={trade.id}
                          initial={{ opacity: 0, x: -8 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ duration: 0.25, delay: i * 0.03 }}
                          style={{
                            transition: 'background 200ms',
                            opacity: isSelected ? 1 : 0.5,
                          }}
                          onMouseEnter={(e) =>
                            ((e.currentTarget as HTMLElement).style.backgroundColor =
                              'var(--bg-hover, rgba(0,0,0,0.02))')
                          }
                          onMouseLeave={(e) =>
                            ((e.currentTarget as HTMLElement).style.backgroundColor =
                              'transparent')
                          }
                        >
                          <td style={tdStyle}>
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleOne(trade.id)}
                              style={checkboxStyle}
                              aria-label={`Select trade ${trade.ticker}`}
                            />
                          </td>
                          <td style={tdStyle}>
                            <Badge variant={isBuy ? 'success' : 'destructive'}>
                              {isBuy ? 'BUY' : 'SELL'}
                            </Badge>
                          </td>
                          <td style={{
                            ...tdStyle,
                            fontWeight: 600,
                            fontVariantNumeric: 'tabular-nums',
                          }}>
                            {trade.ticker}
                          </td>
                          <td style={{ ...tdStyle, maxWidth: 200 }}>
                            <span style={{
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                              display: 'block',
                            }}>
                              {trade.security_name || trade.ticker}
                            </span>
                          </td>
                          <td style={{
                            ...tdStyle,
                            textAlign: 'right',
                            fontVariantNumeric: 'tabular-nums',
                            fontWeight: 500,
                          }}>
                            {trade.quantity != null ? trade.quantity.toLocaleString() : '\u2014'}
                          </td>
                          <td style={{
                            ...tdStyle,
                            textAlign: 'right',
                            fontVariantNumeric: 'tabular-nums',
                            fontWeight: 500,
                          }}>
                            {trade.price != null ? formatCurrency(trade.price) : '\u2014'}
                          </td>
                          <td style={{
                            ...tdStyle,
                            textAlign: 'right',
                            fontVariantNumeric: 'tabular-nums',
                            fontWeight: 600,
                            color: isBuy ? '#34C759' : '#FF3B30',
                          }}>
                            {trade.total_value != null
                              ? `${isBuy ? '+' : '-'}${formatCurrency(Math.abs(trade.total_value))}`
                              : '\u2014'}
                          </td>
                          <td style={tdStyle}>
                            <Badge variant="default">
                              {trade.reason.replace(/_/g, ' ')}
                            </Badge>
                          </td>
                        </motion.tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              {/* Actions */}
              <div style={actionsRowStyle}>
                <Button
                  variant="ghost"
                  size="md"
                  onClick={() => navigate('/manage')}
                >
                  Cancel
                </Button>
                {someSelected && !allSelected && (
                  <Button
                    variant="secondary"
                    size="md"
                    onClick={() => setConfirmModal('selected')}
                  >
                    Execute Selected ({selectedIds.size})
                  </Button>
                )}
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => setConfirmModal('all')}
                >
                  Execute All ({trades.length} trades)
                </Button>
              </div>
            </>
          )}
        </Card>
      </motion.div>

      {/* Section 3: Summary */}
      {trades.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.3 }}
        >
          <div style={summaryGridStyle}>
            <Card>
              <div style={summaryLabelStyle}>Total Turnover</div>
              <div style={summaryValueStyle}>
                {formatCompactCurrency(totalTurnover)}
              </div>
            </Card>
            <Card>
              <div style={summaryLabelStyle}>Number of Trades</div>
              <div style={summaryValueStyle}>{trades.length}</div>
            </Card>
            <Card>
              <div style={summaryLabelStyle}>Est. Tax Impact</div>
              <div style={{
                ...summaryValueStyle,
                color: estimatedTaxImpact >= 0 ? '#FF3B30' : '#34C759',
              }}>
                {estimatedTaxImpact >= 0 ? '' : '-'}
                {formatCurrency(Math.abs(estimatedTaxImpact))}
              </div>
            </Card>
          </div>
        </motion.div>
      )}

      {/* Confirm Modal */}
      <Modal
        isOpen={confirmModal !== null}
        onClose={() => setConfirmModal(null)}
        title="Confirm Rebalance"
        size="sm"
      >
        <div style={confirmBodyStyle}>
          <div style={{
            width: 48,
            height: 48,
            borderRadius: 12,
            backgroundColor: 'rgba(255,149,0,0.08)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <AlertTriangle size={24} color="#FF9500" strokeWidth={1.5} />
          </div>
          <p style={confirmTextStyle}>
            {confirmModal === 'all'
              ? `Execute all ${trades.length} proposed trades for ${portfolio.name}? This action will update holdings and cannot be undone.`
              : `Execute ${selectedIds.size} selected trades for ${portfolio.name}? This action will update holdings and cannot be undone.`}
          </p>
          <div style={confirmActionsStyle}>
            <Button
              variant="secondary"
              size="md"
              onClick={() => setConfirmModal(null)}
              disabled={executing}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="md"
              loading={executing}
              onClick={() => {
                if (confirmModal === 'all') {
                  executeRebalance()
                } else {
                  executeRebalance(Array.from(selectedIds))
                }
              }}
            >
              Confirm Execute
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
