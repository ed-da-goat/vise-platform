import React from 'react';
import { motion } from 'framer-motion';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: React.ReactNode;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  disabled?: boolean;
  loading?: boolean;
  className?: string;
  type?: 'button' | 'submit' | 'reset';
}

const sizeStyles: Record<ButtonSize, React.CSSProperties> = {
  sm: { height: 36, padding: '0 16px', fontSize: 13 },
  md: { height: 44, padding: '0 24px', fontSize: 15 },
  lg: { height: 50, padding: '0 32px', fontSize: 17 },
};

const variantStyles: Record<ButtonVariant, React.CSSProperties> = {
  primary: {
    backgroundColor: 'var(--accent, #0071e3)',
    color: '#ffffff',
    border: 'none',
  },
  secondary: {
    backgroundColor: 'var(--bg-secondary, #f5f5f7)',
    color: 'var(--text-primary, #1d1d1f)',
    border: '1px solid var(--border, rgba(0,0,0,0.08))',
  },
  ghost: {
    backgroundColor: 'transparent',
    color: 'var(--accent, #0071e3)',
    border: 'none',
  },
  destructive: {
    backgroundColor: 'var(--destructive, #FF3B30)',
    color: '#ffffff',
    border: 'none',
  },
};

const baseStyle: React.CSSProperties = {
  borderRadius: 'var(--radius-full, 980px)',
  fontWeight: 500,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
  fontFamily: 'inherit',
  letterSpacing: '-0.01em',
  transition: 'background-color 200ms ease, box-shadow 200ms ease, opacity 200ms ease',
  outline: 'none',
  position: 'relative',
  overflow: 'hidden',
  whiteSpace: 'nowrap',
  userSelect: 'none',
};

const disabledStyle: React.CSSProperties = {
  opacity: 0.5,
  cursor: 'not-allowed',
  pointerEvents: 'none',
};

const spinnerStyle: React.CSSProperties = {
  width: 16,
  height: 16,
  border: '2px solid rgba(255,255,255,0.3)',
  borderTopColor: '#ffffff',
  borderRadius: '50%',
  animation: 'button-spin 600ms linear infinite',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  children,
  onClick,
  disabled = false,
  loading = false,
  className,
  type = 'button',
}) => {
  const combinedStyle: React.CSSProperties = {
    ...baseStyle,
    ...sizeStyles[size],
    ...variantStyles[variant],
    ...(disabled || loading ? disabledStyle : {}),
  };

  return (
    <>
      <style>{`@keyframes button-spin { to { transform: rotate(360deg); } }`}</style>
      <motion.button
        type={type}
        style={combinedStyle}
        className={className}
        onClick={onClick}
        disabled={disabled || loading}
        whileTap={disabled || loading ? undefined : { scale: 0.97 }}
        whileHover={
          disabled || loading
            ? undefined
            : variant === 'primary'
              ? { backgroundColor: 'var(--accent-hover, #0077ED)' }
              : variant === 'ghost'
                ? { backgroundColor: 'var(--accent-subtle, rgba(0,113,227,0.1))' }
                : undefined
        }
        transition={{ duration: 0.2 }}
      >
        {loading && <span style={spinnerStyle} />}
        {children}
      </motion.button>
    </>
  );
};
