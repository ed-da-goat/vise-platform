import React, { useState } from 'react';
import { Search } from 'lucide-react';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

const wrapperStyle: React.CSSProperties = {
  position: 'relative',
  width: '100%',
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  height: 44,
  borderRadius: 'var(--radius-full, 980px)',
  backgroundColor: 'var(--bg-secondary, #f5f5f7)',
  border: '1px solid transparent',
  padding: '0 16px 0 42px',
  fontSize: 15,
  fontFamily: 'inherit',
  color: 'var(--text-primary, #1d1d1f)',
  outline: 'none',
  transition: 'border-color 200ms ease, box-shadow 200ms ease, background-color 200ms ease',
  boxSizing: 'border-box',
};

const focusedInputStyle: React.CSSProperties = {
  ...inputStyle,
  backgroundColor: 'var(--bg-primary, #ffffff)',
  borderColor: 'var(--accent, #0071e3)',
  boxShadow: '0 0 0 4px rgba(0,113,227,0.15)',
};

const iconStyle: React.CSSProperties = {
  position: 'absolute',
  left: 14,
  top: '50%',
  transform: 'translateY(-50%)',
  color: 'var(--text-tertiary, #86868b)',
  pointerEvents: 'none',
  display: 'flex',
  alignItems: 'center',
};

export const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChange,
  placeholder = 'Search...',
  className,
}) => {
  const [focused, setFocused] = useState(false);

  return (
    <div style={wrapperStyle} className={className}>
      <span style={iconStyle}>
        <Search size={18} strokeWidth={2} />
      </span>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        style={focused ? focusedInputStyle : inputStyle}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      />
    </div>
  );
};
