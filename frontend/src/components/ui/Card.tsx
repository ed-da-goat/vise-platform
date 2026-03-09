import React from 'react';
import { motion } from 'framer-motion';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  hoverable?: boolean;
}

const baseStyle: React.CSSProperties = {
  backgroundColor: 'var(--bg-primary, #ffffff)',
  border: '0.5px solid var(--border, rgba(0,0,0,0.08))',
  borderRadius: 'var(--radius-lg, 16px)',
  boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
  padding: 24,
  transition: 'box-shadow 300ms ease',
};

const clickableStyle: React.CSSProperties = {
  cursor: 'pointer',
};

export const Card: React.FC<CardProps> = ({
  children,
  className,
  onClick,
  hoverable = false,
}) => {
  const style: React.CSSProperties = {
    ...baseStyle,
    ...(onClick ? clickableStyle : {}),
  };

  if (hoverable) {
    return (
      <motion.div
        style={style}
        className={className}
        onClick={onClick}
        whileHover={{ boxShadow: '0 4px 24px rgba(0,0,0,0.08)' }}
        transition={{ duration: 0.3 }}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <div style={style} className={className} onClick={onClick}>
      {children}
    </div>
  );
};
