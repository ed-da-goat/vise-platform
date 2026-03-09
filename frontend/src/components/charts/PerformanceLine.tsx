import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'
import { motion } from 'framer-motion'
import { formatCurrency, formatPercent } from '../../utils/format'

interface PerformanceDatum {
  date: string
  value: number
  benchmark?: number
}

interface PerformanceLineProps {
  data: PerformanceDatum[]
  showBenchmark?: boolean
  height?: number
}

const COLOR_PORTFOLIO = '#0071e3'
const COLOR_BENCHMARK = '#86868b'

function formatAxisDate(dateStr: string): string {
  const d = new Date(dateStr)
  return d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
}

interface PerformanceTooltipProps {
  active?: boolean
  payload?: Array<{ name: string; value: number; color: string; dataKey: string }>
  label?: string
}

function PerformanceTooltip({ active, payload, label }: PerformanceTooltipProps) {
  if (!active || !payload || payload.length === 0) return null

  const formattedDate = label
    ? new Date(label).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : ''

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
          color: 'var(--color-text-secondary, #86868b)',
          fontSize: 11,
          marginBottom: 6,
          fontWeight: 500,
        }}
      >
        {formattedDate}
      </div>
      {payload.map((entry) => {
        const isPercent = entry.value >= -1 && entry.value <= 5
        return (
          <div
            key={entry.dataKey}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 13,
              marginTop: 2,
            }}
          >
            <div
              style={{
                width: 8,
                height: 2,
                backgroundColor: entry.color,
                borderRadius: 1,
                flexShrink: 0,
              }}
            />
            <span style={{ color: 'var(--color-text-secondary, #86868b)' }}>{entry.name}:</span>
            <span
              style={{
                fontWeight: 600,
                color: 'var(--color-text-primary, #f5f5f7)',
              }}
            >
              {isPercent ? formatPercent(entry.value * 100) : formatCurrency(entry.value)}
            </span>
          </div>
        )
      })}
    </div>
  )
}

export function PerformanceLine({ data, showBenchmark = false, height = 300 }: PerformanceLineProps) {
  const hasBenchmark = showBenchmark && data.some((d) => d.benchmark !== undefined)

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
      style={{ width: '100%', height }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="var(--color-border, #38383a)"
            vertical={false}
          />
          <XAxis
            dataKey="date"
            tick={{
              fontSize: 11,
              fill: 'var(--color-text-secondary, #86868b)',
            }}
            axisLine={{ stroke: 'var(--color-border, #38383a)' }}
            tickLine={false}
            tickFormatter={formatAxisDate}
            minTickGap={40}
          />
          <YAxis
            tick={{
              fontSize: 11,
              fill: 'var(--color-text-secondary, #86868b)',
            }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v: number) => {
              if (v >= 1000) return `$${(v / 1000).toFixed(0)}K`
              return `$${v}`
            }}
          />
          <Tooltip content={<PerformanceTooltip />} />
          {hasBenchmark && (
            <Legend
              iconType="plainline"
              iconSize={16}
              wrapperStyle={{
                fontSize: 12,
                color: 'var(--color-text-secondary, #86868b)',
              }}
            />
          )}
          <Line
            type="monotone"
            dataKey="value"
            name="Portfolio"
            stroke={COLOR_PORTFOLIO}
            strokeWidth={2.5}
            dot={false}
            activeDot={{
              r: 4,
              fill: COLOR_PORTFOLIO,
              stroke: 'var(--color-surface, #1d1d1f)',
              strokeWidth: 2,
            }}
            animationDuration={1000}
            animationEasing="ease-out"
          />
          {hasBenchmark && (
            <Line
              type="monotone"
              dataKey="benchmark"
              name="Benchmark"
              stroke={COLOR_BENCHMARK}
              strokeWidth={1.5}
              strokeDasharray="6 3"
              dot={false}
              activeDot={{
                r: 3,
                fill: COLOR_BENCHMARK,
                stroke: 'var(--color-surface, #1d1d1f)',
                strokeWidth: 2,
              }}
              animationDuration={1000}
              animationEasing="ease-out"
            />
          )}
        </LineChart>
      </ResponsiveContainer>
    </motion.div>
  )
}
