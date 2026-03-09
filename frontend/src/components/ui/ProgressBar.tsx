import React from 'react';
import { motion } from 'framer-motion';

interface ProgressBarProps {
  value: number;
  color?: string;
  className?: string;
  showLabel?: boolean;
}

const trackStyle: React.CSSProperties = {
  width: '100%',
  height: 6,
  backgroundColor: 'var(--divider, #f0f0f0)',
  borderRadius: 'var(--radius-full, 980px)',
  overflow: 'hidden',
  position: 'relative',
};

const containerStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  width: '100%',
};

const labelStyle: React.CSSProperties = {
  fontSize: 13,
  fontWeight: 600,
  color: 'var(--text-secondary, #6e6e73)',
  minWidth: 36,
  textAlign: 'right',
  letterSpacing: '-0.01em',
  flexShrink: 0,
};

const getDefaultColor = (value: number): string => {
  if (value >= 80) return 'var(--success, #34C759)';
  if (value >= 50) return 'var(--accent, #0071e3)';
  if (value >= 25) return 'var(--warning, #FF9500)';
  return 'var(--destructive, #FF3B30)';
};

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  color,
  className,
  showLabel = false,
}) => {
  const clampedValue = Math.max(0, Math.min(100, value));
  const fillColor = color || getDefaultColor(clampedValue);

  const fillStyle: React.CSSProperties = {
    height: '100%',
    borderRadius: 'var(--radius-full, 980px)',
    backgroundColor: fillColor,
  };

  return (
    <div style={containerStyle} className={className}>
      <div style={trackStyle}>
        <motion.div
          style={fillStyle}
          initial={{ width: 0 }}
          animate={{ width: `${clampedValue}%` }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        />
      </div>
      {showLabel && <span style={labelStyle}>{Math.round(clampedValue)}%</span>}
    </div>
  );
};
