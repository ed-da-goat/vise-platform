import { motion, useMotionValue, useTransform, animate } from 'framer-motion'
import { useEffect, useState } from 'react'

interface ScoreGaugeProps {
  score: number
  label?: string
  size?: number
}

function getScoreColor(score: number): string {
  if (score < 20) return '#FF3B30'
  if (score < 40) return '#FF6B35'
  if (score < 60) return '#FF9500'
  if (score < 80) return '#30D158'
  return '#34C759'
}

export function ScoreGauge({ score, label, size = 160 }: ScoreGaugeProps) {
  const [displayScore, setDisplayScore] = useState(0)
  const motionScore = useMotionValue(0)
  const clampedScore = Math.max(0, Math.min(100, score))
  const color = getScoreColor(clampedScore)

  const strokeWidth = size * 0.075
  const radius = (size - strokeWidth * 2) / 2
  const center = size / 2
  // Arc spans 270 degrees (from 135 to 405 degrees)
  const startAngle = 135
  const endAngle = 405
  const totalAngle = endAngle - startAngle
  const circumference = 2 * Math.PI * radius
  const arcLength = (totalAngle / 360) * circumference

  const progress = useTransform(motionScore, [0, 100], [0, arcLength])

  useEffect(() => {
    const controls = animate(motionScore, clampedScore, {
      duration: 1.2,
      ease: [0.25, 0.46, 0.45, 0.94],
      onUpdate: (v) => setDisplayScore(Math.round(v)),
    })
    return controls.stop
  }, [clampedScore, motionScore])

  // Convert angle to SVG arc coordinates
  const polarToCartesian = (angle: number) => {
    const rad = ((angle - 90) * Math.PI) / 180
    return {
      x: center + radius * Math.cos(rad),
      y: center + radius * Math.sin(rad),
    }
  }

  const start = polarToCartesian(startAngle)
  const end = polarToCartesian(endAngle)
  const largeArc = totalAngle > 180 ? 1 : 0

  const backgroundArcPath = [
    `M ${start.x} ${start.y}`,
    `A ${radius} ${radius} 0 ${largeArc} 1 ${end.x} ${end.y}`,
  ].join(' ')

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'center',
        position: 'relative',
        width: size,
      }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {/* Background track */}
        <path
          d={backgroundArcPath}
          fill="none"
          stroke="var(--color-border, #38383a)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />

        {/* Animated foreground arc */}
        <motion.path
          d={backgroundArcPath}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={arcLength}
          strokeDashoffset={useTransform(progress, (v) => arcLength - v)}
          style={{
            filter: `drop-shadow(0 0 6px ${color}40)`,
          }}
        />

        {/* Center score text */}
        <text
          x={center}
          y={center - size * 0.02}
          textAnchor="middle"
          dominantBaseline="central"
          style={{
            fontSize: size * 0.28,
            fontWeight: 700,
            fill: 'var(--color-text-primary, #f5f5f7)',
            letterSpacing: '-0.03em',
            fontFamily:
              "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Inter', system-ui, sans-serif",
          }}
        >
          {displayScore}
        </text>

        {/* Label text */}
        {label && (
          <text
            x={center}
            y={center + size * 0.16}
            textAnchor="middle"
            dominantBaseline="central"
            style={{
              fontSize: size * 0.08,
              fontWeight: 500,
              fill: 'var(--color-text-secondary, #86868b)',
              fontFamily:
                "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Inter', system-ui, sans-serif",
            }}
          >
            {label}
          </text>
        )}
      </svg>
    </motion.div>
  )
}
