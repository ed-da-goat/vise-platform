import React from 'react';
import { motion } from 'framer-motion';

interface EmptyStateProps {
  icon: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

const containerStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '48px 24px',
  textAlign: 'center',
  maxWidth: 400,
  margin: '0 auto',
};

const iconContainerStyle: React.CSSProperties = {
  width: 64,
  height: 64,
  borderRadius: 'var(--radius-lg, 16px)',
  backgroundColor: 'var(--bg-secondary, #f5f5f7)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  marginBottom: 20,
};

const titleStyle: React.CSSProperties = {
  fontSize: 17,
  fontWeight: 600,
  color: 'var(--text-primary, #1d1d1f)',
  margin: 0,
  letterSpacing: '-0.02em',
  lineHeight: 1.3,
};

const descriptionStyle: React.CSSProperties = {
  fontSize: 15,
  fontWeight: 400,
  color: 'var(--text-secondary, #6e6e73)',
  margin: '8px 0 0',
  lineHeight: 1.5,
  letterSpacing: '-0.01em',
};

const actionButtonStyle: React.CSSProperties = {
  marginTop: 24,
  height: 36,
  padding: '0 20px',
  backgroundColor: 'var(--accent, #0071e3)',
  color: '#ffffff',
  border: 'none',
  borderRadius: 'var(--radius-full, 980px)',
  fontSize: 14,
  fontWeight: 500,
  fontFamily: 'inherit',
  cursor: 'pointer',
  outline: 'none',
  letterSpacing: '-0.01em',
  transition: 'background-color 200ms ease',
};

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
}) => {
  return (
    <motion.div
      style={containerStyle}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
    >
      <div style={iconContainerStyle}>
        <Icon size={28} color="var(--text-secondary, #6e6e73)" strokeWidth={1.5} />
      </div>
      <h3 style={titleStyle}>{title}</h3>
      {description && <p style={descriptionStyle}>{description}</p>}
      {actionLabel && onAction && (
        <motion.button
          type="button"
          style={actionButtonStyle}
          onClick={onAction}
          whileHover={{ backgroundColor: 'var(--accent-hover, #0077ED)' }}
          whileTap={{ scale: 0.97 }}
        >
          {actionLabel}
        </motion.button>
      )}
    </motion.div>
  );
};
