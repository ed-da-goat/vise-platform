import { motion } from 'framer-motion'
import { ASSET_CLASS_COLORS, ASSET_CLASS_LABELS } from '../../utils/format'
import { formatPercent } from '../../utils/format'

interface AllocationSegment {
  asset_class: string
  weight: number
}

interface AllocationBarProps {
  data: AllocationSegment[]
  height?: number
}

function getColor(assetClass: string): string {
  return ASSET_CLASS_COLORS[assetClass] || ASSET_CLASS_COLORS.other
}

function getLabel(assetClass: string): string {
  return ASSET_CLASS_LABELS[assetClass] || assetClass.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

export function AllocationBar({ data, height = 32 }: AllocationBarProps) {
  const totalWeight = data.reduce((sum, d) => sum + d.weight, 0)
  // Normalize to percentages if total is not ~100
  const normalized = data.map((d) => ({
    ...d,
    pct: totalWeight > 0 ? (d.weight / totalWeight) * 100 : 0,
  }))

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
    >
      {/* Stacked bar */}
      <div
        style={{
          display: 'flex',
          width: '100%',
          height,
          borderRadius: height / 2,
          overflow: 'hidden',
          backgroundColor: 'var(--color-border, #38383a)',
        }}
      >
        {normalized.map((segment, index) => (
          <motion.div
            key={segment.asset_class}
            initial={{ width: 0 }}
            animate={{ width: `${segment.pct}%` }}
            transition={{
              duration: 0.7,
              delay: index * 0.05,
              ease: [0.25, 0.46, 0.45, 0.94],
            }}
            style={{
              height: '100%',
              backgroundColor: getColor(segment.asset_class),
              minWidth: segment.pct > 0 ? 2 : 0,
              position: 'relative',
            }}
            title={`${getLabel(segment.asset_class)}: ${formatPercent(segment.pct)}`}
          />
        ))}
      </div>

      {/* Legend */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '8px 20px',
          marginTop: 14,
        }}
      >
        {normalized.map((segment) => (
          <div
            key={segment.asset_class}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <div
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                backgroundColor: getColor(segment.asset_class),
                flexShrink: 0,
              }}
            />
            <span
              style={{
                fontSize: 13,
                fontWeight: 500,
                color: 'var(--color-text-primary, #f5f5f7)',
              }}
            >
              {getLabel(segment.asset_class)}
            </span>
            <span
              style={{
                fontSize: 13,
                color: 'var(--color-text-secondary, #86868b)',
              }}
            >
              {formatPercent(segment.pct)}
            </span>
          </div>
        ))}
      </div>
    </motion.div>
  )
}
