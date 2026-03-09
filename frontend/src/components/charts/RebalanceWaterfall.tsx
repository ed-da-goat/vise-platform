import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  ReferenceLine,
} from 'recharts';
import { formatCompactCurrency, formatCurrency } from '../../utils/format';

interface WaterfallEntry {
  name: string;
  value: number;
  type: 'start' | 'increase' | 'decrease' | 'total';
}

interface RebalanceWaterfallProps {
  data: WaterfallEntry[];
  height?: number;
}

const TYPE_COLORS: Record<string, string> = {
  start: '#86868b',
  increase: '#34C759',
  decrease: '#FF3B30',
  total: '#0071e3',
};

const tooltipStyle: React.CSSProperties = {
  backgroundColor: 'var(--bg-primary, #ffffff)',
  border: '0.5px solid var(--border, rgba(0,0,0,0.08))',
  borderRadius: 12,
  padding: '10px 14px',
  boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
  fontSize: 13,
  color: 'var(--text-primary, #1d1d1f)',
};

const CustomTooltip = ({ active, payload }: any) => {
  if (!active || !payload?.length) return null;
  const entry = payload[0]?.payload;
  if (!entry) return null;

  const color = TYPE_COLORS[entry.type] || '#1d1d1f';
  return (
    <div style={tooltipStyle}>
      <div style={{ fontWeight: 600, marginBottom: 4, color }}>
        {entry.name}
      </div>
      <div style={{ fontVariantNumeric: 'tabular-nums' }}>
        {entry.type === 'increase' && '+'}
        {entry.type === 'decrease' && '-'}
        {formatCurrency(Math.abs(entry.value))}
      </div>
    </div>
  );
};

export const RebalanceWaterfall: React.FC<RebalanceWaterfallProps> = ({
  data,
  height = 280,
}) => {
  const chartData = useMemo(() => {
    let runningTotal = 0;
    return data.map((entry) => {
      if (entry.type === 'start' || entry.type === 'total') {
        const base = 0;
        const top = entry.value;
        runningTotal = entry.value;
        return {
          name: entry.name,
          base,
          bar: top,
          value: entry.value,
          type: entry.type,
        };
      }

      const prevTotal = runningTotal;
      if (entry.type === 'increase') {
        runningTotal += entry.value;
        return {
          name: entry.name,
          base: prevTotal,
          bar: entry.value,
          value: entry.value,
          type: entry.type,
        };
      }

      // decrease
      runningTotal -= Math.abs(entry.value);
      return {
        name: entry.name,
        base: runningTotal,
        bar: Math.abs(entry.value),
        value: entry.value,
        type: entry.type,
      };
    });
  }, [data]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
    >
      <ResponsiveContainer width="100%" height={height}>
        <BarChart
          data={chartData}
          margin={{ top: 8, right: 12, bottom: 4, left: 12 }}
          barCategoryGap="20%"
        >
          <XAxis
            dataKey="name"
            axisLine={false}
            tickLine={false}
            tick={{
              fontSize: 11,
              fill: 'var(--text-tertiary, #86868b)',
            }}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tickFormatter={(v: number) => formatCompactCurrency(v)}
            tick={{
              fontSize: 11,
              fill: 'var(--text-tertiary, #86868b)',
            }}
            width={56}
          />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(0,0,0,0.03)' }} />
          <ReferenceLine y={0} stroke="var(--border, rgba(0,0,0,0.1))" />
          {/* Invisible base bar */}
          <Bar dataKey="base" stackId="stack" fill="transparent" radius={0} />
          {/* Visible portion */}
          <Bar dataKey="bar" stackId="stack" radius={[6, 6, 0, 0]} maxBarSize={56}>
            {chartData.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={TYPE_COLORS[entry.type]}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </motion.div>
  );
};
