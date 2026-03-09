import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  GitCompareArrows, Plus, ArrowRight, ArrowUpRight,
  ArrowDownRight, Eye, FileText, ChevronLeft,
} from 'lucide-react'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Select } from '../components/ui/Select'
import { Breadcrumbs } from '../components/ui/Breadcrumbs'
import { SkeletonLoader } from '../components/ui/SkeletonLoader'
import { EmptyState } from '../components/ui/EmptyState'
import { Modal } from '../components/ui/Modal'
import { Tabs } from '../components/ui/Tabs'
import { ComparisonBar } from '../components/charts/ComparisonBar'
import { AllocationBar } from '../components/charts/AllocationBar'
import api from '../utils/api'
import { formatDate, ASSET_CLASS_LABELS } from '../utils/format'
import type { Comparison, Client, Portfolio } from '../types'

/* ------------------------------------------------------------------ */
/*  Style constants                                                    */
/* ------------------------------------------------------------------ */

const pageStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 24,
}

const headerStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
}

const headerLeftStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 4,
}

const titleStyle: React.CSSProperties = {
  fontSize: 28,
  fontWeight: 700,
  letterSpacing: '-0.03em',
  color: 'var(--text-primary)',
  margin: 0,
}

const subtitleStyle: React.CSSProperties = {
  fontSize: 15,
  color: 'var(--text-secondary, #6e6e73)',
  letterSpacing: '-0.01em',
}

const tableWrapperStyle: React.CSSProperties = {
  overflowX: 'auto',
  borderRadius: 'var(--radius-md, 12px)',
  border: '0.5px solid var(--border, rgba(0,0,0,0.08))',
}

const tableStyle: React.CSSProperties = {
  width: '100%',
  borderCollapse: 'collapse',
  fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, sans-serif',
}

const thStyle: React.CSSProperties = {
  padding: '10px 16px',
  textAlign: 'left',
  fontSize: 12,
  fontWeight: 600,
  letterSpacing: '0.02em',
  textTransform: 'uppercase',
  color: 'var(--text-tertiary, #86868b)',
  borderBottom: '1px solid var(--border, rgba(0,0,0,0.08))',
}

const tdStyle: React.CSSProperties = {
  padding: '14px 16px',
  fontSize: 14,
  color: 'var(--text-primary, #1d1d1f)',
  borderBottom: '0.5px solid var(--border, rgba(0,0,0,0.06))',
}

const rowHoverHandler = (e: React.MouseEvent<HTMLTableRowElement>) => {
  ;(e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-hover, rgba(0,0,0,0.02))'
}

const rowLeaveHandler = (e: React.MouseEvent<HTMLTableRowElement>) => {
  ;(e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'
}

const statusVariants: Record<string, 'default' | 'info' | 'success' | 'warning' | 'destructive'> = {
  draft: 'default',
  reviewed: 'info',
  presented: 'info',
  accepted: 'success',
  rejected: 'destructive',
}

const formFieldStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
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

const comparisonGridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: 20,
}

const comparisonColumnHeaderStyle: React.CSSProperties = {
  fontSize: 13,
  fontWeight: 600,
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
  color: 'var(--text-tertiary, #86868b)',
  marginBottom: 12,
}

const improvementRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  padding: '10px 14px',
  borderRadius: 10,
  marginBottom: 8,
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

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

type ViewMode = 'list' | 'detail'

const tabs = [
  { key: 'list', label: 'All Comparisons' },
]

export default function ComparisonsPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const [comparisons, setComparisons] = useState<Comparison[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [portfolios, setPortfolios] = useState<Portfolio[]>([])
  const [loading, setLoading] = useState(true)
  const [viewMode, setViewMode] = useState<ViewMode>('list')
  const [selectedComparison, setSelectedComparison] = useState<Comparison | null>(null)
  const [activeTab, setActiveTab] = useState('list')

  // Create modal
  const [showCreate, setShowCreate] = useState(false)
  const [createClientId, setCreateClientId] = useState('')
  const [createCurrentId, setCreateCurrentId] = useState('')
  const [createProposedId, setCreateProposedId] = useState('')
  const [createName, setCreateName] = useState('')
  const [creating, setCreating] = useState(false)

  // Detail data
  const [detailCurrentXRay, setDetailCurrentXRay] = useState<Record<string, number> | null>(null)
  const [detailProposedXRay, setDetailProposedXRay] = useState<Record<string, number> | null>(null)

  useEffect(() => {
    let cancelled = false

    async function fetchData() {
      setLoading(true)
      try {
        const [cmpRes, clientRes, portRes] = await Promise.all([
          api.get<Comparison[]>('/comparisons'),
          api.get<Client[]>('/clients'),
          api.get<Portfolio[]>('/portfolios'),
        ])
        if (!cancelled) {
          setComparisons(Array.isArray(cmpRes.data) ? cmpRes.data : [])
          setClients(Array.isArray(clientRes.data) ? clientRes.data : (clientRes.data as { items?: Client[] }).items || [])
          setPortfolios(Array.isArray(portRes.data) ? portRes.data : (portRes.data as { items?: Portfolio[] }).items || [])
        }
      } catch {
        if (!cancelled) {
          setComparisons([])
          setClients([])
          setPortfolios([])
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchData()
    return () => { cancelled = true }
  }, [])

  // Open create modal if /comparisons/new or query param
  useEffect(() => {
    if (window.location.pathname.includes('/new') || searchParams.get('portfolio')) {
      setShowCreate(true)
      const portfolioParam = searchParams.get('portfolio')
      if (portfolioParam) {
        setCreateCurrentId(portfolioParam)
      }
    }
  }, [searchParams])

  const filteredPortfolios = createClientId
    ? portfolios.filter(p => p.client_id === createClientId)
    : portfolios

  const clientOptions = clients.map(c => ({
    value: c.id,
    label: `${c.first_name} ${c.last_name}`,
  }))

  const currentPortfolioOptions = filteredPortfolios
    .filter(p => p.portfolio_type === 'current' || !createProposedId || p.id !== createProposedId)
    .map(p => ({ value: p.id, label: p.name }))

  const proposedPortfolioOptions = filteredPortfolios
    .filter(p => p.portfolio_type === 'proposed' || p.portfolio_type === 'model' || !createCurrentId || p.id !== createCurrentId)
    .map(p => ({ value: p.id, label: p.name }))

  async function handleCreate() {
    if (!createClientId || !createCurrentId || !createProposedId) return
    setCreating(true)
    try {
      const res = await api.post<Comparison>('/comparisons', {
        client_id: createClientId,
        current_portfolio_id: createCurrentId,
        proposed_portfolio_id: createProposedId,
        name: createName || 'Untitled Comparison',
      })
      setComparisons(prev => [res.data, ...prev])
      setShowCreate(false)
      resetCreateForm()
    } catch {
      // silently fail
    } finally {
      setCreating(false)
    }
  }

  function resetCreateForm() {
    setCreateClientId('')
    setCreateCurrentId('')
    setCreateProposedId('')
    setCreateName('')
  }

  async function viewComparison(comparison: Comparison) {
    setSelectedComparison(comparison)
    setViewMode('detail')

    try {
      const [curRes, propRes] = await Promise.all([
        api.get(`/portfolios/${comparison.current_portfolio_id}/xray`),
        api.get(`/portfolios/${comparison.proposed_portfolio_id}/xray`),
      ])
      setDetailCurrentXRay(curRes.data.asset_class_breakdown || {})
      setDetailProposedXRay(propRes.data.asset_class_breakdown || {})
    } catch {
      setDetailCurrentXRay(null)
      setDetailProposedXRay(null)
    }
  }

  function getClientName(clientId: string): string {
    const c = clients.find(cl => cl.id === clientId)
    return c ? `${c.first_name} ${c.last_name}` : 'Unknown'
  }

  function getPortfolioName(portfolioId: string): string {
    const p = portfolios.find(pt => pt.id === portfolioId)
    return p ? p.name : 'Unknown'
  }

  /* ---------- Loading ---------- */
  if (loading) {
    return (
      <div style={pageStyle}>
        <SkeletonLoader variant="text" width="30%" height={16} />
        <SkeletonLoader variant="text" width="50%" height={28} />
        <SkeletonLoader variant="card" height={300} />
      </div>
    )
  }

  /* ---------- Detail View ---------- */
  if (viewMode === 'detail' && selectedComparison) {
    const improvements = selectedComparison.improvement_details as Record<string, { current: number; proposed: number; change: number }> | undefined

    // Build comparison bar data from xray breakdowns
    const comparisonBarData: { category: string; current: number; proposed: number }[] = []
    if (detailCurrentXRay && detailProposedXRay) {
      const allKeys = new Set([...Object.keys(detailCurrentXRay), ...Object.keys(detailProposedXRay)])
      allKeys.forEach(key => {
        comparisonBarData.push({
          category: ASSET_CLASS_LABELS[key] || key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
          current: detailCurrentXRay[key] || 0,
          proposed: detailProposedXRay[key] || 0,
        })
      })
      comparisonBarData.sort((a, b) => (b.current + b.proposed) - (a.current + a.proposed))
    }

    // Build allocation bar data
    const currentAllocData = detailCurrentXRay
      ? Object.entries(detailCurrentXRay).map(([asset_class, weight]) => ({ asset_class, weight })).sort((a, b) => b.weight - a.weight)
      : []
    const proposedAllocData = detailProposedXRay
      ? Object.entries(detailProposedXRay).map(([asset_class, weight]) => ({ asset_class, weight })).sort((a, b) => b.weight - a.weight)
      : []

    return (
      <div style={pageStyle}>
        <div style={backRowStyle}>
          <button style={backButtonStyle} onClick={() => { setViewMode('list'); setSelectedComparison(null) }}>
            <ChevronLeft size={18} strokeWidth={2} />
            Comparisons
          </button>
          <Breadcrumbs
            items={[
              { label: 'Dashboard', href: '/' },
              { label: 'Comparisons', href: '/comparisons' },
              { label: selectedComparison.name },
            ]}
          />
        </div>

        <motion.div
          style={headerStyle}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <div style={headerLeftStyle}>
            <h1 style={titleStyle}>{selectedComparison.name}</h1>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <Badge variant={statusVariants[selectedComparison.status] || 'default'}>
                {selectedComparison.status.charAt(0).toUpperCase() + selectedComparison.status.slice(1)}
              </Badge>
              <span style={subtitleStyle}>
                {getClientName(selectedComparison.client_id)}
              </span>
            </div>
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={async () => {
              try {
                await api.post('/proposals', {
                  client_id: selectedComparison.client_id,
                  comparison_id: selectedComparison.id,
                  title: `Report: ${selectedComparison.name}`,
                })
                navigate('/reports')
              } catch {
                // silently fail
              }
            }}
          >
            <FileText size={16} strokeWidth={2} />
            Generate Report
          </Button>
        </motion.div>

        {/* Side-by-side allocation bars */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
        >
          <Card>
            <div style={sectionTitleStyle}>
              <GitCompareArrows size={16} color="var(--accent, #0071e3)" strokeWidth={2} />
              Asset Allocation Comparison
            </div>
            {comparisonBarData.length > 0 ? (
              <ComparisonBar data={comparisonBarData} height={280} />
            ) : (
              <span style={{ fontSize: 14, color: 'var(--text-tertiary, #86868b)', fontStyle: 'italic' }}>
                X-Ray data not available for comparison.
              </span>
            )}
          </Card>
        </motion.div>

        {/* Current vs Proposed allocation */}
        <div style={comparisonGridStyle}>
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.15 }}
          >
            <Card>
              <div style={comparisonColumnHeaderStyle}>
                Current Portfolio
              </div>
              <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 12 }}>
                {getPortfolioName(selectedComparison.current_portfolio_id)}
              </div>
              {currentAllocData.length > 0 ? (
                <AllocationBar data={currentAllocData} height={24} />
              ) : (
                <span style={{ fontSize: 13, color: 'var(--text-tertiary)', fontStyle: 'italic' }}>No data</span>
              )}
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2 }}
          >
            <Card>
              <div style={comparisonColumnHeaderStyle}>
                Proposed Portfolio
              </div>
              <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 12 }}>
                {getPortfolioName(selectedComparison.proposed_portfolio_id)}
              </div>
              {proposedAllocData.length > 0 ? (
                <AllocationBar data={proposedAllocData} height={24} />
              ) : (
                <span style={{ fontSize: 13, color: 'var(--text-tertiary)', fontStyle: 'italic' }}>No data</span>
              )}
            </Card>
          </motion.div>
        </div>

        {/* Improvement Highlights */}
        {improvements && Object.keys(improvements).length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.25 }}
          >
            <Card>
              <div style={sectionTitleStyle}>Improvement Highlights</div>
              {Object.entries(improvements).map(([dimension, detail]) => {
                const isImprovement = detail.change > 0
                return (
                  <div
                    key={dimension}
                    style={{
                      ...improvementRowStyle,
                      backgroundColor: isImprovement
                        ? 'rgba(52,199,89,0.06)'
                        : 'rgba(255,59,48,0.06)',
                    }}
                  >
                    {isImprovement ? (
                      <ArrowUpRight size={16} color="#34C759" strokeWidth={2} />
                    ) : (
                      <ArrowDownRight size={16} color="#FF3B30" strokeWidth={2} />
                    )}
                    <span style={{
                      flex: 1,
                      fontSize: 14,
                      fontWeight: 500,
                      color: 'var(--text-primary)',
                      textTransform: 'capitalize',
                    }}>
                      {dimension.replace(/_/g, ' ')}
                    </span>
                    <span style={{
                      fontSize: 14,
                      fontWeight: 600,
                      fontVariantNumeric: 'tabular-nums',
                      color: isImprovement ? '#34C759' : '#FF3B30',
                    }}>
                      {detail.change > 0 ? '+' : ''}{detail.change.toFixed(1)}
                    </span>
                  </div>
                )
              })}
            </Card>
          </motion.div>
        )}
      </div>
    )
  }

  /* ---------- List View ---------- */
  return (
    <div style={pageStyle}>
      {/* Header */}
      <Breadcrumbs
        items={[
          { label: 'Dashboard', href: '/' },
          { label: 'Comparisons' },
        ]}
      />

      <motion.div
        style={headerStyle}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div style={headerLeftStyle}>
          <h1 style={titleStyle}>Comparisons</h1>
          <span style={subtitleStyle}>
            Compare current and proposed portfolios side by side
          </span>
        </div>
        <Button variant="primary" size="md" onClick={() => setShowCreate(true)}>
          <Plus size={16} strokeWidth={2} />
          New Comparison
        </Button>
      </motion.div>

      <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      {/* Comparisons Table */}
      {comparisons.length === 0 ? (
        <Card>
          <EmptyState
            icon={GitCompareArrows}
            title="No comparisons yet"
            description="Create a comparison to analyze current vs proposed portfolios side by side."
            actionLabel="Create Comparison"
            onAction={() => setShowCreate(true)}
          />
        </Card>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          <div style={tableWrapperStyle}>
            <table style={tableStyle}>
              <thead>
                <tr>
                  <th style={thStyle}>Name</th>
                  <th style={thStyle}>Client</th>
                  <th style={thStyle}>Status</th>
                  <th style={thStyle}>Created</th>
                  <th style={{ ...thStyle, textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {comparisons.map((cmp, i) => (
                  <motion.tr
                    key={cmp.id}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, delay: i * 0.03 }}
                    style={{ cursor: 'pointer', transition: 'background 200ms' }}
                    onMouseEnter={rowHoverHandler}
                    onMouseLeave={rowLeaveHandler}
                    onClick={() => viewComparison(cmp)}
                  >
                    <td style={{ ...tdStyle, fontWeight: 600 }}>{cmp.name}</td>
                    <td style={tdStyle}>{getClientName(cmp.client_id)}</td>
                    <td style={tdStyle}>
                      <Badge variant={statusVariants[cmp.status] || 'default'}>
                        {cmp.status.charAt(0).toUpperCase() + cmp.status.slice(1)}
                      </Badge>
                    </td>
                    <td style={tdStyle}>{formatDate(cmp.created_at)}</td>
                    <td style={{ ...tdStyle, textAlign: 'right' }}>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation()
                          viewComparison(cmp)
                        }}
                      >
                        <Eye size={14} strokeWidth={2} />
                        View
                      </Button>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}

      {/* Create Comparison Modal */}
      <AnimatePresence>
        <Modal
          isOpen={showCreate}
          onClose={() => { setShowCreate(false); resetCreateForm() }}
          title="New Comparison"
          size="md"
        >
          <div style={formFieldStyle}>
            <Select
              label="Client"
              options={clientOptions}
              value={createClientId}
              onChange={(v) => {
                setCreateClientId(v)
                setCreateCurrentId('')
                setCreateProposedId('')
              }}
              placeholder="Select a client..."
            />
            <Select
              label="Current Portfolio"
              options={currentPortfolioOptions}
              value={createCurrentId}
              onChange={setCreateCurrentId}
              placeholder="Select current portfolio..."
            />
            <Select
              label="Proposed Portfolio"
              options={proposedPortfolioOptions}
              value={createProposedId}
              onChange={setCreateProposedId}
              placeholder="Select proposed portfolio..."
            />
            <div>
              <label style={{
                display: 'block',
                fontSize: 13,
                fontWeight: 600,
                color: 'var(--text-primary, #1d1d1f)',
                marginBottom: 6,
                letterSpacing: '-0.01em',
              }}>
                Comparison Name
              </label>
              <input
                type="text"
                value={createName}
                onChange={e => setCreateName(e.target.value)}
                placeholder="e.g., Q1 2026 Rebalance Review"
                style={{
                  width: '100%',
                  height: 44,
                  padding: '0 16px',
                  backgroundColor: 'var(--bg-primary, #ffffff)',
                  border: '1px solid #d2d2d7',
                  borderRadius: 'var(--radius-md, 12px)',
                  fontSize: 15,
                  fontFamily: 'inherit',
                  color: 'var(--text-primary, #1d1d1f)',
                  outline: 'none',
                  letterSpacing: '-0.01em',
                  boxSizing: 'border-box',
                }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 8 }}>
              <Button variant="secondary" size="md" onClick={() => { setShowCreate(false); resetCreateForm() }}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="md"
                onClick={handleCreate}
                loading={creating}
                disabled={!createClientId || !createCurrentId || !createProposedId}
              >
                <ArrowRight size={16} strokeWidth={2} />
                Create Comparison
              </Button>
            </div>
          </div>
        </Modal>
      </AnimatePresence>
    </div>
  )
}
