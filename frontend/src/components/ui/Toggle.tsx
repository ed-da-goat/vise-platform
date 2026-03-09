import React from 'react';
import { motion } from 'framer-motion';

interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  disabled?: boolean;
}

const wrapperStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 10,
  cursor: 'pointer',
  userSelect: 'none',
};

const disabledWrapperStyle: React.CSSProperties = {
  opacity: 0.5,
  cursor: 'not-allowed',
  pointerEvents: 'none',
};

const trackStyle: React.CSSProperties = {
  position: 'relative',
  width: 31,
  height: 18,
  borderRadius: 9,
  padding: 2,
  display: 'flex',
  alignItems: 'center',
  cursor: 'pointer',
  border: 'none',
  outline: 'none',
  background: 'none',
};

const knobStyle: React.CSSProperties = {
  width: 14,
  height: 14,
  borderRadius: '50%',
  backgroundColor: '#ffffff',
  boxShadow: '0 1px 3px rgba(0,0,0,0.15), 0 0 1px rgba(0,0,0,0.06)',
};

const labelTextStyle: React.CSSProperties = {
  fontSize: 15,
  fontWeight: 400,
  color: 'var(--text-primary, #1d1d1f)',
  letterSpacing: '-0.01em',
};

export const Toggle: React.FC<ToggleProps> = ({
  checked,
  onChange,
  label,
  disabled = false,
}) => {
  const handleClick = () => {
    if (!disabled) {
      onChange(!checked);
    }
  };

  return (
    <div
      style={{
        ...wrapperStyle,
        ...(disabled ? disabledWrapperStyle : {}),
      }}
      onClick={handleClick}
      role="switch"
      aria-checked={checked}
      aria-disabled={disabled}
      tabIndex={disabled ? -1 : 0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleClick();
        }
      }}
    >
      <motion.div
        style={trackStyle}
        animate={{
          backgroundColor: checked
            ? 'var(--success, #34C759)'
            : 'rgba(120,120,128,0.32)',
        }}
        transition={{ duration: 0.2 }}
      >
        <motion.div
          style={knobStyle}
          animate={{ x: checked ? 13 : 0 }}
          transition={{ type: 'spring', stiffness: 500, damping: 30 }}
        />
      </motion.div>
      {label && <span style={labelTextStyle}>{label}</span>}
    </div>
  );
};
