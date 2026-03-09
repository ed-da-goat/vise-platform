import React from 'react';
import { Card } from '../components/ui/Card';
import { DonutChart } from '../components/charts/DonutChart';
import { ScoreGauge } from '../components/charts/ScoreGauge';
import { AllocationBar } from '../components/charts/AllocationBar';
import { ComparisonBar } from '../components/charts/ComparisonBar';
import { PerformanceLine } from '../components/charts/PerformanceLine';
import { HoldingsTable } from '../components/charts/HoldingsTable';
import { AllocationTable } from '../components/charts/AllocationTable';
import { TaxImpactChart } from '../components/charts/TaxImpactChart';
import { CashFlowChart } from '../components/charts/CashFlowChart';
import { RebalanceWaterfall } from '../components/charts/RebalanceWaterfall';

// --- Sample Data ---

const donutData = [
  { name: 'Equity', value: 450000 },
  { name: 'Fixed Income', value: 280000 },
  { name: 'Cash', value: 70000 },
  { name: 'Alternative', value: 120000 },
  { name: 'Real Estate', value: 80000 },
];

const allocationBarData = [
  { asset_class: 'equity', weight: 45 },
  { asset_class: 'fixed_income', weight: 28 },
  { asset_class: 'cash', weight: 7 },
  { asset_class: 'alternative', weight: 12 },
  { asset_class: 'real_estate', weight: 8 },
];

const comparisonData = [
  { category: 'Equity', current: 45, proposed: 55 },
  { category: 'Fixed Income', current: 28, proposed: 25 },
  { category: 'Cash', current: 7, proposed: 5 },
  { category: 'Alternatives', current: 12, proposed: 10 },
  { category: 'Real Estate', current: 8, proposed: 5 },
];

const performanceData = [
  { date: '2025-04-01', value: 100000, benchmark: 100000 },
  { date: '2025-05-01', value: 102400, benchmark: 101800 },
  { date: '2025-06-01', value: 105100, benchmark: 103200 },
  { date: '2025-07-01', value: 103800, benchmark: 102600 },
  { date: '2025-08-01', value: 107200, benchmark: 105100 },
  { date: '2025-09-01', value: 110500, benchmark: 106800 },
  { date: '2025-10-01', value: 108900, benchmark: 105400 },
  { date: '2025-11-01', value: 112300, benchmark: 108200 },
  { date: '2025-12-01', value: 115800, benchmark: 110900 },
  { date: '2026-01-01', value: 118200, benchmark: 112100 },
  { date: '2026-02-01', value: 121000, benchmark: 114500 },
  { date: '2026-03-01', value: 124500, benchmark: 116800 },
];

const holdingsData = [
  {
    ticker: 'VTI',
    security_name: 'Vanguard Total Stock Market ETF',
    asset_class: 'equity',
    quantity: 320,
    price: 265.42,
    market_value: 84934,
    weight_pct: 25.8,
    unrealized_gain_loss: 12450,
    expense_ratio: 0.03,
  },
  {
    ticker: 'VXUS',
    security_name: 'Vanguard Total International Stock ETF',
    asset_class: 'equity',
    quantity: 450,
    price: 61.28,
    market_value: 27576,
    weight_pct: 8.4,
    unrealized_gain_loss: -2180,
    expense_ratio: 0.07,
  },
  {
    ticker: 'AGG',
    security_name: 'iShares Core U.S. Aggregate Bond ETF',
    asset_class: 'fixed_income',
    quantity: 280,
    price: 98.75,
    market_value: 27650,
    weight_pct: 8.4,
    unrealized_gain_loss: 890,
    expense_ratio: 0.03,
  },
  {
    ticker: 'ARKK',
    security_name: 'ARK Innovation ETF',
    asset_class: 'equity',
    quantity: 150,
    price: 52.30,
    market_value: 7845,
    weight_pct: 2.4,
    unrealized_gain_loss: -4120,
    expense_ratio: 0.75,
  },
  {
    ticker: 'VNQ',
    security_name: 'Vanguard Real Estate ETF',
    asset_class: 'real_estate',
    quantity: 200,
    price: 84.60,
    market_value: 16920,
    weight_pct: 5.1,
    unrealized_gain_loss: 3200,
    expense_ratio: 0.12,
  },
];

const allocationTableData = [
  { asset_class: 'equity', current_pct: 45.2, target_pct: 50.0 },
  { asset_class: 'fixed_income', current_pct: 28.1, target_pct: 25.0 },
  { asset_class: 'cash', current_pct: 7.3, target_pct: 5.0 },
  { asset_class: 'alternative', current_pct: 11.6, target_pct: 12.0 },
  { asset_class: 'real_estate', current_pct: 7.8, target_pct: 8.0 },
];

const taxImpactData = {
  gains_realized: 18500,
  tax_liability: 5200,
  net_benefit: 13300,
};

const cashFlowData = [
  { date: 'Oct 2025', amount: 45000 },
  { date: 'Nov 2025', amount: 42000 },
  { date: 'Dec 2025', amount: 48000 },
  { date: 'Jan 2026', amount: 51000 },
  { date: 'Feb 2026', amount: 47000 },
  { date: 'Mar 2026', amount: 53000 },
];

const waterfallData = [
  { name: 'Starting', value: 500000, type: 'start' as const },
  { name: 'Equity Buy', value: 25000, type: 'increase' as const },
  { name: 'FI Sell', value: 15000, type: 'decrease' as const },
  { name: 'Cash Raise', value: 8000, type: 'decrease' as const },
  { name: 'Alt Buy', value: 12000, type: 'increase' as const },
  { name: 'Final', value: 514000, type: 'total' as const },
];

// --- Styles ---

const pageStyle: React.CSSProperties = {
  padding: '32px 40px',
  maxWidth: 1400,
  margin: '0 auto',
};

const headingStyle: React.CSSProperties = {
  fontSize: 34,
  fontWeight: 700,
  letterSpacing: '-0.025em',
  color: 'var(--text-primary, #1d1d1f)',
  marginBottom: 8,
};

const subtitleStyle: React.CSSProperties = {
  fontSize: 15,
  color: 'var(--text-secondary, #86868b)',
  marginBottom: 40,
};

const gridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(2, 1fr)',
  gap: 24,
};

const fullWidthStyle: React.CSSProperties = {
  gridColumn: '1 / -1',
};

const sectionTitleStyle: React.CSSProperties = {
  fontSize: 17,
  fontWeight: 600,
  color: 'var(--text-primary, #1d1d1f)',
  marginBottom: 20,
  letterSpacing: '-0.01em',
};

const chartContainerStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
};

export default function ChartDemo() {
  return (
    <div style={pageStyle}>
      <h1 style={headingStyle}>Chart Components</h1>
      <p style={subtitleStyle}>
        Financial visualization library with Recharts and Framer Motion
      </p>

      <div style={gridStyle}>
        {/* DonutChart */}
        <Card>
          <h3 style={sectionTitleStyle}>Donut Chart</h3>
          <div style={chartContainerStyle}>
            <DonutChart data={donutData} showLabels />
          </div>
        </Card>

        {/* ScoreGauge */}
        <Card>
          <h3 style={sectionTitleStyle}>Score Gauge</h3>
          <div style={chartContainerStyle}>
            <ScoreGauge score={72} label="Risk Score" size={200} />
          </div>
        </Card>

        {/* AllocationBar */}
        <Card>
          <h3 style={sectionTitleStyle}>Allocation Bar</h3>
          <AllocationBar data={allocationBarData} height={28} />
        </Card>

        {/* ComparisonBar */}
        <Card>
          <h3 style={sectionTitleStyle}>Comparison Bar</h3>
          <ComparisonBar data={comparisonData} height={280} />
        </Card>

        {/* PerformanceLine - full width */}
        <div style={fullWidthStyle}>
          <Card>
            <h3 style={sectionTitleStyle}>Performance Line</h3>
            <PerformanceLine
              data={performanceData}
              showBenchmark
              height={300}
            />
          </Card>
        </div>

        {/* HoldingsTable - full width */}
        <div style={fullWidthStyle}>
          <Card>
            <h3 style={sectionTitleStyle}>Holdings Table</h3>
            <HoldingsTable holdings={holdingsData} />
          </Card>
        </div>

        {/* AllocationTable - full width */}
        <div style={fullWidthStyle}>
          <Card>
            <h3 style={sectionTitleStyle}>Allocation Table</h3>
            <AllocationTable data={allocationTableData} tolerance={2} />
          </Card>
        </div>

        {/* TaxImpactChart */}
        <Card>
          <h3 style={sectionTitleStyle}>Tax Impact Chart</h3>
          <TaxImpactChart data={taxImpactData} height={260} />
        </Card>

        {/* CashFlowChart */}
        <Card>
          <h3 style={sectionTitleStyle}>Cash Flow Chart</h3>
          <CashFlowChart data={cashFlowData} height={260} />
        </Card>

        {/* RebalanceWaterfall - full width */}
        <div style={fullWidthStyle}>
          <Card>
            <h3 style={sectionTitleStyle}>Rebalance Waterfall</h3>
            <RebalanceWaterfall data={waterfallData} height={300} />
          </Card>
        </div>
      </div>
    </div>
  );
}
