import { useState, useEffect, useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ChevronLeft, Briefcase, DollarSign, BarChart3,
  Layers, Settings2,
} from 'lucide-react'
import { Card } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import { Tabs } from '../components/ui/Tabs'
import { Breadcrumbs } from '../components/ui/Breadcrumbs'
import { SkeletonLoader } from '../components/ui/SkeletonLoader'
import { EmptyState } from '../components/ui/EmptyState'
import { Button } from '../components/ui/Button'
import { DonutChart } from '../components/charts/DonutChart'
import { AllocationBar } from '../components/charts/AllocationBar'
import { HoldingsTable } from '../components/charts/HoldingsTable'
import { AllocationTable } from '../components/charts/AllocationTable'
import api from '../utils/api'
import {
  formatCurrency,
  formatCompactCurrency,
  formatPercent,
  ASSET_CLASS_LABELS,
  ASSET_CLASS_COLORS,
} from '../utils/format'
import type { Portfolio, Holding, PortfolioType, RiskProfile } from '../types'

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

const summaryGridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(4, 1fr)',
  gap: 16,
}

const summaryIconWrapperStyle: React.CSSProperties = {
  width: 40,
  height: 40,
  borderRadius: 12,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  marginBottom: 12,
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

const tabContentStyle: React.CSSProperties = {
  marginTop: 24,
}

const allocationLayoutStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '280px 1fr',
  gap: 32,
  alignItems: 'start',
}

const overviewSectionStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 20,
}

const sectionTitleStyle: React.CSSProperties = {
  fontSize: 15,
  fontWeight: 600,
  color: 'var(--text-primary)',
  margin: '0 0 12px',
  letterSpacing: '-0.01em',
}

const factorRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '8px 0',
  borderBottom: '0.5px solid var(--border, rgba(0,0,0,0.06))',
}

const factorLabelStyle: React.CSSProperties = {
  fontSize: 14,
  fontWeight: 500,
  color: 'var(--text-primary)',
  textTransform: 'capitalize',
}

const factorValueStyle: React.CSSProperties = {
  fontSize: 14,
  fontWeight: 600,
  color: 'var(--accent, #0071e3)',
  fontVariantNumeric: 'tabular-nums',
}

const factorBarTrackStyle: React.CSSProperties = {
  width: 120,
  height: 6,
  borderRadius: 3,
  backgroundColor: 'var(--divider, #f0f0f0)',
  overflow: 'hidden',
  marginLeft: 12,
}

const restrictionBadgeStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  padding: '6px 14px',
  borderRadius: 980,
  fontSize: 13,
  fontWeight: 500,
  backgroundColor: 'rgba(255,59,48,0.08)',
  color: '#FF3B30',
  marginRight: 8,
  marginBottom: 8,
}

const portfolioTypeLabels: Record<PortfolioType, string> = {
  current: 'Current',
  proposed: 'Proposed',
  model: 'Model',
}

const portfolioTypeVariants: Record<PortfolioType, 'info' | 'warning' | 'default'> = {
  current: 'info',
  proposed: 'warning',
  model: 'default',
}

const statusVariants: Record<string, 'success' | 'default' | 'destructive'> = {
  active: 'success',
  draft: 'default',
  archived: 'destructive',
}

const riskProfileLabels: Record<RiskProfile, string> = {
  conservative: 'Conservative',
  moderate_conservative: 'Mod. Conservative',
  moderate: 'Moderate',
  moderate_aggressive: 'Mod. Aggressive',
  aggressive: 'Aggressive',
}

const portfolioTabs = [
  { key: 'holdings', label: 'Holdings' },
  { key: 'allocation', label: 'Allocation' },
  { key: 'overview', label: 'Overview' },
]

function buildDonutData(holdings: Holding[]) {
  const map: Record<string, number> = {}
  for (const h of holdings) {
    const ac = h.asset_class || 'other'
    map[ac] = (map[ac] || 0) + h.market_value
  }
  return Object.entries(map)
    .map(([name, value]) => ({
      name: ASSET_CLASS_LABELS[name] || name,
      value,
      color: ASSET_CLASS_COLORS[name] || ASSET_CLASS_COLORS.other,
    }))
    .sort((a, b) => b.value - a.value)
}

function buildAllocationBarData(holdings: Holding[]) {
  const map: Record<string, number> = {}
  for (const h of holdings) {
    const ac = h.asset_class || 'other'
    map[ac] = (map[ac] || 0) + h.market_value
  }
  const total = Object.values(map).reduce((s, v) => s + v, 0)
  if (total === 0) return []
  return Object.entries(map)
    .map(([asset_class, value]) => ({
      asset_class,
      weight: (value / total) * 100,
    }))
    .sort((a, b) => b.weight - a.weight)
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

export default function PortfolioDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [portfolio, setPortfolio] = useState<Portfolio | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('holdings')

  useEffect(() => {
    if (!id) return
    let cancelled = false

    async function fetchData() {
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

    fetchData()
    return () => { cancelled = true }
  }, [id])

  const holdings = useMemo(() => portfolio?.holdings || [], [portfolio])
  const donutData = useMemo(() => buildDonutData(holdings), [holdings])
  const allocationBarData = useMemo(() => buildAllocationBarData(holdings), [holdings])
  const allocationTableData = useMemo(() => buildAllocationTableData(holdings), [holdings])

  if (loading) {
    return (
      <div style={pageStyle}>
        <SkeletonLoader variant="text" width="30%" height={16} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <SkeletonLoader variant="text" width="50%" height={28} />
          <SkeletonLoader variant="text" width="25%" height={14} />
        </div>
        <div style={summaryGridStyle}>
          <SkeletonLoader variant="card" height={120} />
          <SkeletonLoader variant="card" height={120} />
          <SkeletonLoader variant="card" height={120} />
          <SkeletonLoader variant="card" height={120} />
        </div>
        <SkeletonLoader variant="text" width="100%" height={44} />
        <SkeletonLoader variant="card" height={300} />
      </div>
    )
  }

  if (!portfolio) {
    return (
      <div style={pageStyle}>
        <EmptyState
          icon={Briefcase}
          title="Portfolio not found"
          description="The portfolio you're looking for doesn't exist or has been removed."
          actionLabel="Back to Portfolios"
          onAction={() => navigate('/portfolios')}
        />
      </div>
    )
  }

  const totalValue = portfolio.total_value || 0
  const cashBalance = portfolio.cash_balance || 0
  const holdingsCount = holdings.length
  const benchmark = portfolio.benchmark || 'N/A'

  return (
    <div style={pageStyle}>
      {/* Breadcrumbs & Back */}
      <div style={backRowStyle}>
        <button style={backButtonStyle} onClick={() => navigate('/portfolios')}>
          <ChevronLeft size={18} strokeWidth={2} />
          Portfolios
        </button>
        <Breadcrumbs
          items={[
            { label: 'Dashboard', href: '/' },
            { label: 'Portfolios', href: '/portfolios' },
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
            <Badge variant={portfolioTypeVariants[portfolio.portfolio_type]}>
              {portfolioTypeLabels[portfolio.portfolio_type]}
            </Badge>
            <Badge variant={statusVariants[portfolio.status] || 'default'}>
              {portfolio.status.charAt(0).toUpperCase() + portfolio.status.slice(1)}
            </Badge>
            {portfolio.risk_profile && (
              <Badge variant="default">
                {riskProfileLabels[portfolio.risk_profile]}
              </Badge>
            )}
          </div>
        </div>
        <Button variant="secondary" size="md" onClick={() => navigate(`/portfolios/${id}`)}>
          <Settings2 size={16} strokeWidth={2} />
          Edit
        </Button>
      </motion.div>

      {/* Summary Cards */}
      <div style={summaryGridStyle}>
        <Card>
          <div style={{ ...summaryIconWrapperStyle, backgroundColor: 'rgba(0,113,227,0.08)' }}>
            <DollarSign size={20} color="#0071e3" strokeWidth={1.5} />
          </div>
          <div style={summaryLabelStyle}>Total Value</div>
          <div style={summaryValueStyle}>
            {totalValue > 0 ? formatCompactCurrency(totalValue) : '\u2014'}
          </div>
        </Card>
        <Card>
          <div style={{ ...summaryIconWrapperStyle, backgroundColor: 'rgba(52,199,89,0.08)' }}>
            <DollarSign size={20} color="#34C759" strokeWidth={1.5} />
          </div>
          <div style={summaryLabelStyle}>Cash Balance</div>
          <div style={summaryValueStyle}>
            {formatCurrency(cashBalance)}
          </div>
        </Card>
        <Card>
          <div style={{ ...summaryIconWrapperStyle, backgroundColor: 'rgba(88,86,214,0.08)' }}>
            <Layers size={20} color="#5856D6" strokeWidth={1.5} />
          </div>
          <div style={summaryLabelStyle}>Holdings</div>
          <div style={summaryValueStyle}>{holdingsCount}</div>
        </Card>
        <Card>
          <div style={{ ...summaryIconWrapperStyle, backgroundColor: 'rgba(255,149,0,0.08)' }}>
            <BarChart3 size={20} color="#FF9500" strokeWidth={1.5} />
          </div>
          <div style={summaryLabelStyle}>Benchmark</div>
          <div style={{ ...summaryValueStyle, fontSize: 17 }}>{benchmark}</div>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs tabs={portfolioTabs} activeTab={activeTab} onChange={setActiveTab} />

      <div style={tabContentStyle}>
        {/* Holdings Tab */}
        {activeTab === 'holdings' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
          >
            {holdings.length === 0 ? (
              <Card>
                <EmptyState
                  icon={Layers}
                  title="No holdings"
                  description="This portfolio doesn't have any holdings yet."
                />
              </Card>
            ) : (
              <HoldingsTable holdings={holdings} />
            )}
          </motion.div>
        )}

        {/* Allocation Tab */}
        {activeTab === 'allocation' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
          >
            {holdings.length === 0 ? (
              <Card>
                <EmptyState
                  icon={BarChart3}
                  title="No allocation data"
                  description="Add holdings to view allocation breakdown."
                />
              </Card>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                <Card>
                  <div style={allocationLayoutStyle}>
                    <DonutChart
                      data={donutData}
                      total={totalValue}
                      size={240}
                      showLabels
                    />
                    <div>
                      <h3 style={sectionTitleStyle}>Asset Allocation</h3>
                      <AllocationBar data={allocationBarData} height={28} />
                    </div>
                  </div>
                </Card>
                <Card>
                  <h3 style={sectionTitleStyle}>Allocation Detail</h3>
                  <AllocationTable data={allocationTableData} />
                </Card>
              </div>
            )}
          </motion.div>
        )}

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <motion.div
            style={overviewSectionStyle}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
          >
            {/* Factor Tilts */}
            <Card>
              <h3 style={sectionTitleStyle}>Factor Tilts</h3>
              {portfolio.factor_tilts && Object.keys(portfolio.factor_tilts).length > 0 ? (
                <div>
                  {Object.entries(portfolio.factor_tilts).map(([factor, weight]) => (
                    <div key={factor} style={factorRowStyle}>
                      <span style={factorLabelStyle}>
                        {factor.replace(/_/g, ' ')}
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center' }}>
                        <span style={factorValueStyle}>{formatPercent(weight as number)}</span>
                        <div style={factorBarTrackStyle}>
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${Math.min(100, Math.abs(weight as number) * 10)}%` }}
                            transition={{ duration: 0.6, ease: 'easeOut' }}
                            style={{
                              height: '100%',
                              borderRadius: 3,
                              backgroundColor: 'var(--accent, #0071e3)',
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ fontSize: 14, color: 'var(--text-tertiary, #86868b)', margin: 0, fontStyle: 'italic' }}>
                  No factor tilts configured.
                </p>
              )}
            </Card>

            {/* Restrictions */}
            <Card>
              <h3 style={sectionTitleStyle}>Restrictions</h3>
              {portfolio.restrictions && Object.keys(portfolio.restrictions).length > 0 ? (
                (() => {
                  const excTickers: string[] = Array.isArray(portfolio.restrictions.excluded_tickers)
                    ? (portfolio.restrictions.excluded_tickers as string[])
                    : []
                  const excSectors: string[] = Array.isArray(portfolio.restrictions.excluded_sectors)
                    ? (portfolio.restrictions.excluded_sectors as string[])
                    : []
                  return (
                    <div>
                      {excTickers.length > 0 && (
                        <div style={{ marginBottom: 16 }}>
                          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                            Excluded Tickers
                          </div>
                          <div style={{ display: 'flex', flexWrap: 'wrap' }}>
                            {excTickers.map((ticker) => (
                              <span key={ticker} style={restrictionBadgeStyle}>
                                {ticker}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      {excSectors.length > 0 && (
                        <div style={{ marginBottom: 16 }}>
                          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                            Excluded Sectors
                          </div>
                          <div style={{ display: 'flex', flexWrap: 'wrap' }}>
                            {excSectors.map((sector) => (
                              <span key={sector} style={restrictionBadgeStyle}>
                                {sector}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      {excTickers.length === 0 && excSectors.length === 0 && (
                        <p style={{ fontSize: 14, color: 'var(--text-tertiary, #86868b)', margin: 0, fontStyle: 'italic' }}>
                          Custom restrictions applied.
                        </p>
                      )}
                    </div>
                  )
                })()
              ) : (
                <p style={{ fontSize: 14, color: 'var(--text-tertiary, #86868b)', margin: 0, fontStyle: 'italic' }}>
                  No restrictions configured.
                </p>
              )}
            </Card>

            {/* Benchmark Info */}
            <Card>
              <h3 style={sectionTitleStyle}>Benchmark</h3>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  backgroundColor: 'rgba(255,149,0,0.08)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  <BarChart3 size={20} color="#FF9500" strokeWidth={1.5} />
                </div>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>
                    {portfolio.benchmark || 'No benchmark set'}
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                    Portfolio benchmark index
                  </div>
                </div>
              </div>
            </Card>
          </motion.div>
        )}
      </div>
    </div>
  )
}
