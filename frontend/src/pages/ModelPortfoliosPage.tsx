import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Briefcase, Layers } from 'lucide-react'
import { Card } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import { Modal } from '../components/ui/Modal'
import { EmptyState } from '../components/ui/EmptyState'
import { SkeletonLoader } from '../components/ui/SkeletonLoader'
import { AllocationBar } from '../components/charts/AllocationBar'
import { DonutChart } from '../components/charts/DonutChart'
import api from '../utils/api'
import {
  formatPercent,
  ASSET_CLASS_LABELS,
  ASSET_CLASS_COLORS,
} from '../utils/format'
import type { ModelPortfolio, RiskProfile } from '../types'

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
  margin: 0,
  letterSpacing: '-0.01em',
}

const gridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
  gap: 16,
}

const cardTitleStyle: React.CSSProperties = {
  fontSize: 17,
  fontWeight: 600,
  color: 'var(--text-primary)',
  margin: '0 0 4px',
  letterSpacing: '-0.02em',
}

const cardDescStyle: React.CSSProperties = {
  fontSize: 13,
  color: 'var(--text-secondary, #6e6e73)',
  margin: '0 0 16px',
  lineHeight: 1.5,
}

const badgesRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  marginBottom: 16,
}

const modalAllocationRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '10px 0',
  borderBottom: '0.5px solid var(--border, rgba(0,0,0,0.06))',
}

const modalLabelStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  fontSize: 14,
  fontWeight: 500,
  color: 'var(--text-primary)',
}

const modalValueStyle: React.CSSProperties = {
  fontSize: 14,
  fontWeight: 600,
  color: 'var(--text-primary)',
  fontVariantNumeric: 'tabular-nums',
}

const sectionTitleStyle: React.CSSProperties = {
  fontSize: 15,
  fontWeight: 600,
  color: 'var(--text-primary)',
  margin: '20px 0 12px',
  letterSpacing: '-0.01em',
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

function buildAllocationBarData(allocs: Record<string, number>): { asset_class: string; weight: number }[] {
  return Object.entries(allocs)
    .filter(([, weight]) => weight > 0)
    .map(([asset_class, weight]) => ({ asset_class, weight }))
    .sort((a, b) => b.weight - a.weight)
}

function buildDonutData(allocs: Record<string, number>) {
  return Object.entries(allocs)
    .filter(([, weight]) => weight > 0)
    .map(([name, value]) => ({
      name: ASSET_CLASS_LABELS[name] || name.replace(/_/g, ' '),
      value,
      color: ASSET_CLASS_COLORS[name] || ASSET_CLASS_COLORS.other,
    }))
    .sort((a, b) => b.value - a.value)
}

export default function ModelPortfoliosPage() {
  const [models, setModels] = useState<ModelPortfolio[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedModel, setSelectedModel] = useState<ModelPortfolio | null>(null)

  useEffect(() => {
    async function fetchModels() {
      setLoading(true)
      try {
        const res = await api.get<ModelPortfolio[]>('/models')
        const data = Array.isArray(res.data) ? res.data : []
        setModels(data)
      } catch {
        setModels([])
      } finally {
        setLoading(false)
      }
    }
    fetchModels()
  }, [])

  return (
    <div style={pageStyle}>
      {/* Header */}
      <div style={headerStyle}>
        <div>
          <h1 style={titleStyle}>Model Portfolios</h1>
          <p style={subtitleStyle}>Pre-built portfolio templates for different risk profiles</p>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div style={gridStyle}>
          {Array.from({ length: 5 }).map((_, i) => (
            <SkeletonLoader key={i} variant="card" height={200} />
          ))}
        </div>
      ) : models.length === 0 ? (
        <Card>
          <EmptyState
            icon={Layers}
            title="No model portfolios"
            description="Model portfolios will appear here once they are created."
          />
        </Card>
      ) : (
        <div style={gridStyle}>
          {models.map((model, index) => {
            const allocationData = buildAllocationBarData(model.target_allocations || {})
            return (
              <motion.div
                key={model.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: index * 0.05 }}
              >
                <Card hoverable onClick={() => setSelectedModel(model)}>
                  <h3 style={cardTitleStyle}>{model.name}</h3>
                  {model.description && (
                    <p style={cardDescStyle}>{model.description}</p>
                  )}
                  <div style={badgesRowStyle}>
                    <Badge variant={riskProfileVariants[model.risk_profile]}>
                      {riskProfileLabels[model.risk_profile]}
                    </Badge>
                    {model.benchmark && (
                      <Badge variant="default">
                        {model.benchmark}
                      </Badge>
                    )}
                    {model.is_active && (
                      <Badge variant="success">Active</Badge>
                    )}
                  </div>
                  {allocationData.length > 0 && (
                    <AllocationBar data={allocationData} height={20} />
                  )}
                </Card>
              </motion.div>
            )
          })}
        </div>
      )}

      {/* Detail Modal */}
      <Modal
        isOpen={!!selectedModel}
        onClose={() => setSelectedModel(null)}
        title={selectedModel?.name || 'Model Portfolio'}
        size="lg"
      >
        {selectedModel && (
          <div>
            {selectedModel.description && (
              <p style={{ fontSize: 15, color: 'var(--text-secondary)', margin: '0 0 16px', lineHeight: 1.5 }}>
                {selectedModel.description}
              </p>
            )}

            <div style={badgesRowStyle}>
              <Badge variant={riskProfileVariants[selectedModel.risk_profile]}>
                {riskProfileLabels[selectedModel.risk_profile]}
              </Badge>
              {selectedModel.benchmark && (
                <Badge variant="default">{selectedModel.benchmark}</Badge>
              )}
            </div>

            {/* Donut Chart */}
            {Object.keys(selectedModel.target_allocations || {}).length > 0 && (
              <div style={{ display: 'flex', justifyContent: 'center', margin: '16px 0' }}>
                <DonutChart
                  data={buildDonutData(selectedModel.target_allocations)}
                  total={100}
                  size={200}
                  showLabels
                />
              </div>
            )}

            {/* Allocation Breakdown */}
            <h4 style={sectionTitleStyle}>Target Allocations</h4>
            {Object.entries(selectedModel.target_allocations || {})
              .filter(([, weight]) => weight > 0)
              .sort(([, a], [, b]) => b - a)
              .map(([ac, weight]) => (
                <div key={ac} style={modalAllocationRowStyle}>
                  <div style={modalLabelStyle}>
                    <div style={{
                      width: 10,
                      height: 10,
                      borderRadius: '50%',
                      backgroundColor: ASSET_CLASS_COLORS[ac] || ASSET_CLASS_COLORS.other,
                      flexShrink: 0,
                    }} />
                    {ASSET_CLASS_LABELS[ac] || ac.replace(/_/g, ' ')}
                  </div>
                  <span style={modalValueStyle}>{formatPercent(weight)}</span>
                </div>
              ))}

            {/* Factor Tilts */}
            {selectedModel.factor_tilts && Object.keys(selectedModel.factor_tilts).length > 0 && (
              <>
                <h4 style={sectionTitleStyle}>Factor Tilts</h4>
                {Object.entries(selectedModel.factor_tilts)
                  .filter(([, v]) => v !== 0)
                  .map(([factor, weight]) => (
                    <div key={factor} style={modalAllocationRowStyle}>
                      <span style={{ ...modalLabelStyle, textTransform: 'capitalize' }}>
                        {factor.replace(/_/g, ' ')}
                      </span>
                      <span style={{
                        ...modalValueStyle,
                        color: weight > 0 ? '#34C759' : weight < 0 ? '#FF3B30' : 'var(--text-primary)',
                      }}>
                        {weight > 0 ? '+' : ''}{weight}
                      </span>
                    </div>
                  ))}
              </>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
