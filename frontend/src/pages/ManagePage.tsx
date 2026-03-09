import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { RefreshCw, Scissors, DollarSign, Briefcase } from 'lucide-react'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Tabs } from '../components/ui/Tabs'
import { EmptyState } from '../components/ui/EmptyState'
import { SkeletonLoader } from '../components/ui/SkeletonLoader'
import api from '../utils/api'
import { formatCompactCurrency, formatPercent } from '../utils/format'
import type { Portfolio } from '../types'

/* ------------------------------------------------------------------ */
/*  Inline styles (CSS variables, Apple design system)                */
/* ------------------------------------------------------------------ */

const pageStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 24,
}

const headerStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
}

const titleStyle: React.CSSProperties = {
  fontSize: 34,
  fontWeight: 700,
  letterSpacing: '-0.03em',
  color: 'var(--text-primary)',
  margin: 0,
}

const subtitleStyle: React.CSSProperties = {
  fontSize: 15,
  color: 'var(--text-secondary, #6e6e73)',
  marginTop: 4,
}

const gridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
  gap: 16,
}

const cardHeaderStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'flex-start',
  justifyContent: 'space-between',
  marginBottom: 16,
}

const cardTitleStyle: React.CSSProperties = {
  fontSize: 17,
  fontWeight: 600,
  color: 'var(--text-primary)',
  margin: 0,
  letterSpacing: '-0.02em',
}

const cardSubtitleStyle: React.CSSProperties = {
  fontSize: 13,
  color: 'var(--text-secondary, #6e6e73)',
  marginTop: 2,
}

const cardValueStyle: React.CSSProperties = {
  fontSize: 22,
  fontWeight: 700,
  color: 'var(--text-primary)',
  letterSpacing: '-0.02em',
  fontVariantNumeric: 'tabular-nums',
  margin: 0,
}

const driftRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  marginTop: 12,
}

const driftDotStyle = (color: string): React.CSSProperties => ({
  width: 10,
  height: 10,
  borderRadius: '50%',
  backgroundColor: color,
  flexShrink: 0,
})

const driftLabelStyle: React.CSSProperties = {
  fontSize: 14,
  fontWeight: 500,
  color: 'var(--text-primary)',
}

const driftValueStyle = (color: string): React.CSSProperties => ({
  fontSize: 14,
  fontWeight: 600,
  color,
  fontVariantNumeric: 'tabular-nums',
  marginLeft: 'auto',
})

const cardFooterStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'flex-end',
  marginTop: 16,
  paddingTop: 16,
  borderTop: '0.5px solid var(--border, rgba(0,0,0,0.06))',
}

const placeholderStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '64px 24px',
  textAlign: 'center',
}

const placeholderTitleStyle: React.CSSProperties = {
  fontSize: 17,
  fontWeight: 600,
  color: 'var(--text-primary)',
  margin: 0,
  letterSpacing: '-0.02em',
}

const placeholderDescStyle: React.CSSProperties = {
  fontSize: 15,
  color: 'var(--text-secondary, #6e6e73)',
  marginTop: 8,
  maxWidth: 400,
  lineHeight: 1.5,
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                           */
/* ------------------------------------------------------------------ */

interface PortfolioWithDrift extends Portfolio {
  maxDrift: number
}

const manageTabs = [
  { key: 'rebalance', label: 'Rebalance' },
  { key: 'tax-harvesting', label: 'Tax Harvesting' },
  { key: 'cash', label: 'Cash Management' },
]

function getDriftColor(drift: number): string {
  if (drift < 2) return '#34C759'   // green
  if (drift < 5) return '#FF9500'   // yellow/orange
  return '#FF3B30'                   // red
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

function computeMaxDrift(portfolio: Portfolio): number {
  const holdings = portfolio.holdings || []
  if (holdings.length === 0) return 0

  let maxDrift = 0
  for (const h of holdings) {
    const drift = Math.abs(h.drift_pct ?? 0)
    if (drift > maxDrift) maxDrift = drift
  }

  // If no drift_pct data, compute from weight vs target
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

/* ------------------------------------------------------------------ */
/*  Component                                                         */
/* ------------------------------------------------------------------ */

export default function ManagePage() {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('rebalance')
  const [portfolios, setPortfolios] = useState<PortfolioWithDrift[]>([])
  const [loading, setLoading] = useState(true)

  const fetchPortfolios = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get<Portfolio[]>('/portfolios')
      const data = Array.isArray(res.data) ? res.data : []
      const withDrift: PortfolioWithDrift[] = data.map((p) => ({
        ...p,
        maxDrift: computeMaxDrift(p),
      }))
      // Sort by drift descending so highest-drift portfolios appear first
      withDrift.sort((a, b) => b.maxDrift - a.maxDrift)
      setPortfolios(withDrift)
    } catch {
      setPortfolios([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchPortfolios()
  }, [fetchPortfolios])

  return (
    <div style={pageStyle}>
      {/* Header */}
      <div style={headerStyle}>
        <div>
          <h1 style={titleStyle}>Portfolio Management</h1>
          <p style={subtitleStyle}>
            Monitor drift, rebalance portfolios, and manage tax-loss harvesting.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <Tabs tabs={manageTabs} activeTab={activeTab} onChange={setActiveTab} />

      {/* Tab Content */}
      <div>
        {/* ---- Rebalance Tab ---- */}
        {activeTab === 'rebalance' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
          >
            {loading ? (
              <div style={gridStyle}>
                {Array.from({ length: 6 }).map((_, i) => (
                  <SkeletonLoader key={i} variant="card" height={180} />
                ))}
              </div>
            ) : portfolios.length === 0 ? (
              <Card>
                <EmptyState
                  icon={Briefcase}
                  title="No portfolios found"
                  description="Create portfolios to monitor drift and rebalance."
                  actionLabel="Go to Portfolios"
                  onAction={() => navigate('/portfolios')}
                />
              </Card>
            ) : (
              <div style={gridStyle}>
                {portfolios.map((portfolio, index) => {
                  const drift = portfolio.maxDrift
                  const driftColor = getDriftColor(drift)
                  const driftVariant = getDriftVariant(drift)
                  const driftLabelText = getDriftLabel(drift)

                  return (
                    <motion.div
                      key={portfolio.id}
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: index * 0.04 }}
                    >
                      <Card>
                        <div style={cardHeaderStyle}>
                          <div>
                            <h3 style={cardTitleStyle}>{portfolio.name}</h3>
                            <div style={cardSubtitleStyle}>
                              {portfolio.client_id ? 'Client portfolio' : 'Model portfolio'}
                            </div>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <p style={cardValueStyle}>
                              {portfolio.total_value
                                ? formatCompactCurrency(portfolio.total_value)
                                : '\u2014'}
                            </p>
                          </div>
                        </div>

                        {/* Drift indicator */}
                        <div style={driftRowStyle}>
                          <span style={driftDotStyle(driftColor)} />
                          <span style={driftLabelStyle}>Max Drift</span>
                          <span style={driftValueStyle(driftColor)}>
                            {formatPercent(drift)}
                          </span>
                        </div>

                        {/* Drift badge */}
                        <div style={{ marginTop: 12 }}>
                          <Badge variant={driftVariant}>
                            {driftLabelText}
                          </Badge>
                        </div>

                        {/* Review button */}
                        <div style={cardFooterStyle}>
                          <Button
                            variant={drift >= 5 ? 'primary' : 'secondary'}
                            size="sm"
                            onClick={() => navigate(`/manage/rebalance/${portfolio.id}`)}
                          >
                            <RefreshCw size={14} strokeWidth={2} />
                            Review
                          </Button>
                        </div>
                      </Card>
                    </motion.div>
                  )
                })}
              </div>
            )}
          </motion.div>
        )}

        {/* ---- Tax Harvesting Tab (Placeholder) ---- */}
        {activeTab === 'tax-harvesting' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
          >
            <Card>
              <div style={placeholderStyle}>
                <div style={{
                  width: 64,
                  height: 64,
                  borderRadius: 16,
                  backgroundColor: 'rgba(255,149,0,0.08)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 20,
                }}>
                  <Scissors size={28} color="#FF9500" strokeWidth={1.5} />
                </div>
                <h3 style={placeholderTitleStyle}>Tax-Loss Harvesting</h3>
                <p style={placeholderDescStyle}>
                  Identify unrealized losses and harvest them to offset capital gains.
                  This feature is coming soon.
                </p>
              </div>
            </Card>
          </motion.div>
        )}

        {/* ---- Cash Management Tab (Placeholder) ---- */}
        {activeTab === 'cash' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
          >
            <Card>
              <div style={placeholderStyle}>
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
                  <DollarSign size={28} color="#34C759" strokeWidth={1.5} />
                </div>
                <h3 style={placeholderTitleStyle}>Cash Management</h3>
                <p style={placeholderDescStyle}>
                  Monitor cash balances, schedule distributions, and optimize liquidity
                  across portfolios. This feature is coming soon.
                </p>
              </div>
            </Card>
          </motion.div>
        )}
      </div>
    </div>
  )
}
