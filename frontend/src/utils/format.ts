export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value)
}

export function formatPercent(value: number, decimals = 1): string {
  return `${value.toFixed(decimals)}%`
}

export function formatNumber(value: number, decimals = 0): string {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value)
}

export function formatDate(date: string): string {
  return new Date(date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function formatCompactCurrency(value: number): string {
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`
  if (value >= 1_000) return `$${(value / 1_000).toFixed(0)}K`
  return formatCurrency(value)
}

export function cn(...classes: (string | undefined | false)[]): string {
  return classes.filter(Boolean).join(' ')
}

export const ASSET_CLASS_COLORS: Record<string, string> = {
  equity: '#0071e3',
  fixed_income: '#5856D6',
  cash: '#34C759',
  alternative: '#FF9500',
  real_estate: '#AF52DE',
  commodity: '#FF6B35',
  crypto: '#5AC8FA',
  other: '#86868b',
}

export const ASSET_CLASS_LABELS: Record<string, string> = {
  equity: 'Equity',
  fixed_income: 'Fixed Income',
  cash: 'Cash',
  alternative: 'Alternatives',
  real_estate: 'Real Estate',
  commodity: 'Commodities',
  crypto: 'Crypto',
  other: 'Other',
}
