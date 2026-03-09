import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  formatCurrency,
  formatPercent,
  cn,
  ASSET_CLASS_COLORS,
  ASSET_CLASS_LABELS,
} from '../../utils/format';

export interface Holding {
  ticker?: string;
  security_name: string;
  asset_class: string;
  quantity?: number;
  price?: number;
  market_value: number;
  weight_pct?: number;
  unrealized_gain_loss?: number;
  expense_ratio?: number;
}

interface HoldingsTableProps {
  holdings: Holding[];
  onSort?: (key: string) => void;
}

type SortKey = keyof Holding;
type SortDir = 'asc' | 'desc';

const thStyle: React.CSSProperties = {
  padding: '10px 14px',
  textAlign: 'left',
  fontSize: 12,
  fontWeight: 600,
  letterSpacing: '0.02em',
  textTransform: 'uppercase',
  color: 'var(--text-tertiary, #86868b)',
  borderBottom: '1px solid var(--border, rgba(0,0,0,0.08))',
  cursor: 'pointer',
  userSelect: 'none',
  whiteSpace: 'nowrap',
};

const tdStyle: React.CSSProperties = {
  padding: '12px 14px',
  fontSize: 14,
  color: 'var(--text-primary, #1d1d1f)',
  borderBottom: '0.5px solid var(--border, rgba(0,0,0,0.06))',
};

const badgeStyle = (color: string): React.CSSProperties => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  padding: '2px 10px',
  borderRadius: 980,
  fontSize: 12,
  fontWeight: 500,
  backgroundColor: `${color}14`,
  color,
});

const COLUMNS: { key: SortKey; label: string; align?: string }[] = [
  { key: 'ticker', label: 'Ticker' },
  { key: 'security_name', label: 'Name' },
  { key: 'asset_class', label: 'Asset Class' },
  { key: 'quantity', label: 'Qty', align: 'right' },
  { key: 'price', label: 'Price', align: 'right' },
  { key: 'market_value', label: 'Mkt Value', align: 'right' },
  { key: 'weight_pct', label: 'Weight', align: 'right' },
  { key: 'unrealized_gain_loss', label: 'Gain/Loss', align: 'right' },
  { key: 'expense_ratio', label: 'Exp Ratio', align: 'right' },
];

export const HoldingsTable: React.FC<HoldingsTableProps> = ({
  holdings,
  onSort,
}) => {
  const [sortKey, setSortKey] = useState<SortKey>('market_value');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
    onSort?.(key);
  };

  const sorted = useMemo(() => {
    const copy = [...holdings];
    copy.sort((a, b) => {
      const aVal = a[sortKey] ?? '';
      const bVal = b[sortKey] ?? '';
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortDir === 'asc' ? aVal - bVal : bVal - aVal;
      }
      const aStr = String(aVal).toLowerCase();
      const bStr = String(bVal).toLowerCase();
      return sortDir === 'asc'
        ? aStr.localeCompare(bStr)
        : bStr.localeCompare(aStr);
    });
    return copy;
  }, [holdings, sortKey, sortDir]);

  const tableStyle: React.CSSProperties = {
    width: '100%',
    borderCollapse: 'collapse',
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, sans-serif',
  };

  const wrapperStyle: React.CSSProperties = {
    overflowX: 'auto',
    borderRadius: 'var(--radius-md, 12px)',
    border: '0.5px solid var(--border, rgba(0,0,0,0.08))',
  };

  return (
    <div style={wrapperStyle}>
      <table style={tableStyle}>
        <thead>
          <tr>
            {COLUMNS.map((col) => (
              <th
                key={col.key}
                style={{
                  ...thStyle,
                  textAlign: (col.align as React.CSSProperties['textAlign']) || 'left',
                }}
                onClick={() => handleSort(col.key)}
              >
                {col.label}
                {sortKey === col.key && (
                  <span style={{ marginLeft: 4, fontSize: 10 }}>
                    {sortDir === 'asc' ? '\u25B2' : '\u25BC'}
                  </span>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <AnimatePresence mode="popLayout">
          <tbody>
            {sorted.map((h, i) => {
              const gainLoss = h.unrealized_gain_loss ?? 0;
              const gainColor =
                gainLoss > 0
                  ? '#34C759'
                  : gainLoss < 0
                    ? '#FF3B30'
                    : 'var(--text-primary, #1d1d1f)';
              const expenseHigh = (h.expense_ratio ?? 0) > 0.5;
              const acColor =
                ASSET_CLASS_COLORS[h.asset_class] || ASSET_CLASS_COLORS.other;

              return (
                <motion.tr
                  key={h.ticker || h.security_name}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, delay: i * 0.03 }}
                  style={{ transition: 'background 200ms' }}
                  onMouseEnter={(e) =>
                    ((e.currentTarget as HTMLElement).style.backgroundColor =
                      'var(--bg-hover, rgba(0,0,0,0.02))')
                  }
                  onMouseLeave={(e) =>
                    ((e.currentTarget as HTMLElement).style.backgroundColor =
                      'transparent')
                  }
                >
                  <td style={{ ...tdStyle, fontWeight: 600, fontFamily: 'monospace' }}>
                    {h.ticker || '--'}
                  </td>
                  <td style={{ ...tdStyle, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {h.security_name}
                  </td>
                  <td style={tdStyle}>
                    <span style={badgeStyle(acColor)}>
                      <span
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          backgroundColor: acColor,
                          flexShrink: 0,
                        }}
                      />
                      {ASSET_CLASS_LABELS[h.asset_class] || h.asset_class}
                    </span>
                  </td>
                  <td style={{ ...tdStyle, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                    {h.quantity != null ? h.quantity.toLocaleString() : '--'}
                  </td>
                  <td style={{ ...tdStyle, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                    {h.price != null ? formatCurrency(h.price) : '--'}
                  </td>
                  <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                    {formatCurrency(h.market_value)}
                  </td>
                  <td style={{ ...tdStyle, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                    {h.weight_pct != null ? formatPercent(h.weight_pct) : '--'}
                  </td>
                  <td
                    style={{
                      ...tdStyle,
                      textAlign: 'right',
                      color: gainColor,
                      fontWeight: 600,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {h.unrealized_gain_loss != null
                      ? `${gainLoss >= 0 ? '+' : ''}${formatCurrency(gainLoss)}`
                      : '--'}
                  </td>
                  <td
                    style={{
                      ...tdStyle,
                      textAlign: 'right',
                      color: expenseHigh
                        ? '#FF9500'
                        : 'var(--text-primary, #1d1d1f)',
                      fontWeight: expenseHigh ? 600 : 400,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {h.expense_ratio != null
                      ? `${h.expense_ratio.toFixed(2)}%${expenseHigh ? ' !' : ''}`
                      : '--'}
                  </td>
                </motion.tr>
              );
            })}
          </tbody>
        </AnimatePresence>
      </table>
    </div>
  );
};
