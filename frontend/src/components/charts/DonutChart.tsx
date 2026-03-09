import { useState } from 'react'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'
import { motion } from 'framer-motion'
import { ASSET_CLASS_COLORS } from '../../utils/format'
import { formatCompactCurrency, formatPercent, formatCurrency } from '../../utils/format'

interface DonutSegment {
  name: string
  value: number
  color?: string
}

interface DonutChartProps {
  data: DonutSegment[]
  total?: number
  size?: number
  showLabels?: boolean
}

function getSegmentColor(name: string, explicitColor?: string): string {
  if (explicitColor) return explicitColor
  const key = name.toLowerCase().replace(/\s+/g, '_')
  return ASSET_CLASS_COLORS[key] || ASSET_CLASS_COLORS.other
}

interface DonutTooltipProps {
  active?: boolean
  payload?: Array<{ name: string; value: number; payload: DonutSegment & { percent: number } }>
}

function DonutTooltip({ active, payload }: DonutTooltipProps) {
  if (!active || !payload || payload.length === 0) return null
  const entry = payload[0]
  return (
    <div
      style={{
        background: 'var(--color-surface, #1d1d1f)',
        border: '1px solid var(--color-border, #38383a)',
        borderRadius: 12,
        padding: '10px 14px',
        boxShadow: '0 4px 24px rgba(0,0,0,0.3)',
      }}
    >
      <div style={{ color: 'var(--color-text-primary, #f5f5f7)', fontWeight: 600, fontSize: 13 }}>
        {entry.name}
      </div>
      <div style={{ color: 'var(--color-text-secondary, #86868b)', fontSize: 12, marginTop: 2 }}>
        {formatCurrency(entry.value)} &middot; {formatPercent(entry.payload.percent)}
      </div>
    </div>
  )
}

export function DonutChart({ data, total, size = 240, showLabels = false }: DonutChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)
  const computedTotal = total ?? data.reduce((sum, d) => sum + d.value, 0)
  const outerRadius = size / 2 - 8
  const innerRadius = outerRadius * 0.62

  const enrichedData = data.map((d) => ({
    ...d,
    percent: computedTotal > 0 ? (d.value / computedTotal) * 100 : 0,
  }))

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
      style={{ position: 'relative', width: size, height: size }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={enrichedData}
            cx="50%"
            cy="50%"
            innerRadius={innerRadius}
            outerRadius={outerRadius}
            dataKey="value"
            stroke="none"
            paddingAngle={1.5}
            onMouseEnter={(_, index) => setHoveredIndex(index)}
            onMouseLeave={() => setHoveredIndex(null)}
            animationBegin={0}
            animationDuration={800}
            animationEasing="ease-out"
          >
            {enrichedData.map((entry, index) => (
              <Cell
                key={entry.name}
                fill={getSegmentColor(entry.name, entry.color)}
                opacity={hoveredIndex === null || hoveredIndex === index ? 1 : 0.5}
                style={{ transition: 'opacity 0.2s ease', cursor: 'pointer' }}
              />
            ))}
          </Pie>
          <Tooltip content={<DonutTooltip />} />
        </PieChart>
      </ResponsiveContainer>

      {/* Center text */}
      <div
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          textAlign: 'center',
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            fontSize: size * 0.1,
            fontWeight: 700,
            color: 'var(--color-text-primary, #f5f5f7)',
            letterSpacing: '-0.02em',
            lineHeight: 1.1,
          }}
        >
          {formatCompactCurrency(computedTotal)}
        </div>
        <div
          style={{
            fontSize: size * 0.05,
            color: 'var(--color-text-secondary, #86868b)',
            marginTop: 2,
          }}
        >
          Total
        </div>
      </div>

      {/* Labels */}
      {showLabels && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: '6px 16px',
            marginTop: 12,
          }}
        >
          {enrichedData.map((entry) => (
            <div key={entry.name} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  backgroundColor: getSegmentColor(entry.name, entry.color),
                  flexShrink: 0,
                }}
              />
              <span
                style={{
                  fontSize: 12,
                  color: 'var(--color-text-secondary, #86868b)',
                }}
              >
                {entry.name} {formatPercent(entry.percent)}
              </span>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  )
}
