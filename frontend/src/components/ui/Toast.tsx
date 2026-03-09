import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
} from 'react';
import { motion, AnimatePresence } from 'framer-motion';

type ToastVariant = 'success' | 'error' | 'info' | 'warning';

interface ToastItem {
  id: string;
  message: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  addToast: (message: string, variant?: ToastVariant) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}

const variantConfig: Record<
  ToastVariant,
  { bg: string; border: string; color: string; icon: string }
> = {
  success: {
    bg: '#f0fdf4',
    border: 'rgba(52,199,89,0.3)',
    color: '#15803d',
    icon: '\u2713',
  },
  error: {
    bg: '#fef2f2',
    border: 'rgba(255,59,48,0.3)',
    color: '#dc2626',
    icon: '\u2715',
  },
  info: {
    bg: '#eff6ff',
    border: 'rgba(0,113,227,0.3)',
    color: '#0071e3',
    icon: '\u2139',
  },
  warning: {
    bg: '#fffbeb',
    border: 'rgba(255,149,0,0.3)',
    color: '#d97706',
    icon: '\u26A0',
  },
};

const containerStyle: React.CSSProperties = {
  position: 'fixed',
  top: 16,
  right: 16,
  zIndex: 2000,
  display: 'flex',
  flexDirection: 'column',
  gap: 8,
  pointerEvents: 'none',
};

const toastBaseStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  padding: '12px 16px',
  borderRadius: 'var(--radius-md, 12px)',
  fontSize: 14,
  fontWeight: 500,
  minWidth: 280,
  maxWidth: 400,
  pointerEvents: 'auto',
  boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
};

const iconStyle: React.CSSProperties = {
  width: 20,
  height: 20,
  borderRadius: '50%',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: 11,
  fontWeight: 700,
  flexShrink: 0,
};

const dismissStyle: React.CSSProperties = {
  marginLeft: 'auto',
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  fontSize: 14,
  opacity: 0.5,
  padding: '0 0 0 8px',
  lineHeight: 1,
  fontFamily: 'inherit',
};

const ToastMessage: React.FC<{
  toast: ToastItem;
  onDismiss: (id: string) => void;
}> = ({ toast, onDismiss }) => {
  const config = variantConfig[toast.variant];

  useEffect(() => {
    const timer = setTimeout(() => {
      onDismiss(toast.id);
    }, 4000);
    return () => clearTimeout(timer);
  }, [toast.id, onDismiss]);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 80, scale: 0.95 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 80, scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
      style={{
        ...toastBaseStyle,
        backgroundColor: config.bg,
        border: `1px solid ${config.border}`,
        color: config.color,
      }}
    >
      <span
        style={{
          ...iconStyle,
          backgroundColor: config.color,
          color: config.bg,
        }}
      >
        {config.icon}
      </span>
      <span style={{ flex: 1 }}>{toast.message}</span>
      <button
        style={{ ...dismissStyle, color: config.color }}
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss"
      >
        &#x2715;
      </button>
    </motion.div>
  );
};

let toastCounter = 0;

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const addToast = useCallback(
    (message: string, variant: ToastVariant = 'info') => {
      const id = `toast-${++toastCounter}-${Date.now()}`;
      setToasts((prev) => [...prev, { id, message, variant }]);
    },
    [],
  );

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      <div style={containerStyle}>
        <AnimatePresence mode="popLayout">
          {toasts.map((toast) => (
            <ToastMessage
              key={toast.id}
              toast={toast}
              onDismiss={removeToast}
            />
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
};
