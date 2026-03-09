import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ChevronLeft, ChevronRight, Check, User,
  Shield, BarChart3, Sliders, Ban, ClipboardCheck,
} from 'lucide-react'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { Breadcrumbs } from '../components/ui/Breadcrumbs'
import { AllocationBar } from '../components/charts/AllocationBar'
import api from '../utils/api'
import { formatPercent, ASSET_CLASS_LABELS, ASSET_CLASS_COLORS } from '../utils/format'
import type { Client, RiskProfile, AssetClass } from '../types'

const STEPS = [
  { key: 'client', label: 'Client', icon: User },
  { key: 'risk', label: 'Risk Profile', icon: Shield },
  { key: 'allocation', label: 'Allocation', icon: BarChart3 },
  { key: 'factors', label: 'Factor Tilts', icon: Sliders },
  { key: 'restrictions', label: 'Restrictions', icon: Ban },
  { key: 'review', label: 'Review', icon: ClipboardCheck },
]

const RISK_PROFILES: { value: RiskProfile; label: string; description: string; color: string }[] = [
  { value: 'conservative', label: 'Conservative', description: 'Focus on capital preservation with steady income', color: '#34C759' },
  { value: 'moderate_conservative', label: 'Moderate Conservative', description: 'Balanced approach leaning toward stability', color: '#30D158' },
  { value: 'moderate', label: 'Moderate', description: 'Equal balance between growth and income', color: '#0071e3' },
  { value: 'moderate_aggressive', label: 'Moderate Aggressive', description: 'Growth-oriented with some income', color: '#FF9500' },
  { value: 'aggressive', label: 'Aggressive', description: 'Maximum growth potential, higher volatility', color: '#FF3B30' },
]

const DEFAULT_ALLOCATIONS: Record<RiskProfile, Record<AssetClass, number>> = {
  conservative: { equity: 20, fixed_income: 70, cash: 10, alternative: 0, real_estate: 0, commodity: 0, crypto: 0, other: 0 },
  moderate_conservative: { equity: 35, fixed_income: 50, cash: 10, alternative: 5, real_estate: 0, commodity: 0, crypto: 0, other: 0 },
  moderate: { equity: 50, fixed_income: 40, cash: 5, alternative: 5, real_estate: 0, commodity: 0, crypto: 0, other: 0 },
  moderate_aggressive: { equity: 70, fixed_income: 20, cash: 5, alternative: 5, real_estate: 0, commodity: 0, crypto: 0, other: 0 },
  aggressive: { equity: 90, fixed_income: 5, cash: 5, alternative: 0, real_estate: 0, commodity: 0, crypto: 0, other: 0 },
}

const FACTOR_KEYS = ['value', 'growth', 'momentum', 'quality', 'low_vol', 'dividend'] as const

const SECTOR_OPTIONS = [
  'Energy', 'Materials', 'Industrials', 'Consumer Discretionary',
  'Consumer Staples', 'Health Care', 'Financials', 'Technology',
  'Communication Services', 'Utilities', 'Real Estate',
]

const MAIN_ASSET_CLASSES: AssetClass[] = ['equity', 'fixed_income', 'cash', 'alternative']

const pageStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 24,
  maxWidth: 800,
}

const backRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 16,
}

const backButtonStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
  background: 'none',
  border: 'none',
  color: 'var(--accent, #0071e3)',
  fontSize: 15,
  fontWeight: 500,
  cursor: 'pointer',
  padding: '4px 0',
  fontFamily: 'inherit',
  letterSpacing: '-0.01em',
}

const titleStyle: React.CSSProperties = {
  fontSize: 28,
  fontWeight: 700,
  letterSpacing: '-0.03em',
  color: 'var(--text-primary)',
  margin: 0,
}

const stepIndicatorStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 0,
  marginBottom: 8,
}

const stepDotStyle = (state: 'completed' | 'active' | 'upcoming'): React.CSSProperties => ({
  width: 36,
  height: 36,
  borderRadius: '50%',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: 14,
  fontWeight: 600,
  fontFamily: 'inherit',
  transition: 'all 300ms ease',
  backgroundColor: state === 'completed'
    ? 'var(--accent, #0071e3)'
    : state === 'active'
      ? 'var(--accent, #0071e3)'
      : 'var(--bg-secondary, #f5f5f7)',
  color: state === 'completed' || state === 'active'
    ? '#ffffff'
    : 'var(--text-tertiary, #86868b)',
  border: state === 'active'
    ? '2px solid var(--accent, #0071e3)'
    : 'none',
  boxShadow: state === 'active'
    ? '0 0 0 4px rgba(0,113,227,0.15)'
    : 'none',
  flexShrink: 0,
})

const stepLineStyle = (isCompleted: boolean): React.CSSProperties => ({
  flex: 1,
  height: 2,
  backgroundColor: isCompleted
    ? 'var(--accent, #0071e3)'
    : 'var(--divider, #f0f0f0)',
  transition: 'background-color 300ms ease',
  margin: '0 4px',
})

const stepLabelRowStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  marginTop: 8,
}

const stepLabelStyle = (isActive: boolean): React.CSSProperties => ({
  fontSize: 11,
  fontWeight: isActive ? 600 : 400,
  color: isActive ? 'var(--accent, #0071e3)' : 'var(--text-tertiary, #86868b)',
  textAlign: 'center',
  width: 36,
  letterSpacing: '-0.01em',
  flexShrink: 0,
})

const actionsStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  marginTop: 16,
}

const riskCardsGridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(1, 1fr)',
  gap: 12,
}

const riskCardStyle = (isSelected: boolean, color: string): React.CSSProperties => ({
  display: 'flex',
  alignItems: 'center',
  gap: 16,
  padding: '16px 20px',
  borderRadius: 16,
  border: isSelected ? `2px solid ${color}` : '1px solid var(--border, rgba(0,0,0,0.08))',
  backgroundColor: isSelected ? `${color}08` : 'var(--bg-primary, #ffffff)',
  cursor: 'pointer',
  transition: 'all 200ms ease',
})

const riskDotStyle = (color: string): React.CSSProperties => ({
  width: 12,
  height: 12,
  borderRadius: '50%',
  backgroundColor: color,
  flexShrink: 0,
})

const allocationRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '12px 0',
  borderBottom: '0.5px solid var(--border, rgba(0,0,0,0.06))',
}

const allocationLabelStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  fontSize: 15,
  fontWeight: 500,
  color: 'var(--text-primary)',
}

const allocationInputStyle: React.CSSProperties = {
  width: 80,
  height: 36,
  borderRadius: 10,
  border: '1px solid #d2d2d7',
  padding: '0 10px',
  fontSize: 15,
  fontWeight: 600,
  fontFamily: 'inherit',
  textAlign: 'right',
  color: 'var(--text-primary)',
  backgroundColor: 'var(--bg-primary, #ffffff)',
  outline: 'none',
  fontVariantNumeric: 'tabular-nums',
}

const totalRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '16px 0 0',
  fontSize: 15,
  fontWeight: 700,
}

const sliderTrackStyle: React.CSSProperties = {
  width: '100%',
  height: 6,
  borderRadius: 3,
  appearance: 'none',
  WebkitAppearance: 'none',
  backgroundColor: 'var(--divider, #f0f0f0)',
  outline: 'none',
  cursor: 'pointer',
}

const factorRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 16,
  padding: '14px 0',
  borderBottom: '0.5px solid var(--border, rgba(0,0,0,0.06))',
}

const factorNameStyle: React.CSSProperties = {
  fontSize: 15,
  fontWeight: 500,
  color: 'var(--text-primary)',
  width: 100,
  textTransform: 'capitalize',
  flexShrink: 0,
}

const factorValueDisplayStyle: React.CSSProperties = {
  fontSize: 15,
  fontWeight: 600,
  color: 'var(--accent, #0071e3)',
  width: 50,
  textAlign: 'right',
  fontVariantNumeric: 'tabular-nums',
  flexShrink: 0,
}

const sectorCheckboxRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  padding: '8px 0',
}

const checkboxStyle = (isChecked: boolean): React.CSSProperties => ({
  width: 20,
  height: 20,
  borderRadius: 6,
  border: isChecked ? 'none' : '1.5px solid #d2d2d7',
  backgroundColor: isChecked ? '#FF3B30' : 'transparent',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  transition: 'all 200ms ease',
  flexShrink: 0,
})

const reviewRowStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  padding: '10px 0',
  borderBottom: '0.5px solid var(--border, rgba(0,0,0,0.06))',
}

const reviewLabelStyle: React.CSSProperties = {
  fontSize: 14,
  fontWeight: 500,
  color: 'var(--text-secondary, #6e6e73)',
}

const reviewValueStyle: React.CSSProperties = {
  fontSize: 14,
  fontWeight: 600,
  color: 'var(--text-primary)',
}

const sectionTitleStyle: React.CSSProperties = {
  fontSize: 15,
  fontWeight: 600,
  color: 'var(--text-primary)',
  margin: '0 0 12px',
  letterSpacing: '-0.01em',
}

const pageVariants = {
  enter: { opacity: 0, x: 20 },
  center: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -20 },
}

export default function PortfolioBuilderPage() {
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [saving, setSaving] = useState(false)

  // Step 1: Client + Name
  const [clients, setClients] = useState<Client[]>([])
  const [selectedClientId, setSelectedClientId] = useState('')
  const [portfolioName, setPortfolioName] = useState('')

  // Step 2: Risk Profile
  const [riskProfile, setRiskProfile] = useState<RiskProfile>('moderate')

  // Step 3: Allocation
  const [allocations, setAllocations] = useState<Record<AssetClass, number>>(
    { ...DEFAULT_ALLOCATIONS.moderate }
  )

  // Step 4: Factor Tilts
  const [factorTilts, setFactorTilts] = useState<Record<string, number>>({
    value: 0,
    growth: 0,
    momentum: 0,
    quality: 0,
    low_vol: 0,
    dividend: 0,
  })

  // Step 5: Restrictions
  const [excludedTickers, setExcludedTickers] = useState('')
  const [excludedSectors, setExcludedSectors] = useState<string[]>([])

  // Fetch clients for selection
  useEffect(() => {
    async function fetchClients() {
      try {
        const res = await api.get<Client[]>('/clients')
        const data = Array.isArray(res.data) ? res.data : []
        setClients(data)
      } catch {
        setClients([])
      }
    }
    fetchClients()
  }, [])

  // When risk profile changes, update allocations
  useEffect(() => {
    setAllocations({ ...DEFAULT_ALLOCATIONS[riskProfile] })
  }, [riskProfile])

  const allocationTotal = Object.values(allocations).reduce((s, v) => s + v, 0)
  const allocationValid = Math.abs(allocationTotal - 100) < 0.5

  const allocationBarData = MAIN_ASSET_CLASSES
    .filter((ac) => allocations[ac] > 0)
    .map((ac) => ({ asset_class: ac, weight: allocations[ac] }))

  const handleAllocationChange = (ac: AssetClass, val: string) => {
    const num = parseFloat(val) || 0
    setAllocations((prev) => ({ ...prev, [ac]: Math.max(0, Math.min(100, num)) }))
  }

  const toggleSector = (sector: string) => {
    setExcludedSectors((prev) =>
      prev.includes(sector) ? prev.filter((s) => s !== sector) : [...prev, sector]
    )
  }

  const canProceed = (): boolean => {
    switch (step) {
      case 0: return portfolioName.trim().length > 0
      case 1: return true
      case 2: return allocationValid
      case 3: return true
      case 4: return true
      case 5: return true
      default: return false
    }
  }

  const handleNext = () => {
    if (step < STEPS.length - 1) setStep(step + 1)
  }

  const handleBack = () => {
    if (step > 0) setStep(step - 1)
  }

  const handleCreate = async () => {
    setSaving(true)
    try {
      const tickers = excludedTickers
        .split(/[,\s]+/)
        .map((t) => t.trim().toUpperCase())
        .filter((t) => t.length > 0)

      const body = {
        client_id: selectedClientId || undefined,
        name: portfolioName,
        portfolio_type: 'proposed' as const,
        status: 'draft' as const,
        risk_profile: riskProfile,
        factor_tilts: factorTilts,
        restrictions: {
          excluded_tickers: tickers.length > 0 ? tickers : undefined,
          excluded_sectors: excludedSectors.length > 0 ? excludedSectors : undefined,
        },
        target_allocations: allocations,
      }

      const res = await api.post('/portfolios', body)
      const newId = res.data?.id
      navigate(newId ? `/portfolios/${newId}` : '/portfolios')
    } catch {
      // Stay on page
    } finally {
      setSaving(false)
    }
  }

  const clientOptions = [
    { value: '', label: 'No client (standalone)' },
    ...clients.map((c) => ({
      value: c.id,
      label: `${c.first_name} ${c.last_name}${c.company_name ? ` - ${c.company_name}` : ''}`,
    })),
  ]

  return (
    <div style={pageStyle}>
      {/* Back / Breadcrumbs */}
      <div style={backRowStyle}>
        <button style={backButtonStyle} onClick={() => navigate('/portfolios')}>
          <ChevronLeft size={18} strokeWidth={2} />
          Portfolios
        </button>
        <Breadcrumbs
          items={[
            { label: 'Dashboard', href: '/' },
            { label: 'Portfolios', href: '/portfolios' },
            { label: 'New Portfolio' },
          ]}
        />
      </div>

      <h1 style={titleStyle}>Build Portfolio</h1>

      {/* Step Indicator */}
      <div>
        <div style={stepIndicatorStyle}>
          {STEPS.map((s, i) => {
            const state = i < step ? 'completed' : i === step ? 'active' : 'upcoming'
            return (
              <div key={s.key} style={{ display: 'contents' }}>
                <motion.div
                  style={stepDotStyle(state)}
                  animate={{
                    scale: state === 'active' ? 1 : 1,
                    backgroundColor: state === 'completed' || state === 'active'
                      ? 'var(--accent, #0071e3)'
                      : 'var(--bg-secondary, #f5f5f7)',
                  }}
                  transition={{ duration: 0.3 }}
                >
                  {state === 'completed' ? (
                    <Check size={16} strokeWidth={2.5} />
                  ) : (
                    i + 1
                  )}
                </motion.div>
                {i < STEPS.length - 1 && (
                  <div style={stepLineStyle(i < step)} />
                )}
              </div>
            )
          })}
        </div>
        <div style={stepLabelRowStyle}>
          {STEPS.map((s, i) => (
            <span key={s.key} style={stepLabelStyle(i === step)}>{s.label}</span>
          ))}
        </div>
      </div>

      {/* Step Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          variants={pageVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.25, ease: 'easeOut' }}
        >
          {/* Step 1: Client + Name */}
          {step === 0 && (
            <Card>
              <h3 style={sectionTitleStyle}>Portfolio Details</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <Input
                  label="Portfolio Name"
                  value={portfolioName}
                  onChange={setPortfolioName}
                  placeholder="e.g., Growth Portfolio 2024"
                />
                <Select
                  label="Client (optional)"
                  options={clientOptions}
                  value={selectedClientId}
                  onChange={setSelectedClientId}
                  placeholder="Select a client..."
                />
              </div>
            </Card>
          )}

          {/* Step 2: Risk Profile */}
          {step === 1 && (
            <Card>
              <h3 style={sectionTitleStyle}>Select Risk Profile</h3>
              <div style={riskCardsGridStyle}>
                {RISK_PROFILES.map((rp) => (
                  <motion.div
                    key={rp.value}
                    style={riskCardStyle(riskProfile === rp.value, rp.color)}
                    onClick={() => setRiskProfile(rp.value)}
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.99 }}
                  >
                    <div style={riskDotStyle(rp.color)} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 2 }}>
                        {rp.label}
                      </div>
                      <div style={{ fontSize: 13, color: 'var(--text-secondary, #6e6e73)' }}>
                        {rp.description}
                      </div>
                    </div>
                    {riskProfile === rp.value && (
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: '50%',
                          backgroundColor: rp.color,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Check size={14} color="#fff" strokeWidth={2.5} />
                      </motion.div>
                    )}
                  </motion.div>
                ))}
              </div>
            </Card>
          )}

          {/* Step 3: Allocation */}
          {step === 2 && (
            <Card>
              <h3 style={sectionTitleStyle}>Target Allocation</h3>
              <div style={{ marginBottom: 20 }}>
                <AllocationBar data={allocationBarData} height={24} />
              </div>
              {MAIN_ASSET_CLASSES.map((ac) => (
                <div key={ac} style={allocationRowStyle}>
                  <div style={allocationLabelStyle}>
                    <div style={{
                      width: 10,
                      height: 10,
                      borderRadius: '50%',
                      backgroundColor: ASSET_CLASS_COLORS[ac],
                      flexShrink: 0,
                    }} />
                    {ASSET_CLASS_LABELS[ac]}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step={1}
                      value={allocations[ac]}
                      onChange={(e) => handleAllocationChange(ac, e.target.value)}
                      style={allocationInputStyle}
                    />
                    <span style={{ fontSize: 14, color: 'var(--text-secondary)', width: 16 }}>%</span>
                  </div>
                </div>
              ))}
              <div style={totalRowStyle}>
                <span style={{ color: allocationValid ? '#34C759' : '#FF3B30' }}>Total</span>
                <span style={{ color: allocationValid ? '#34C759' : '#FF3B30', fontVariantNumeric: 'tabular-nums' }}>
                  {formatPercent(allocationTotal, 0)}
                </span>
              </div>
              {!allocationValid && (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  style={{ fontSize: 13, color: '#FF3B30', margin: '8px 0 0' }}
                >
                  Allocation must total 100%.
                </motion.p>
              )}
            </Card>
          )}

          {/* Step 4: Factor Tilts */}
          {step === 3 && (
            <Card>
              <h3 style={sectionTitleStyle}>Factor Tilts</h3>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '0 0 16px' }}>
                Adjust factor exposures. Positive values overweight, negative values underweight.
              </p>
              <style>{`
                input[type="range"]::-webkit-slider-thumb {
                  -webkit-appearance: none;
                  width: 18px;
                  height: 18px;
                  border-radius: 50%;
                  background: var(--accent, #0071e3);
                  cursor: pointer;
                  border: 2px solid #ffffff;
                  box-shadow: 0 1px 4px rgba(0,0,0,0.2);
                }
                input[type="range"]::-moz-range-thumb {
                  width: 18px;
                  height: 18px;
                  border-radius: 50%;
                  background: var(--accent, #0071e3);
                  cursor: pointer;
                  border: 2px solid #ffffff;
                  box-shadow: 0 1px 4px rgba(0,0,0,0.2);
                }
              `}</style>
              {FACTOR_KEYS.map((factor) => (
                <div key={factor} style={factorRowStyle}>
                  <span style={factorNameStyle}>{factor.replace(/_/g, ' ')}</span>
                  <div style={{ flex: 1 }}>
                    <input
                      type="range"
                      min={-10}
                      max={10}
                      step={1}
                      value={factorTilts[factor]}
                      onChange={(e) =>
                        setFactorTilts((prev) => ({ ...prev, [factor]: parseInt(e.target.value) }))
                      }
                      style={sliderTrackStyle}
                    />
                  </div>
                  <span style={factorValueDisplayStyle}>
                    {factorTilts[factor] > 0 ? '+' : ''}{factorTilts[factor]}
                  </span>
                </div>
              ))}
            </Card>
          )}

          {/* Step 5: Restrictions */}
          {step === 4 && (
            <Card>
              <h3 style={sectionTitleStyle}>Restrictions</h3>
              <div style={{ marginBottom: 24 }}>
                <Input
                  label="Excluded Tickers"
                  value={excludedTickers}
                  onChange={setExcludedTickers}
                  placeholder="e.g., TSLA, META, AMZN (comma separated)"
                />
              </div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 12 }}>
                  Excluded Sectors
                </div>
                {SECTOR_OPTIONS.map((sector) => {
                  const isExcluded = excludedSectors.includes(sector)
                  return (
                    <div
                      key={sector}
                      style={sectorCheckboxRowStyle}
                      onClick={() => toggleSector(sector)}
                    >
                      <div style={checkboxStyle(isExcluded)}>
                        {isExcluded && <Check size={13} color="#fff" strokeWidth={2.5} />}
                      </div>
                      <span style={{
                        fontSize: 15,
                        fontWeight: 400,
                        color: isExcluded ? '#FF3B30' : 'var(--text-primary)',
                        textDecoration: isExcluded ? 'line-through' : 'none',
                        cursor: 'pointer',
                      }}>
                        {sector}
                      </span>
                    </div>
                  )
                })}
              </div>
            </Card>
          )}

          {/* Step 6: Review */}
          {step === 5 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <Card>
                <h3 style={sectionTitleStyle}>Review Portfolio</h3>
                <div style={reviewRowStyle}>
                  <span style={reviewLabelStyle}>Portfolio Name</span>
                  <span style={reviewValueStyle}>{portfolioName}</span>
                </div>
                <div style={reviewRowStyle}>
                  <span style={reviewLabelStyle}>Client</span>
                  <span style={reviewValueStyle}>
                    {selectedClientId
                      ? clients.find((c) => c.id === selectedClientId)
                        ? `${clients.find((c) => c.id === selectedClientId)!.first_name} ${clients.find((c) => c.id === selectedClientId)!.last_name}`
                        : 'Selected'
                      : 'Standalone'}
                  </span>
                </div>
                <div style={reviewRowStyle}>
                  <span style={reviewLabelStyle}>Risk Profile</span>
                  <Badge variant="info">
                    {RISK_PROFILES.find((r) => r.value === riskProfile)?.label || riskProfile}
                  </Badge>
                </div>
              </Card>

              <Card>
                <h3 style={sectionTitleStyle}>Target Allocation</h3>
                <AllocationBar data={allocationBarData} height={24} />
                <div style={{ marginTop: 16 }}>
                  {MAIN_ASSET_CLASSES.filter((ac) => allocations[ac] > 0).map((ac) => (
                    <div key={ac} style={reviewRowStyle}>
                      <span style={reviewLabelStyle}>{ASSET_CLASS_LABELS[ac]}</span>
                      <span style={reviewValueStyle}>{formatPercent(allocations[ac])}</span>
                    </div>
                  ))}
                </div>
              </Card>

              {Object.values(factorTilts).some((v) => v !== 0) && (
                <Card>
                  <h3 style={sectionTitleStyle}>Factor Tilts</h3>
                  {FACTOR_KEYS.filter((f) => factorTilts[f] !== 0).map((f) => (
                    <div key={f} style={reviewRowStyle}>
                      <span style={{ ...reviewLabelStyle, textTransform: 'capitalize' }}>{f.replace(/_/g, ' ')}</span>
                      <span style={{ ...reviewValueStyle, color: factorTilts[f] > 0 ? '#34C759' : '#FF3B30' }}>
                        {factorTilts[f] > 0 ? '+' : ''}{factorTilts[f]}
                      </span>
                    </div>
                  ))}
                </Card>
              )}

              {(excludedTickers.trim() || excludedSectors.length > 0) && (
                <Card>
                  <h3 style={sectionTitleStyle}>Restrictions</h3>
                  {excludedTickers.trim() && (
                    <div style={{ marginBottom: 12 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8 }}>
                        Excluded Tickers
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {excludedTickers.split(/[,\s]+/).filter(Boolean).map((t) => (
                          <Badge key={t} variant="destructive">{t.trim().toUpperCase()}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  {excludedSectors.length > 0 && (
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8 }}>
                        Excluded Sectors
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {excludedSectors.map((s) => (
                          <Badge key={s} variant="destructive">{s}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </Card>
              )}
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Navigation Buttons */}
      <div style={actionsStyle}>
        <Button
          variant="secondary"
          size="md"
          onClick={handleBack}
          disabled={step === 0}
        >
          <ChevronLeft size={16} strokeWidth={2} />
          Back
        </Button>

        {step < STEPS.length - 1 ? (
          <Button
            variant="primary"
            size="md"
            onClick={handleNext}
            disabled={!canProceed()}
          >
            Next
            <ChevronRight size={16} strokeWidth={2} />
          </Button>
        ) : (
          <Button
            variant="primary"
            size="md"
            onClick={handleCreate}
            loading={saving}
            disabled={!canProceed()}
          >
            <Check size={16} strokeWidth={2} />
            Create Portfolio
          </Button>
        )}
      </div>
    </div>
  )
}
