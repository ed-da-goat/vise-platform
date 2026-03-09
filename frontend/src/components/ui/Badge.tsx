import React from 'react';

type BadgeVariant = 'default' | 'success' | 'warning' | 'destructive' | 'info';

interface BadgeProps {
  variant?: BadgeVariant;
  children: React.ReactNode;
  className?: string;
}

const variantStyles: Record<
  BadgeVariant,
  { backgroundColor: string; color: string }
> = {
  default: {
    backgroundColor: 'rgba(142,142,147,0.1)',
    color: '#8e8e93',
  },
  success: {
    backgroundColor: 'rgba(52,199,89,0.1)',
    color: '#34C759',
  },
  warning: {
    backgroundColor: 'rgba(255,149,0,0.1)',
    color: '#FF9500',
  },
  destructive: {
    backgroundColor: 'rgba(255,59,48,0.1)',
    color: '#FF3B30',
  },
  info: {
    backgroundColor: 'rgba(0,113,227,0.1)',
    color: '#0071e3',
  },
};

const baseStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  height: 24,
  padding: '0 12px',
  borderRadius: 'var(--radius-full, 980px)',
  fontSize: 12,
  fontWeight: 600,
  letterSpacing: '0.01em',
  whiteSpace: 'nowrap',
  userSelect: 'none',
};

export const Badge: React.FC<BadgeProps> = ({
  variant = 'default',
  children,
  className,
}) => {
  const colors = variantStyles[variant];
  const style: React.CSSProperties = {
    ...baseStyle,
    backgroundColor: colors.backgroundColor,
    color: colors.color,
  };

  return (
    <span style={style} className={className}>
      {children}
    </span>
  );
};
