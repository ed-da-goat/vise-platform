import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import { motion } from 'framer-motion'
import { formatPercent } from '../../utils/format'

interface ComparisonDatum {
  category: string
  current: number
  proposed: number
}

interface ComparisonBarProps {
  data: ComparisonDatum[]
  height?: number
}

const COLOR_CURRENT = '#86868b'
const COLOR_PROPOSED = '#0071e3'

interface ComparisonTooltipProps {
  active?: boolean
  payload?: Array<{ name: string; value: number; color: string }>
  label?: string
}

function ComparisonTooltip({ active, payload, label }: ComparisonTooltipProps) {
  if (!active || !payload || payload.length === 0) return null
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
      <div
        style={{
          color: 'var(--color-text-primary, #f5f5f7)',
          fontWeight: 600,
          fontSize: 13,
          marginBottom: 6,
        }}
      >
        {label}
      </div>
      {payload.map((entry) => (
        <div
          key={entry.name}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: 12,
            color: 'var(--color-text-secondary, #86868b)',
            marginTop: 2,
          }}
        >
          <div
            style={{
              width: 8,
              height: 8,
              borderRadius: 2,
              backgroundColor: entry.color,
              flexShrink: 0,
            }}
          />
          <span>{entry.name}:</span>
          <span style={{ fontWeight: 600, color: 'var(--color-text-primary, #f5f5f7)' }}>
            {formatPercent(entry.value)}
          </span>
        </div>
      ))}
    </div>
  )
}

export function ComparisonBar({ data, height = 300 }: ComparisonBarProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
      style={{ width: '100%', height }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 8, right: 8, left: -8, bottom: 0 }}
          barGap={4}
          barCategoryGap="25%"
        >
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="var(--color-border, #38383a)"
            vertical={false}
          />
          <XAxis
            dataKey="category"
            tick={{
              fontSize: 12,
              fill: 'var(--color-text-secondary, #86868b)',
            }}
            axisLine={{ stroke: 'var(--color-border, #38383a)' }}
            tickLine={false}
          />
          <YAxis
            tick={{
              fontSize: 12,
              fill: 'var(--color-text-secondary, #86868b)',
            }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v: number) => formatPercent(v, 0)}
          />
          <Tooltip content={<ComparisonTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
          <Legend
            iconType="square"
            iconSize={10}
            wrapperStyle={{ fontSize: 12, color: 'var(--color-text-secondary, #86868b)' }}
          />
          <Bar
            dataKey="current"
            name="Current"
            fill={COLOR_CURRENT}
            radius={[4, 4, 0, 0]}
            animationDuration={800}
            animationEasing="ease-out"
          />
          <Bar
            dataKey="proposed"
            name="Proposed"
            fill={COLOR_PROPOSED}
            radius={[4, 4, 0, 0]}
            animationDuration={800}
            animationEasing="ease-out"
          />
        </BarChart>
      </ResponsiveContainer>
    </motion.div>
  )
}
