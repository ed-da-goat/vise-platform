import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Plus, Briefcase } from 'lucide-react'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { SearchBar } from '../components/ui/SearchBar'
import { EmptyState } from '../components/ui/EmptyState'
import { SkeletonLoader } from '../components/ui/SkeletonLoader'
import { AllocationBar } from '../components/charts/AllocationBar'
import api from '../utils/api'
import { formatCompactCurrency } from '../utils/format'
import type { Portfolio, PortfolioType, RiskProfile, AssetClass } from '../types'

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

const searchWrapperStyle: React.CSSProperties = {
  maxWidth: 320,
}

const gridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(360, 1fr))',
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

const badgesRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  marginBottom: 12,
}

const filterRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  flexWrap: 'wrap',
}

const filterBadgeStyle = (isActive: boolean): React.CSSProperties => ({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  height: 32,
  padding: '0 14px',
  borderRadius: 980,
  fontSize: 13,
  fontWeight: 500,
  cursor: 'pointer',
  border: '1px solid',
  borderColor: isActive ? 'var(--accent, #0071e3)' : 'var(--border, rgba(0,0,0,0.08))',
  backgroundColor: isActive ? 'rgba(0,113,227,0.08)' : 'transparent',
  color: isActive ? 'var(--accent, #0071e3)' : 'var(--text-secondary, #6e6e73)',
  transition: 'all 200ms ease',
  userSelect: 'none',
  letterSpacing: '-0.01em',
  fontFamily: 'inherit',
  background: isActive ? 'rgba(0,113,227,0.08)' : 'transparent',
})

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

const riskProfileVariants: Record<RiskProfile, 'success' | 'info' | 'default' | 'warning' | 'destructive'> = {
  conservative: 'success',
  moderate_conservative: 'success',
  moderate: 'info',
  moderate_aggressive: 'warning',
  aggressive: 'destructive',
}

const typeFilters: { value: PortfolioType | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'current', label: 'Current' },
  { value: 'proposed', label: 'Proposed' },
  { value: 'model', label: 'Model' },
]

function buildAllocationFromHoldings(holdings: Portfolio['holdings']): { asset_class: string; weight: number }[] {
  if (!holdings || holdings.length === 0) return []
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

export default function PortfoliosPage() {
  const navigate = useNavigate()
  const [portfolios, setPortfolios] = useState<Portfolio[]>([])
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<PortfolioType | 'all'>('all')
  const [loading, setLoading] = useState(true)

  const fetchPortfolios = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get<Portfolio[]>('/portfolios')
      const data = Array.isArray(res.data) ? res.data : []
      setPortfolios(data)
    } catch {
      setPortfolios([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchPortfolios()
  }, [fetchPortfolios])

  const filtered = portfolios.filter((p) => {
    if (typeFilter !== 'all' && p.portfolio_type !== typeFilter) return false
    if (search) {
      const q = search.toLowerCase()
      if (!p.name.toLowerCase().includes(q)) return false
    }
    return true
  })

  return (
    <div style={pageStyle}>
      {/* Header */}
      <div style={headerStyle}>
        <h1 style={titleStyle}>Portfolios</h1>
        <Button variant="primary" size="md" onClick={() => navigate('/portfolios/new')}>
          <Plus size={18} strokeWidth={2} />
          New Portfolio
        </Button>
      </div>

      {/* Search */}
      <div style={searchWrapperStyle}>
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search portfolios..."
        />
      </div>

      {/* Type Filters */}
      <div style={filterRowStyle}>
        {typeFilters.map((f) => (
          <motion.button
            key={f.value}
            type="button"
            style={filterBadgeStyle(typeFilter === f.value)}
            onClick={() => setTypeFilter(f.value)}
            whileTap={{ scale: 0.96 }}
          >
            {f.label}
          </motion.button>
        ))}
      </div>

      {/* Content */}
      {loading ? (
        <div style={gridStyle}>
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonLoader key={i} variant="card" height={200} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={Briefcase}
            title="No portfolios found"
            description={
              search || typeFilter !== 'all'
                ? 'Try adjusting your search or filters.'
                : 'Get started by creating your first portfolio.'
            }
            actionLabel={!search && typeFilter === 'all' ? 'New Portfolio' : undefined}
            onAction={!search && typeFilter === 'all' ? () => navigate('/portfolios/new') : undefined}
          />
        </Card>
      ) : (
        <div style={gridStyle}>
          {filtered.map((portfolio, index) => {
            const allocation = buildAllocationFromHoldings(portfolio.holdings)
            return (
              <motion.div
                key={portfolio.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: index * 0.04 }}
              >
                <Card hoverable onClick={() => navigate(`/portfolios/${portfolio.id}`)}>
                  <div style={cardHeaderStyle}>
                    <div>
                      <h3 style={cardTitleStyle}>{portfolio.name}</h3>
                      {portfolio.client_id && (
                        <div style={cardSubtitleStyle}>Client portfolio</div>
                      )}
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <p style={cardValueStyle}>
                        {portfolio.total_value
                          ? formatCompactCurrency(portfolio.total_value)
                          : '\u2014'}
                      </p>
                    </div>
                  </div>

                  <div style={badgesRowStyle}>
                    <Badge variant={portfolioTypeVariants[portfolio.portfolio_type]}>
                      {portfolioTypeLabels[portfolio.portfolio_type]}
                    </Badge>
                    <Badge variant={statusVariants[portfolio.status] || 'default'}>
                      {portfolio.status.charAt(0).toUpperCase() + portfolio.status.slice(1)}
                    </Badge>
                    {portfolio.risk_profile && (
                      <Badge variant={riskProfileVariants[portfolio.risk_profile]}>
                        {riskProfileLabels[portfolio.risk_profile]}
                      </Badge>
                    )}
                  </div>

                  {allocation.length > 0 && (
                    <AllocationBar data={allocation} height={20} />
                  )}
                </Card>
              </motion.div>
            )
          })}
        </div>
      )}
    </div>
  )
}
