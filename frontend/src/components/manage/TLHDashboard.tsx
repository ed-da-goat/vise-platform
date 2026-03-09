import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Scissors, AlertTriangle, TrendingDown, Calendar, ChevronDown } from 'lucide-react'
import { Card } from '../ui/Card'
import { Button } from '../ui/Button'
import { Badge } from '../ui/Badge'
import { Modal } from '../ui/Modal'
import { EmptyState } from '../ui/EmptyState'
import { SkeletonLoader } from '../ui/SkeletonLoader'
import api from '../../utils/api'
import { formatCurrency, formatPercent, formatDate } from '../../utils/format'
import type { Portfolio } from '../../types'

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface TLHOpportunity {
  ticker: string
  security_name: string
  market_value: number
  cost_basis: number
  unrealized_loss: number
  potential_savings: number
  replacement_ticker: string
  replacement_name?: string
  holding_period: 'short_term' | 'long_term'
}

interface TLHSummary {
  total_harvested_ytd: number
  estimated_tax_savings: number
  positions_harvested: number
}

interface WashSaleWindow {
  ticker: string
  sold_date: string
  window_end_date: string
  replacement_ticker: string
  status: 'active' | 'expired'
}

interface TLHScanResult {
  summary: TLHSummary
  opportunities: TLHOpportunity[]
  wash_sale_windows: WashSaleWindow[]
}

interface TLHDashboardProps {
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

const summaryGridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
  gap: 16,
}

const summaryCardStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 4,
}

const summaryLabelStyle: React.CSSProperties = {
  fontSize: 13,
  fontWeight: 500,
  color: 'var(--text-secondary, #6e6e73)',
  letterSpacing: '-0.01em',
}

const summaryValueStyle: React.CSSProperties = {
  fontSize: 28,
  fontWeight: 700,
  letterSpacing: '-0.03em',
  fontVariantNumeric: 'tabular-nums',
  margin: 0,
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

const lossStyle: React.CSSProperties = {
  color: '#FF3B30',
  fontWeight: 600,
}

const savingsStyle: React.CSSProperties = {
  color: '#34C759',
  fontWeight: 600,
}

const replacementStyle: React.CSSProperties = {
  fontSize: 13,
  fontWeight: 600,
  color: 'var(--accent, #0071e3)',
}

const confirmTextStyle: React.CSSProperties = {
  fontSize: 15,
  color: 'var(--text-primary, #1d1d1f)',
  lineHeight: 1.6,
  marginBottom: 20,
}

const confirmDetailStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  padding: '10px 0',
  borderBottom: '0.5px solid var(--divider, #f0f0f0)',
  fontSize: 14,
}

const confirmLabelStyle: React.CSSProperties = {
  color: 'var(--text-secondary, #6e6e73)',
  fontWeight: 500,
}

const confirmValueStyle: React.CSSProperties = {
  fontWeight: 600,
  color: 'var(--text-primary, #1d1d1f)',
  fontVariantNumeric: 'tabular-nums',
}

const modalActionsStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'flex-end',
  gap: 10,
  marginTop: 24,
}

const washSaleRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  padding: '10px 0',
  borderBottom: '0.5px solid var(--divider, #f0f0f0)',
}

const washSaleTickerStyle: React.CSSProperties = {
  fontSize: 14,
  fontWeight: 600,
  color: 'var(--text-primary, #1d1d1f)',
  minWidth: 60,
}

const washSaleDateStyle: React.CSSProperties = {
  fontSize: 13,
  color: 'var(--text-secondary, #6e6e73)',
  fontVariantNumeric: 'tabular-nums',
}

const washSaleArrowStyle: React.CSSProperties = {
  fontSize: 13,
  color: 'var(--text-tertiary, #aeaeb2)',
  flexShrink: 0,
}

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export default function TLHDashboard({ portfolios, loading: portfoliosLoading }: TLHDashboardProps) {
  const [selectedPortfolioId, setSelectedPortfolioId] = useState<string>('')
  const [scanResult, setScanResult] = useState<TLHScanResult | null>(null)
  const [scanning, setScanning] = useState(false)
  const [harvestTarget, setHarvestTarget] = useState<TLHOpportunity | null>(null)
  const [harvesting, setHarvesting] = useState(false)

  // Auto-select first portfolio
  useEffect(() => {
    if (portfolios.length > 0 && !selectedPortfolioId) {
      setSelectedPortfolioId(portfolios[0].id)
    }
  }, [portfolios, selectedPortfolioId])

  const fetchTLHScan = useCallback(async (portfolioId: string) => {
    if (!portfolioId) return
    setScanning(true)
    try {
      const res = await api.get<TLHScanResult>(`/portfolios/${portfolioId}/tlh/scan`)
      setScanResult(res.data)
    } catch {
      // If endpoint not available, set empty result
      setScanResult({
        summary: { total_harvested_ytd: 0, estimated_tax_savings: 0, positions_harvested: 0 },
        opportunities: [],
        wash_sale_windows: [],
      })
    } finally {
      setScanning(false)
    }
  }, [])

  useEffect(() => {
    if (selectedPortfolioId) {
      fetchTLHScan(selectedPortfolioId)
    }
  }, [selectedPortfolioId, fetchTLHScan])

  const handleHarvest = async () => {
    if (!harvestTarget || !selectedPortfolioId) return
    setHarvesting(true)
    try {
      await api.post(`/portfolios/${selectedPortfolioId}/tlh/harvest`, {
        ticker: harvestTarget.ticker,
        replacement_ticker: harvestTarget.replacement_ticker,
      })
      // Refresh scan results
      await fetchTLHScan(selectedPortfolioId)
    } catch {
      // Silently handle error
    } finally {
      setHarvesting(false)
      setHarvestTarget(null)
    }
  }

  if (portfoliosLoading) {
    return (
      <div style={sectionStyle}>
        <SkeletonLoader variant="card" height={100} />
        <SkeletonLoader variant="card" height={300} />
      </div>
    )
  }

  if (portfolios.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={Scissors}
          title="No portfolios available"
          description="Create portfolios to begin scanning for tax-loss harvesting opportunities."
        />
      </Card>
    )
  }

  const summary = scanResult?.summary
  const opportunities = scanResult?.opportunities ?? []
  const washSaleWindows = scanResult?.wash_sale_windows ?? []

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
        <Button
          variant="secondary"
          size="sm"
          onClick={() => fetchTLHScan(selectedPortfolioId)}
          loading={scanning}
        >
          <Scissors size={14} />
          Scan
        </Button>
      </div>

      {/* Summary cards */}
      {scanning ? (
        <div style={summaryGridStyle}>
          {Array.from({ length: 3 }).map((_, i) => (
            <SkeletonLoader key={i} variant="card" height={90} />
          ))}
        </div>
      ) : (
        <motion.div
          style={summaryGridStyle}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          <Card>
            <div style={summaryCardStyle}>
              <span style={summaryLabelStyle}>Total Harvested YTD</span>
              <p style={{ ...summaryValueStyle, color: '#FF3B30' }}>
                {formatCurrency(summary?.total_harvested_ytd ?? 0)}
              </p>
            </div>
          </Card>
          <Card>
            <div style={summaryCardStyle}>
              <span style={summaryLabelStyle}>Estimated Tax Savings</span>
              <p style={{ ...summaryValueStyle, color: '#34C759' }}>
                {formatCurrency(summary?.estimated_tax_savings ?? 0)}
              </p>
            </div>
          </Card>
          <Card>
            <div style={summaryCardStyle}>
              <span style={summaryLabelStyle}>Positions Harvested</span>
              <p style={{ ...summaryValueStyle, color: 'var(--text-primary, #1d1d1f)' }}>
                {summary?.positions_harvested ?? 0}
              </p>
            </div>
          </Card>
        </motion.div>
      )}

      {/* TLH Opportunity Scanner */}
      <Card>
        <div style={{ marginBottom: 16 }}>
          <h3 style={sectionTitleStyle}>Harvest Opportunities</h3>
          <p style={sectionSubtitleStyle}>
            Positions with unrealized losses that can be harvested to offset capital gains.
          </p>
        </div>

        {scanning ? (
          <SkeletonLoader variant="table" count={5} />
        ) : opportunities.length === 0 ? (
          <EmptyState
            icon={TrendingDown}
            title="No harvest opportunities"
            description="There are no positions with significant unrealized losses in this portfolio right now."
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
                  <th style={thStyle}>Security</th>
                  <th style={thRightStyle}>Market Value</th>
                  <th style={thRightStyle}>Cost Basis</th>
                  <th style={thRightStyle}>Unrealized Loss</th>
                  <th style={thRightStyle}>Potential Savings</th>
                  <th style={thStyle}>Replacement</th>
                  <th style={thStyle}>Period</th>
                  <th style={{ ...thStyle, textAlign: 'center' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {opportunities.map((opp, index) => (
                  <motion.tr
                    key={opp.ticker}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.2, delay: index * 0.03 }}
                    style={{ cursor: 'default' }}
                    onMouseEnter={(e) => {
                      ;(e.currentTarget as HTMLTableRowElement).style.backgroundColor =
                        'var(--bg-secondary, #f5f5f7)'
                    }}
                    onMouseLeave={(e) => {
                      ;(e.currentTarget as HTMLTableRowElement).style.backgroundColor = 'transparent'
                    }}
                  >
                    <td style={tdStyle}>
                      <div style={tickerStyle}>{opp.ticker}</div>
                      <div style={nameStyle}>{opp.security_name}</div>
                    </td>
                    <td style={tdRightStyle}>{formatCurrency(opp.market_value)}</td>
                    <td style={tdRightStyle}>{formatCurrency(opp.cost_basis)}</td>
                    <td style={{ ...tdRightStyle, ...lossStyle }}>
                      {formatCurrency(opp.unrealized_loss)}
                    </td>
                    <td style={{ ...tdRightStyle, ...savingsStyle }}>
                      {formatCurrency(opp.potential_savings)}
                    </td>
                    <td style={tdStyle}>
                      <span style={replacementStyle}>{opp.replacement_ticker}</span>
                    </td>
                    <td style={tdStyle}>
                      <Badge variant={opp.holding_period === 'long_term' ? 'info' : 'warning'}>
                        {opp.holding_period === 'long_term' ? 'Long Term' : 'Short Term'}
                      </Badge>
                    </td>
                    <td style={{ ...tdStyle, textAlign: 'center' }}>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => setHarvestTarget(opp)}
                      >
                        Harvest
                      </Button>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </motion.div>
        )}
      </Card>

      {/* Wash Sale Windows */}
      <Card>
        <div style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Calendar size={16} color="var(--text-secondary, #6e6e73)" />
            <h3 style={sectionTitleStyle}>Wash Sale Windows</h3>
          </div>
          <p style={sectionSubtitleStyle}>
            Active 30-day wash sale windows. Repurchase of these securities is blocked until the window expires.
          </p>
        </div>

        {scanning ? (
          <SkeletonLoader variant="table" count={3} />
        ) : washSaleWindows.length === 0 ? (
          <div style={{ padding: '24px 0', textAlign: 'center' }}>
            <p style={{ fontSize: 14, color: 'var(--text-secondary, #6e6e73)', margin: 0 }}>
              No active wash sale windows.
            </p>
          </div>
        ) : (
          <div>
            {washSaleWindows.map((ws, index) => (
              <motion.div
                key={`${ws.ticker}-${ws.sold_date}`}
                style={washSaleRowStyle}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.2, delay: index * 0.03 }}
              >
                <span style={washSaleTickerStyle}>{ws.ticker}</span>
                <span style={washSaleDateStyle}>
                  Sold {formatDate(ws.sold_date)}
                </span>
                <span style={washSaleArrowStyle}>→</span>
                <span style={washSaleDateStyle}>
                  Expires {formatDate(ws.window_end_date)}
                </span>
                <span style={washSaleArrowStyle}>→</span>
                <span style={{ ...replacementStyle, fontSize: 13 }}>
                  {ws.replacement_ticker}
                </span>
                <span style={{ marginLeft: 'auto' }}>
                  <Badge variant={ws.status === 'active' ? 'warning' : 'success'}>
                    {ws.status === 'active' ? 'Active' : 'Expired'}
                  </Badge>
                </span>
              </motion.div>
            ))}
          </div>
        )}
      </Card>

      {/* Harvest Confirmation Modal */}
      <AnimatePresence>
        {harvestTarget && (
          <Modal
            isOpen={!!harvestTarget}
            onClose={() => setHarvestTarget(null)}
            title="Confirm Tax-Loss Harvest"
            size="md"
          >
            <p style={confirmTextStyle}>
              You are about to harvest the loss on <strong>{harvestTarget.ticker}</strong> and
              replace it with <strong>{harvestTarget.replacement_ticker}</strong>.
            </p>

            <div>
              <div style={confirmDetailStyle}>
                <span style={confirmLabelStyle}>Security</span>
                <span style={confirmValueStyle}>
                  {harvestTarget.ticker} — {harvestTarget.security_name}
                </span>
              </div>
              <div style={confirmDetailStyle}>
                <span style={confirmLabelStyle}>Market Value</span>
                <span style={confirmValueStyle}>{formatCurrency(harvestTarget.market_value)}</span>
              </div>
              <div style={confirmDetailStyle}>
                <span style={confirmLabelStyle}>Cost Basis</span>
                <span style={confirmValueStyle}>{formatCurrency(harvestTarget.cost_basis)}</span>
              </div>
              <div style={confirmDetailStyle}>
                <span style={confirmLabelStyle}>Unrealized Loss</span>
                <span style={{ ...confirmValueStyle, color: '#FF3B30' }}>
                  {formatCurrency(harvestTarget.unrealized_loss)}
                </span>
              </div>
              <div style={confirmDetailStyle}>
                <span style={confirmLabelStyle}>Estimated Tax Savings</span>
                <span style={{ ...confirmValueStyle, color: '#34C759' }}>
                  {formatCurrency(harvestTarget.potential_savings)}
                </span>
              </div>
              <div style={confirmDetailStyle}>
                <span style={confirmLabelStyle}>Replacement</span>
                <span style={{ ...confirmValueStyle, color: 'var(--accent, #0071e3)' }}>
                  {harvestTarget.replacement_ticker}
                </span>
              </div>
              <div style={{ ...confirmDetailStyle, borderBottom: 'none' }}>
                <span style={confirmLabelStyle}>Holding Period</span>
                <span>
                  <Badge
                    variant={harvestTarget.holding_period === 'long_term' ? 'info' : 'warning'}
                  >
                    {harvestTarget.holding_period === 'long_term' ? 'Long Term' : 'Short Term'}
                  </Badge>
                </span>
              </div>
            </div>

            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '12px 14px',
              backgroundColor: 'rgba(255,149,0,0.06)',
              borderRadius: 10,
              marginTop: 16,
            }}>
              <AlertTriangle size={16} color="#FF9500" />
              <span style={{ fontSize: 13, color: '#FF9500', fontWeight: 500 }}>
                A 30-day wash sale window will be created for {harvestTarget.ticker}.
              </span>
            </div>

            <div style={modalActionsStyle}>
              <Button variant="secondary" size="sm" onClick={() => setHarvestTarget(null)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleHarvest}
                loading={harvesting}
              >
                <Scissors size={14} />
                Confirm Harvest
              </Button>
            </div>
          </Modal>
        )}
      </AnimatePresence>
    </div>
  )
}
