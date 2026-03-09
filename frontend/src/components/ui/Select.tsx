import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps {
  label?: string;
  options: SelectOption[];
  value?: string;
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string;
  className?: string;
}

const fieldLabelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 13,
  fontWeight: 600,
  color: 'var(--text-primary, #1d1d1f)',
  marginBottom: 6,
  letterSpacing: '-0.01em',
};

const triggerBaseStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  width: '100%',
  height: 44,
  padding: '0 16px',
  backgroundColor: 'var(--bg-primary, #ffffff)',
  border: '1px solid #d2d2d7',
  borderRadius: 'var(--radius-md, 12px)',
  fontSize: 15,
  fontFamily: 'inherit',
  color: 'var(--text-primary, #1d1d1f)',
  cursor: 'pointer',
  outline: 'none',
  transition: 'border-color 200ms ease, box-shadow 200ms ease',
  letterSpacing: '-0.01em',
};

const triggerFocusStyle: React.CSSProperties = {
  borderColor: 'var(--accent, #0071e3)',
  boxShadow: '0 0 0 3px var(--accent-subtle, rgba(0,113,227,0.1))',
};

const triggerErrorStyle: React.CSSProperties = {
  borderColor: 'var(--destructive, #FF3B30)',
  boxShadow: '0 0 0 3px rgba(255,59,48,0.1)',
};

const panelStyle: React.CSSProperties = {
  position: 'absolute',
  top: 'calc(100% + 4px)',
  left: 0,
  right: 0,
  backgroundColor: 'var(--bg-primary, #ffffff)',
  borderRadius: 'var(--radius-md, 12px)',
  border: '1px solid var(--border, rgba(0,0,0,0.08))',
  boxShadow: '0 4px 24px rgba(0,0,0,0.08), 0 1px 4px rgba(0,0,0,0.04)',
  maxHeight: 240,
  overflowY: 'auto',
  zIndex: 50,
  padding: '4px 0',
};

const itemStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  height: 40,
  padding: '0 16px',
  fontSize: 15,
  color: 'var(--text-primary, #1d1d1f)',
  cursor: 'pointer',
  transition: 'background-color 150ms ease',
  userSelect: 'none',
};

const errorTextStyle: React.CSSProperties = {
  fontSize: 12,
  fontWeight: 400,
  color: 'var(--destructive, #FF3B30)',
  marginTop: 4,
  letterSpacing: '-0.01em',
};

const chevronStyle: React.CSSProperties = {
  width: 16,
  height: 16,
  flexShrink: 0,
  transition: 'transform 200ms ease',
};

export const Select: React.FC<SelectProps> = ({
  label,
  options,
  value,
  onChange,
  placeholder = 'Select...',
  error,
  className,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const selectedOption = options.find((opt) => opt.value === value);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (optionValue: string) => {
    onChange(optionValue);
    setIsOpen(false);
    setFocusedIndex(-1);
    triggerRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault();
        setIsOpen(true);
        setFocusedIndex(0);
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setFocusedIndex((prev) => Math.min(prev + 1, options.length - 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setFocusedIndex((prev) => Math.max(prev - 1, 0));
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        if (focusedIndex >= 0) {
          handleSelect(options[focusedIndex].value);
        }
        break;
      case 'Escape':
        e.preventDefault();
        setIsOpen(false);
        setFocusedIndex(-1);
        break;
    }
  };

  const getTriggerStyle = (): React.CSSProperties => {
    const style = { ...triggerBaseStyle };
    if (error) {
      Object.assign(style, triggerErrorStyle);
    } else if (isOpen) {
      Object.assign(style, triggerFocusStyle);
    }
    if (!selectedOption) {
      style.color = 'var(--text-secondary, #6e6e73)';
    }
    return style;
  };

  return (
    <div
      ref={containerRef}
      style={{ position: 'relative' }}
      className={className}
    >
      {label && <label style={fieldLabelStyle}>{label}</label>}
      <button
        ref={triggerRef}
        type="button"
        style={getTriggerStyle()}
        onClick={() => setIsOpen(!isOpen)}
        onKeyDown={handleKeyDown}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-invalid={!!error}
      >
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <svg
          style={{
            ...chevronStyle,
            transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
          }}
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4 6l4 4 4-4" />
        </svg>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            style={panelStyle}
            initial={{ opacity: 0, scale: 0.96, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -4 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            role="listbox"
          >
            {options.map((option, index) => (
              <div
                key={option.value}
                role="option"
                aria-selected={option.value === value}
                style={{
                  ...itemStyle,
                  backgroundColor:
                    index === focusedIndex
                      ? 'var(--bg-secondary, #f5f5f7)'
                      : option.value === value
                        ? 'var(--accent-subtle, rgba(0,113,227,0.1))'
                        : 'transparent',
                  fontWeight: option.value === value ? 600 : 400,
                }}
                onClick={() => handleSelect(option.value)}
                onMouseEnter={() => setFocusedIndex(index)}
                onMouseLeave={() => setFocusedIndex(-1)}
              >
                {option.label}
                {option.value === value && (
                  <svg
                    style={{ marginLeft: 'auto', width: 16, height: 16, color: 'var(--accent, #0071e3)' }}
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M3.5 8.5l3 3 6-7" />
                  </svg>
                )}
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {error && <p style={errorTextStyle}>{error}</p>}
    </div>
  );
};
