import React from 'react';
import { motion } from 'framer-motion';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { formatCurrency, formatCompactCurrency } from '../../utils/format';

interface CashFlowDataPoint {
  date: string;
  amount: number;
}

interface CashFlowChartProps {
  data: CashFlowDataPoint[];
  height?: number;
}

const tooltipStyle: React.CSSProperties = {
  backgroundColor: 'var(--bg-primary, #ffffff)',
  border: '0.5px solid var(--border, rgba(0,0,0,0.08))',
  borderRadius: 12,
  padding: '10px 14px',
  boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
  fontSize: 13,
  color: 'var(--text-primary, #1d1d1f)',
};

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={tooltipStyle}>
      <div
        style={{
          fontSize: 11,
          fontWeight: 500,
          color: 'var(--text-tertiary, #86868b)',
          marginBottom: 4,
        }}
      >
        {label}
      </div>
      <div style={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
        {formatCurrency(payload[0].value)}
      </div>
    </div>
  );
};

export const CashFlowChart: React.FC<CashFlowChartProps> = ({
  data,
  height = 250,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
    >
      <ResponsiveContainer width="100%" height={height}>
        <AreaChart
          data={data}
          margin={{ top: 8, right: 12, bottom: 4, left: 12 }}
        >
          <defs>
            <linearGradient id="cashFlowGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0071e3" stopOpacity={0.15} />
              <stop offset="100%" stopColor="#0071e3" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="var(--border, rgba(0,0,0,0.06))"
            vertical={false}
          />
          <XAxis
            dataKey="date"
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
          <Tooltip content={<CustomTooltip />} />
          <Area
            type="monotone"
            dataKey="amount"
            stroke="#0071e3"
            strokeWidth={2.5}
            fill="url(#cashFlowGradient)"
            dot={false}
            activeDot={{
              r: 5,
              fill: '#0071e3',
              stroke: '#fff',
              strokeWidth: 2,
            }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </motion.div>
  );
};
