import React from 'react';
import { motion } from 'framer-motion';
import {
  formatPercent,
  ASSET_CLASS_COLORS,
  ASSET_CLASS_LABELS,
} from '../../utils/format';

export interface AllocationRow {
  asset_class: string;
  current_pct: number;
  target_pct: number;
}

interface AllocationTableProps {
  data: AllocationRow[];
  tolerance?: number;
}

const thStyle: React.CSSProperties = {
  padding: '10px 14px',
  textAlign: 'left',
  fontSize: 12,
  fontWeight: 600,
  letterSpacing: '0.02em',
  textTransform: 'uppercase',
  color: 'var(--text-tertiary, #86868b)',
  borderBottom: '1px solid var(--border, rgba(0,0,0,0.08))',
};

const tdStyle: React.CSSProperties = {
  padding: '12px 14px',
  fontSize: 14,
  color: 'var(--text-primary, #1d1d1f)',
  borderBottom: '0.5px solid var(--border, rgba(0,0,0,0.06))',
};

export const AllocationTable: React.FC<AllocationTableProps> = ({
  data,
  tolerance = 2,
}) => {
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
            <th style={thStyle}>Asset Class</th>
            <th style={{ ...thStyle, textAlign: 'right' }}>Current %</th>
            <th style={{ ...thStyle, textAlign: 'right' }}>Target %</th>
            <th style={{ ...thStyle, textAlign: 'right' }}>Delta</th>
          </tr>
        </thead>
        <tbody>
          {data.map((row, i) => {
            const delta = row.current_pct - row.target_pct;
            const withinTolerance = Math.abs(delta) <= tolerance;
            const deltaColor = withinTolerance
              ? '#34C759'
              : delta > 0
                ? '#FF9500'
                : '#FF3B30';
            const acColor =
              ASSET_CLASS_COLORS[row.asset_class] || ASSET_CLASS_COLORS.other;

            return (
              <motion.tr
                key={row.asset_class}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.25, delay: i * 0.05 }}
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
                <td style={tdStyle}>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <span
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: '50%',
                        backgroundColor: acColor,
                        flexShrink: 0,
                      }}
                    />
                    <span style={{ fontWeight: 500 }}>
                      {ASSET_CLASS_LABELS[row.asset_class] || row.asset_class}
                    </span>
                  </span>
                </td>
                <td
                  style={{
                    ...tdStyle,
                    textAlign: 'right',
                    fontVariantNumeric: 'tabular-nums',
                    fontWeight: 500,
                  }}
                >
                  {formatPercent(row.current_pct)}
                </td>
                <td
                  style={{
                    ...tdStyle,
                    textAlign: 'right',
                    fontVariantNumeric: 'tabular-nums',
                    fontWeight: 500,
                  }}
                >
                  {formatPercent(row.target_pct)}
                </td>
                <td
                  style={{
                    ...tdStyle,
                    textAlign: 'right',
                    fontVariantNumeric: 'tabular-nums',
                    fontWeight: 600,
                    color: deltaColor,
                  }}
                >
                  {delta >= 0 ? '+' : ''}
                  {formatPercent(delta)}
                </td>
              </motion.tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
