import React from 'react';
import { motion } from 'framer-motion';

interface Tab {
  key: string;
  label: string;
}

interface TabsProps {
  tabs: Tab[];
  activeTab: string;
  onChange: (key: string) => void;
  className?: string;
}

const containerStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 0,
  borderBottom: '1px solid var(--divider, #f0f0f0)',
  position: 'relative',
};

const tabButtonStyle: React.CSSProperties = {
  position: 'relative',
  padding: '12px 20px',
  fontSize: 15,
  fontWeight: 500,
  fontFamily: 'inherit',
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  color: 'var(--text-secondary, #6e6e73)',
  transition: 'color 200ms ease',
  outline: 'none',
  userSelect: 'none',
  whiteSpace: 'nowrap',
  letterSpacing: '-0.01em',
};

const activeTabButtonStyle: React.CSSProperties = {
  color: 'var(--accent, #0071e3)',
  fontWeight: 600,
};

const indicatorStyle: React.CSSProperties = {
  position: 'absolute',
  bottom: -1,
  left: 0,
  right: 0,
  height: 2,
  backgroundColor: 'var(--accent, #0071e3)',
  borderRadius: 1,
};

export const Tabs: React.FC<TabsProps> = ({
  tabs,
  activeTab,
  onChange,
  className,
}) => {
  return (
    <div style={containerStyle} className={className} role="tablist">
      {tabs.map((tab) => {
        const isActive = tab.key === activeTab;
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={isActive}
            style={{
              ...tabButtonStyle,
              ...(isActive ? activeTabButtonStyle : {}),
            }}
            onClick={() => onChange(tab.key)}
            onMouseEnter={(e) => {
              if (!isActive) {
                (e.currentTarget as HTMLButtonElement).style.color =
                  'var(--text-primary, #1d1d1f)';
              }
            }}
            onMouseLeave={(e) => {
              if (!isActive) {
                (e.currentTarget as HTMLButtonElement).style.color =
                  'var(--text-secondary, #6e6e73)';
              }
            }}
          >
            {tab.label}
            {isActive && (
              <motion.div
                layoutId="tab-indicator"
                style={indicatorStyle}
                transition={{ type: 'spring', stiffness: 500, damping: 35 }}
              />
            )}
          </button>
        );
      })}
    </div>
  );
};
