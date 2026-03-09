import React from 'react';

interface Column<T> {
  key: string;
  label: string;
  sortable?: boolean;
  render?: (value: unknown, row: T) => React.ReactNode;
}

interface TableProps<T> {
  columns: Column<T>[];
  data: T[];
  onSort?: (key: string) => void;
  sortKey?: string;
  sortDir?: 'asc' | 'desc';
}

const tableStyle: React.CSSProperties = {
  width: '100%',
  borderCollapse: 'collapse',
  fontSize: 14,
  fontFamily: 'inherit',
};

const theadStyle: React.CSSProperties = {
  position: 'sticky',
  top: 0,
  zIndex: 1,
};

const thStyle: React.CSSProperties = {
  textAlign: 'left',
  padding: '0 16px',
  height: 44,
  fontSize: 12,
  fontWeight: 600,
  color: 'var(--text-secondary, #6e6e73)',
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
  borderBottom: '1px solid var(--divider, #f0f0f0)',
  backgroundColor: 'var(--bg-primary, #ffffff)',
  whiteSpace: 'nowrap',
  userSelect: 'none',
};

const thSortableStyle: React.CSSProperties = {
  ...thStyle,
  cursor: 'pointer',
};

const trStyle: React.CSSProperties = {
  height: 52,
  borderBottom: '1px solid var(--divider, #f0f0f0)',
  transition: 'background-color 150ms ease',
};

const tdStyle: React.CSSProperties = {
  padding: '0 16px',
  color: 'var(--text-primary, #1d1d1f)',
  whiteSpace: 'nowrap',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  maxWidth: 300,
};

const chevronStyle: React.CSSProperties = {
  display: 'inline-block',
  marginLeft: 4,
  fontSize: 10,
  transition: 'transform 200ms ease',
};

const emptyStyle: React.CSSProperties = {
  textAlign: 'center',
  padding: '40px 16px',
  color: 'var(--text-tertiary, #86868b)',
  fontSize: 14,
};

function getNestedValue(obj: unknown, path: string): unknown {
  return path.split('.').reduce((acc: unknown, part: string) => {
    if (acc && typeof acc === 'object' && part in (acc as Record<string, unknown>)) {
      return (acc as Record<string, unknown>)[part];
    }
    return undefined;
  }, obj);
}

export function Table<T extends Record<string, unknown>>({
  columns,
  data,
  onSort,
  sortKey,
  sortDir,
}: TableProps<T>) {
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={tableStyle}>
        <thead style={theadStyle}>
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                style={col.sortable ? thSortableStyle : thStyle}
                onClick={
                  col.sortable && onSort
                    ? () => onSort(col.key)
                    : undefined
                }
              >
                {col.label}
                {col.sortable && sortKey === col.key && (
                  <span
                    style={{
                      ...chevronStyle,
                      transform:
                        sortDir === 'desc' ? 'rotate(180deg)' : 'rotate(0deg)',
                    }}
                  >
                    &#9650;
                  </span>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.length === 0 ? (
            <tr>
              <td style={emptyStyle} colSpan={columns.length}>
                No data available
              </td>
            </tr>
          ) : (
            data.map((row, idx) => (
              <tr
                key={idx}
                style={trStyle}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLTableRowElement).style.backgroundColor =
                    'var(--bg-secondary, #f5f5f7)';
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLTableRowElement).style.backgroundColor =
                    'transparent';
                }}
              >
                {columns.map((col) => (
                  <td key={col.key} style={tdStyle}>
                    {col.render
                      ? col.render(getNestedValue(row, col.key), row)
                      : String(getNestedValue(row, col.key) ?? '')}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
