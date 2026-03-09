import React, { useState } from 'react';

interface InputProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: 'text' | 'email' | 'password' | 'number' | 'tel' | 'url' | 'textarea';
  error?: string;
  disabled?: boolean;
  className?: string;
}

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 13,
  fontWeight: 600,
  color: 'var(--text-secondary, #6e6e73)',
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
  marginBottom: 6,
};

const inputBaseStyle: React.CSSProperties = {
  width: '100%',
  height: 44,
  borderRadius: 'var(--radius-md, 12px)',
  border: '1px solid #d2d2d7',
  padding: '0 14px',
  fontSize: 15,
  fontFamily: 'inherit',
  color: 'var(--text-primary, #1d1d1f)',
  backgroundColor: 'var(--bg-primary, #ffffff)',
  outline: 'none',
  transition: 'border-color 200ms ease, box-shadow 200ms ease',
  boxSizing: 'border-box',
};

const textareaBaseStyle: React.CSSProperties = {
  ...inputBaseStyle,
  height: 'auto',
  minHeight: 100,
  padding: '10px 14px',
  resize: 'vertical',
  lineHeight: 1.5,
};

const focusBoxShadow = '0 0 0 4px rgba(0,113,227,0.3)';
const focusBorderColor = 'var(--accent, #0071e3)';

const errorBorderColor = 'var(--destructive, #FF3B30)';
const errorBoxShadow = '0 0 0 4px rgba(255,59,48,0.15)';

const errorTextStyle: React.CSSProperties = {
  fontSize: 13,
  color: 'var(--destructive, #FF3B30)',
  marginTop: 4,
};

const disabledStyle: React.CSSProperties = {
  opacity: 0.5,
  cursor: 'not-allowed',
  backgroundColor: 'var(--bg-secondary, #f5f5f7)',
};

const wrapperStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
};

export const Input: React.FC<InputProps> = ({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  error,
  disabled = false,
  className,
}) => {
  const [focused, setFocused] = useState(false);

  const getInputStyle = (): React.CSSProperties => {
    const base = type === 'textarea' ? textareaBaseStyle : inputBaseStyle;
    return {
      ...base,
      ...(focused && !error
        ? { borderColor: focusBorderColor, boxShadow: focusBoxShadow }
        : {}),
      ...(error
        ? { borderColor: errorBorderColor, boxShadow: focused ? errorBoxShadow : 'none' }
        : {}),
      ...(disabled ? disabledStyle : {}),
    };
  };

  const sharedProps = {
    value,
    onChange: (
      e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
    ) => onChange(e.target.value),
    placeholder,
    disabled,
    onFocus: () => setFocused(true),
    onBlur: () => setFocused(false),
    style: getInputStyle(),
  };

  return (
    <div style={wrapperStyle} className={className}>
      {label && <label style={labelStyle}>{label}</label>}
      {type === 'textarea' ? (
        <textarea {...sharedProps} />
      ) : (
        <input type={type} {...sharedProps} />
      )}
      {error && <span style={errorTextStyle}>{error}</span>}
    </div>
  );
};
