import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ChevronLeft, Search, TrendingUp, DollarSign,
  Shield, PieChart, Globe, BarChart3, Layers,
  Lightbulb,
} from 'lucide-react'
import { Card } from '../components/ui/Card'
import { Breadcrumbs } from '../components/ui/Breadcrumbs'
import { SkeletonLoader } from '../components/ui/SkeletonLoader'
import { EmptyState } from '../components/ui/EmptyState'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { DonutChart } from '../components/charts/DonutChart'
import { AllocationBar } from '../components/charts/AllocationBar'
import { ScoreGauge } from '../components/charts/ScoreGauge'
import api from '../utils/api'
import {
  formatCurrency,
  formatPercent,
  ASSET_CLASS_LABELS,
  ASSET_CLASS_COLORS,
} from '../utils/format'
import type { Portfolio, PortfolioXRay } from '../types'

/* ------------------------------------------------------------------ */
/*  Style constants                                                    */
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
  gap: 6,
}

const nameStyle: React.CSSProperties = {
  fontSize: 28,
  fontWeight: 700,
  letterSpacing: '-0.03em',
  color: 'var(--text-primary)',
  margin: 0,
}

const subtitleStyle: React.CSSProperties = {
  fontSize: 15,
  fontWeight: 400,
  color: 'var(--text-secondary, #6e6e73)',
  letterSpacing: '-0.01em',
}

const scoreCardStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 32,
}

const gridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(2, 1fr)',
  gap: 20,
}

const sectionTitleStyle: React.CSSProperties = {
  fontSize: 15,
  fontWeight: 600,
  color: 'var(--text-primary)',
  margin: '0 0 16px',
  letterSpacing: '-0.01em',
  display: 'flex',
  alignItems: 'center',
  gap: 8,
}

const metricRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '10px 0',
  borderBottom: '0.5px solid var(--border, rgba(0,0,0,0.06))',
}

const metricLabelStyle: React.CSSProperties = {
  fontSize: 14,
  fontWeight: 500,
  color: 'var(--text-primary)',
}

const metricValueStyle: React.CSSProperties = {
  fontSize: 14,
  fontWeight: 600,
  color: 'var(--text-primary)',
  fontVariantNumeric: 'tabular-nums',
}

const barTrackStyle: React.CSSProperties = {
  width: '100%',
  height: 8,
  borderRadius: 4,
  backgroundColor: 'var(--divider, #f0f0f0)',
  overflow: 'hidden',
}

const talkingPointsListStyle: React.CSSProperties = {
  listStyle: 'none',
  margin: 0,
  padding: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
}

const talkingPointStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'flex-start',
  gap: 12,
  padding: '12px 16px',
  borderRadius: 12,
  backgroundColor: 'var(--bg-secondary, #f5f5f7)',
  fontSize: 14,
  fontWeight: 400,
  color: 'var(--text-primary)',
  lineHeight: 1.5,
  letterSpacing: '-0.01em',
}

const bulletStyle: React.CSSProperties = {
  width: 6,
  height: 6,
  borderRadius: '50%',
  backgroundColor: 'var(--accent, #0071e3)',
  flexShrink: 0,
  marginTop: 7,
}

/* ------------------------------------------------------------------ */
/*  Sector & Geographic Colors                                         */
/* ------------------------------------------------------------------ */

const SECTOR_COLORS: Record<string, string> = {
  technology: '#0071e3',
  healthcare: '#34C759',
  financials: '#5856D6',
  consumer_discretionary: '#FF9500',
  consumer_staples: '#AF52DE',
  industrials: '#86868b',
  energy: '#FF6B35',
  utilities: '#5AC8FA',
  real_estate: '#FF2D55',
  materials: '#A2845E',
  communication_services: '#30B0C7',
}

const GEO_COLORS: Record<string, string> = {
  us: '#0071e3',
  international: '#5856D6',
  emerging: '#FF9500',
}

/* ------------------------------------------------------------------ */
/*  Helper: horizontal bar row for geographic / factor                  */
/* ------------------------------------------------------------------ */

function HorizontalBarRow({
  label,
  value,
  maxValue,
  color,
  delay = 0,
}: {
  label: string
  value: number
  maxValue: number
  color: string
  delay?: number
}) {
  const pct = maxValue > 0 ? (value / maxValue) * 100 : 0
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
        <span style={metricLabelStyle}>{label}</span>
        <span style={{ ...metricValueStyle, color }}>{formatPercent(value)}</span>
      </div>
      <div style={barTrackStyle}>
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(100, pct)}%` }}
          transition={{ duration: 0.7, delay, ease: [0.25, 0.46, 0.45, 0.94] }}
          style={{
            height: '100%',
            borderRadius: 4,
            backgroundColor: color,
          }}
        />
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export default function XRayPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [portfolio, setPortfolio] = useState<Portfolio | null>(null)
  const [xray, setXray] = useState<PortfolioXRay | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!id) return
    let cancelled = false

    async function fetchData() {
      setLoading(true)
      try {
        const [pRes, xRes] = await Promise.all([
          api.get<Portfolio>(`/portfolios/${id}`),
          api.get<PortfolioXRay>(`/portfolios/${id}/xray`),
        ])
        if (!cancelled) {
          setPortfolio(pRes.data)
          setXray(xRes.data)
        }
      } catch {
        if (!cancelled) {
          setPortfolio(null)
          setXray(null)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchData()
    return () => { cancelled = true }
  }, [id])

  /* ---------- Loading ---------- */
  if (loading) {
    return (
      <div style={pageStyle}>
        <SkeletonLoader variant="text" width="30%" height={16} />
        <SkeletonLoader variant="text" width="50%" height={28} />
        <SkeletonLoader variant="card" height={200} />
        <div style={gridStyle}>
          <SkeletonLoader variant="card" height={260} />
          <SkeletonLoader variant="card" height={260} />
          <SkeletonLoader variant="card" height={260} />
          <SkeletonLoader variant="card" height={260} />
        </div>
        <SkeletonLoader variant="card" height={180} />
      </div>
    )
  }

  /* ---------- Empty / Error ---------- */
  if (!portfolio || !xray) {
    return (
      <div style={pageStyle}>
        <EmptyState
          icon={Search}
          title="X-Ray not available"
          description="We couldn't load the portfolio analysis. The portfolio may not exist or an X-Ray hasn't been generated yet."
          actionLabel="Back to Portfolios"
          onAction={() => navigate('/portfolios')}
        />
      </div>
    )
  }

  /* ---------- Derived data ---------- */
  const assetClassDonut = Object.entries(xray.asset_class_breakdown)
    .map(([name, value]) => ({
      name: ASSET_CLASS_LABELS[name] || name.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
      value,
      color: ASSET_CLASS_COLORS[name] || ASSET_CLASS_COLORS.other,
    }))
    .sort((a, b) => b.value - a.value)

  const assetClassBarData = Object.entries(xray.asset_class_breakdown)
    .map(([asset_class, weight]) => ({ asset_class, weight }))
    .sort((a, b) => b.weight - a.weight)

  const sectorDonut = Object.entries(xray.sector_breakdown)
    .map(([name, value]) => {
      const key = name.toLowerCase().replace(/\s+/g, '_')
      return {
        name: name.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
        value,
        color: SECTOR_COLORS[key] || '#86868b',
      }
    })
    .sort((a, b) => b.value - a.value)

  const geoEntries = Object.entries(xray.geographic_breakdown)
    .sort((a, b) => b[1] - a[1])
  const maxGeo = Math.max(...geoEntries.map(([, v]) => v), 1)

  const factorEntries = Object.entries(xray.factor_exposure)
    .sort((a, b) => b[1] - a[1])
  const maxFactor = Math.max(...factorEntries.map(([, v]) => Math.abs(v)), 1)

  const feeAnalysis = xray.fee_analysis as {
    weighted_avg_expense_ratio?: number
    total_annual_cost?: number
    ten_year_fee_drag?: number
  }

  const taxEfficiency = xray.tax_efficiency as {
    unrealized_gains?: number
    unrealized_losses?: number
    tax_efficiency_score?: number
  }

  const concentration = xray.concentration_risk as {
    top_5_pct?: number
    herfindahl_index?: number
    largest_holding?: string
    largest_holding_pct?: number
  }

  const incomeAnalysis = xray.income_analysis as {
    estimated_yield?: number
    annual_income?: number
  }

  return (
    <div style={pageStyle}>
      {/* Breadcrumbs & Back */}
      <div style={backRowStyle}>
        <button style={backButtonStyle} onClick={() => navigate(`/portfolios/${id}`)}>
          <ChevronLeft size={18} strokeWidth={2} />
          Portfolio
        </button>
        <Breadcrumbs
          items={[
            { label: 'Dashboard', href: '/' },
            { label: 'Portfolios', href: '/portfolios' },
            { label: portfolio.name, href: `/portfolios/${id}` },
            { label: 'X-Ray' },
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
          <h1 style={nameStyle}>Portfolio X-Ray</h1>
          <span style={subtitleStyle}>{portfolio.name}</span>
        </div>
        <Button variant="secondary" size="sm" onClick={() => navigate(`/comparisons/new?portfolio=${id}`)}>
          <BarChart3 size={16} strokeWidth={2} />
          Compare
        </Button>
      </motion.div>

      {/* Overall Score */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
      >
        <Card>
          <div style={scoreCardStyle}>
            <ScoreGauge score={xray.overall_score} label="Overall Score" size={200} />
            <div style={{ marginTop: 16, display: 'flex', gap: 8, alignItems: 'center' }}>
              <Badge variant={xray.overall_score >= 70 ? 'success' : xray.overall_score >= 40 ? 'warning' : 'destructive'}>
                {xray.overall_score >= 70 ? 'Strong' : xray.overall_score >= 40 ? 'Moderate' : 'Needs Attention'}
              </Badge>
              <span style={{ fontSize: 13, color: 'var(--text-secondary, #6e6e73)' }}>
                Analyzed {new Date(xray.analyzed_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
              </span>
            </div>
          </div>
        </Card>
      </motion.div>

      {/* 2-column analysis grid */}
      <div style={gridStyle}>
        {/* 1. Asset Class Breakdown */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.15 }}
        >
          <Card>
            <div style={sectionTitleStyle}>
              <PieChart size={16} color="var(--accent, #0071e3)" strokeWidth={2} />
              Asset Class Breakdown
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20 }}>
              <DonutChart data={assetClassDonut} size={200} showLabels />
              <div style={{ width: '100%' }}>
                <AllocationBar data={assetClassBarData} height={24} />
              </div>
            </div>
          </Card>
        </motion.div>

        {/* 2. Sector Exposure */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
        >
          <Card>
            <div style={sectionTitleStyle}>
              <Layers size={16} color="#5856D6" strokeWidth={2} />
              Sector Exposure
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <DonutChart data={sectorDonut} size={200} showLabels />
            </div>
          </Card>
        </motion.div>

        {/* 3. Geographic Exposure */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.25 }}
        >
          <Card>
            <div style={sectionTitleStyle}>
              <Globe size={16} color="#34C759" strokeWidth={2} />
              Geographic Exposure
            </div>
            {geoEntries.map(([region, value], i) => {
              const key = region.toLowerCase().replace(/\s+/g, '_')
              const color = GEO_COLORS[key] || '#86868b'
              return (
                <HorizontalBarRow
                  key={region}
                  label={region.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
                  value={value}
                  maxValue={maxGeo}
                  color={color}
                  delay={i * 0.05}
                />
              )
            })}
            {geoEntries.length === 0 && (
              <span style={{ fontSize: 14, color: 'var(--text-tertiary, #86868b)', fontStyle: 'italic' }}>
                No geographic data available.
              </span>
            )}
          </Card>
        </motion.div>

        {/* 4. Factor Exposure */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.3 }}
        >
          <Card>
            <div style={sectionTitleStyle}>
              <TrendingUp size={16} color="#FF9500" strokeWidth={2} />
              Factor Exposure
            </div>
            {factorEntries.map(([factor, value], i) => (
              <HorizontalBarRow
                key={factor}
                label={factor.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
                value={value}
                maxValue={maxFactor}
                color="#FF9500"
                delay={i * 0.05}
              />
            ))}
            {factorEntries.length === 0 && (
              <span style={{ fontSize: 14, color: 'var(--text-tertiary, #86868b)', fontStyle: 'italic' }}>
                No factor exposure data available.
              </span>
            )}
          </Card>
        </motion.div>

        {/* 5. Fee Analysis */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.35 }}
        >
          <Card>
            <div style={sectionTitleStyle}>
              <DollarSign size={16} color="#FF3B30" strokeWidth={2} />
              Fee Analysis
            </div>
            <div style={metricRowStyle}>
              <span style={metricLabelStyle}>Weighted Avg Expense Ratio</span>
              <span style={metricValueStyle}>
                {feeAnalysis.weighted_avg_expense_ratio != null
                  ? formatPercent(feeAnalysis.weighted_avg_expense_ratio, 2)
                  : '\u2014'}
              </span>
            </div>
            <div style={metricRowStyle}>
              <span style={metricLabelStyle}>Total Annual Cost</span>
              <span style={metricValueStyle}>
                {feeAnalysis.total_annual_cost != null
                  ? formatCurrency(feeAnalysis.total_annual_cost)
                  : '\u2014'}
              </span>
            </div>
            <div style={{ ...metricRowStyle, borderBottom: 'none' }}>
              <span style={metricLabelStyle}>10-Year Fee Drag</span>
              <span style={{ ...metricValueStyle, color: '#FF3B30' }}>
                {feeAnalysis.ten_year_fee_drag != null
                  ? formatCurrency(feeAnalysis.ten_year_fee_drag)
                  : '\u2014'}
              </span>
            </div>
          </Card>
        </motion.div>

        {/* 6. Tax Efficiency */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.4 }}
        >
          <Card>
            <div style={sectionTitleStyle}>
              <Shield size={16} color="#34C759" strokeWidth={2} />
              Tax Efficiency
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 24, marginBottom: 16 }}>
              <ScoreGauge
                score={typeof taxEfficiency.tax_efficiency_score === 'number' ? taxEfficiency.tax_efficiency_score : 0}
                label="Tax Score"
                size={120}
              />
              <div style={{ flex: 1 }}>
                <div style={metricRowStyle}>
                  <span style={metricLabelStyle}>Unrealized Gains</span>
                  <span style={{ ...metricValueStyle, color: '#34C759' }}>
                    {taxEfficiency.unrealized_gains != null
                      ? formatCurrency(taxEfficiency.unrealized_gains)
                      : '\u2014'}
                  </span>
                </div>
                <div style={{ ...metricRowStyle, borderBottom: 'none' }}>
                  <span style={metricLabelStyle}>Unrealized Losses</span>
                  <span style={{ ...metricValueStyle, color: '#FF3B30' }}>
                    {taxEfficiency.unrealized_losses != null
                      ? formatCurrency(taxEfficiency.unrealized_losses)
                      : '\u2014'}
                  </span>
                </div>
              </div>
            </div>
          </Card>
        </motion.div>

        {/* 7. Concentration Risk */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.45 }}
        >
          <Card>
            <div style={sectionTitleStyle}>
              <BarChart3 size={16} color="#FF2D55" strokeWidth={2} />
              Concentration Risk
            </div>
            <div style={metricRowStyle}>
              <span style={metricLabelStyle}>Top 5 Holdings</span>
              <span style={metricValueStyle}>
                {concentration.top_5_pct != null
                  ? formatPercent(concentration.top_5_pct)
                  : '\u2014'}
              </span>
            </div>
            <div style={metricRowStyle}>
              <span style={metricLabelStyle}>Herfindahl Index</span>
              <span style={metricValueStyle}>
                {concentration.herfindahl_index != null
                  ? concentration.herfindahl_index.toFixed(4)
                  : '\u2014'}
              </span>
            </div>
            <div style={{ ...metricRowStyle, borderBottom: 'none' }}>
              <span style={metricLabelStyle}>Largest Holding</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ ...metricValueStyle, fontWeight: 700 }}>
                  {concentration.largest_holding || '\u2014'}
                </span>
                {concentration.largest_holding_pct != null && (
                  <Badge variant={concentration.largest_holding_pct > 15 ? 'warning' : 'default'}>
                    {formatPercent(concentration.largest_holding_pct)}
                  </Badge>
                )}
              </div>
            </div>
          </Card>
        </motion.div>

        {/* 8. Income Analysis */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.5 }}
        >
          <Card>
            <div style={sectionTitleStyle}>
              <DollarSign size={16} color="#30D158" strokeWidth={2} />
              Income Analysis
            </div>
            <div style={metricRowStyle}>
              <span style={metricLabelStyle}>Estimated Yield</span>
              <span style={{ ...metricValueStyle, color: '#30D158' }}>
                {incomeAnalysis.estimated_yield != null
                  ? formatPercent(incomeAnalysis.estimated_yield, 2)
                  : '\u2014'}
              </span>
            </div>
            <div style={{ ...metricRowStyle, borderBottom: 'none' }}>
              <span style={metricLabelStyle}>Annual Income</span>
              <span style={metricValueStyle}>
                {incomeAnalysis.annual_income != null
                  ? formatCurrency(incomeAnalysis.annual_income)
                  : '\u2014'}
              </span>
            </div>
          </Card>
        </motion.div>
      </div>

      {/* Talking Points */}
      {xray.talking_points && xray.talking_points.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.55 }}
        >
          <Card>
            <div style={sectionTitleStyle}>
              <Lightbulb size={16} color="#FF9500" strokeWidth={2} />
              Advisor Talking Points
            </div>
            <ul style={talkingPointsListStyle}>
              {xray.talking_points.map((point, i) => (
                <motion.li
                  key={i}
                  style={talkingPointStyle}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: 0.6 + i * 0.06 }}
                >
                  <div style={bulletStyle} />
                  <span>{point}</span>
                </motion.li>
              ))}
            </ul>
          </Card>
        </motion.div>
      )}
    </div>
  )
}
