import React from 'react';
import { motion } from 'framer-motion';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { formatCurrency, formatCompactCurrency } from '../../utils/format';

interface TaxImpactData {
  gains_realized: number;
  tax_liability: number;
  net_benefit: number;
}

interface TaxImpactChartProps {
  data: TaxImpactData;
  height?: number;
}

const BAR_COLORS: Record<string, string> = {
  'Gains Realized': '#FF3B30',
  'Tax Liability': '#FF9500',
  'Net Benefit': '#34C759',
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
  const item = payload[0];
  return (
    <div style={tooltipStyle}>
      <div
        style={{
          fontWeight: 600,
          marginBottom: 4,
          color: BAR_COLORS[item.payload.name] || '#1d1d1f',
        }}
      >
        {item.payload.name}
      </div>
      <div style={{ fontVariantNumeric: 'tabular-nums' }}>
        {formatCurrency(item.value)}
      </div>
    </div>
  );
};

export const TaxImpactChart: React.FC<TaxImpactChartProps> = ({
  data,
  height = 250,
}) => {
  const chartData = [
    { name: 'Gains Realized', value: data.gains_realized },
    { name: 'Tax Liability', value: data.tax_liability },
    { name: 'Net Benefit', value: data.net_benefit },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
    >
      <ResponsiveContainer width="100%" height={height}>
        <BarChart
          data={chartData}
          layout="horizontal"
          margin={{ top: 8, right: 12, bottom: 4, left: 12 }}
          barCategoryGap="30%"
        >
          <XAxis
            dataKey="name"
            axisLine={false}
            tickLine={false}
            tick={{
              fontSize: 12,
              fill: 'var(--text-tertiary, #86868b)',
            }}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tickFormatter={(v: number) => formatCompactCurrency(Math.abs(v))}
            tick={{
              fontSize: 11,
              fill: 'var(--text-tertiary, #86868b)',
            }}
            width={60}
          />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(0,0,0,0.03)' }} />
          <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={64}>
            {chartData.map((entry) => (
              <Cell
                key={entry.name}
                fill={BAR_COLORS[entry.name]}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </motion.div>
  );
};
