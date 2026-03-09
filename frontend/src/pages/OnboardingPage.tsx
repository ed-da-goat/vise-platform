import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ChevronLeft, ClipboardCheck, BarChart3, CheckCircle,
  ArrowRight, RefreshCw,
} from 'lucide-react'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Breadcrumbs } from '../components/ui/Breadcrumbs'
import { SkeletonLoader } from '../components/ui/SkeletonLoader'
import api from '../utils/api'
import type { Client } from '../types'

const RISK_PROFILE_LABELS: Record<string, string> = {
  conservative: 'Conservative',
  moderate_conservative: 'Moderate Conservative',
  moderate: 'Moderate',
  moderate_aggressive: 'Moderate Aggressive',
  aggressive: 'Aggressive',
}

const RISK_PROFILE_COLORS: Record<string, string> = {
  conservative: '#34C759',
  moderate_conservative: '#30D158',
  moderate: '#0071e3',
  moderate_aggressive: '#FF9500',
  aggressive: '#FF3B30',
}

const pageStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 24,
  maxWidth: 720,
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

const heroStyle: React.CSSProperties = {
  textAlign: 'center' as const,
  padding: '40px 24px 24px',
}

const heroTitleStyle: React.CSSProperties = {
  fontSize: 32,
  fontWeight: 700,
  letterSpacing: '-0.03em',
  color: 'var(--text-primary)',
  margin: '0 0 8px',
  lineHeight: 1.2,
}

const heroSubtitleStyle: React.CSSProperties = {
  fontSize: 17,
  color: 'var(--text-secondary, #86868b)',
  lineHeight: 1.5,
  maxWidth: 520,
  margin: '0 auto',
}

const stepsGridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(3, 1fr)',
  gap: 16,
}

const stepCardStyle = (active: boolean): React.CSSProperties => ({
  display: 'flex',
  flexDirection: 'column' as const,
  alignItems: 'center',
  gap: 12,
  padding: '28px 16px',
  textAlign: 'center' as const,
  position: 'relative' as const,
  opacity: active ? 1 : 0.5,
})

const stepNumberStyle = (active: boolean): React.CSSProperties => ({
  width: 44,
  height: 44,
  borderRadius: '50%',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  backgroundColor: active
    ? 'var(--accent, #0071e3)'
    : 'var(--bg-secondary, #f5f5f7)',
  color: active ? '#ffffff' : 'var(--text-secondary, #86868b)',
  fontSize: 15,
  fontWeight: 600,
})

const stepTitleStyle: React.CSSProperties = {
  fontSize: 16,
  fontWeight: 600,
  color: 'var(--text-primary)',
  letterSpacing: '-0.01em',
  margin: 0,
}

const stepDescStyle: React.CSSProperties = {
  fontSize: 13,
  color: 'var(--text-secondary, #86868b)',
  lineHeight: 1.45,
  margin: 0,
}

const existingProfileStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 16,
  padding: '28px 24px',
  textAlign: 'center',
}

const profileLabelStyle: React.CSSProperties = {
  fontSize: 13,
  fontWeight: 500,
  color: 'var(--text-secondary, #86868b)',
  textTransform: 'uppercase' as const,
  letterSpacing: '0.06em',
}

const profileNameStyle: React.CSSProperties = {
  fontSize: 24,
  fontWeight: 700,
  letterSpacing: '-0.02em',
  color: 'var(--text-primary)',
  margin: 0,
}

const scoreBadgeStyle = (color: string): React.CSSProperties => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  padding: '6px 14px',
  borderRadius: 'var(--radius-full, 980px)',
  backgroundColor: `${color}15`,
  color: color,
  fontSize: 14,
  fontWeight: 600,
})

const actionsRowStyle: React.CSSProperties = {
  display: 'flex',
  gap: 12,
  justifyContent: 'center',
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] as [number, number, number, number] },
  },
}

export default function OnboardingPage() {
  const { clientId } = useParams<{ clientId: string }>()
  const navigate = useNavigate()
  const [client, setClient] = useState<Client | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadClient()
  }, [clientId])

  async function loadClient() {
    if (!clientId) return
    try {
      const res = await api.get(`/clients/${clientId}`)
      setClient(res.data)
    } catch (err) {
      console.error('Failed to load client', err)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div style={pageStyle}>
        <SkeletonLoader height={32} width={200} />
        <SkeletonLoader height={120} />
        <div style={stepsGridStyle}>
          <SkeletonLoader height={160} />
          <SkeletonLoader height={160} />
          <SkeletonLoader height={160} />
        </div>
      </div>
    )
  }

  if (!client) {
    return (
      <div style={pageStyle}>
        <p style={{ color: 'var(--text-secondary)' }}>Client not found.</p>
      </div>
    )
  }

  const hasRiskProfile = !!client.risk_profile
  const profileColor = client.risk_profile
    ? RISK_PROFILE_COLORS[client.risk_profile] || '#0071e3'
    : '#0071e3'

  const steps = [
    {
      number: 1,
      icon: ClipboardCheck,
      title: 'Risk Assessment',
      description: 'Answer 10 questions to determine investment risk tolerance and profile.',
      active: true,
    },
    {
      number: 2,
      icon: BarChart3,
      title: 'Portfolio Construction',
      description: 'Build a personalized portfolio based on risk profile and preferences.',
      active: hasRiskProfile,
    },
    {
      number: 3,
      icon: CheckCircle,
      title: 'Review & Activate',
      description: 'Review the proposed portfolio, make adjustments, and activate.',
      active: false,
    },
  ]

  return (
    <motion.div
      style={pageStyle}
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <motion.div variants={itemVariants} style={backRowStyle}>
        <button
          style={backButtonStyle}
          onClick={() => navigate(`/clients/${clientId}`)}
        >
          <ChevronLeft size={18} />
          Back to Client
        </button>
      </motion.div>

      <motion.div variants={itemVariants}>
        <Breadcrumbs
          items={[
            { label: 'Clients', href: '/clients' },
            { label: `${client.first_name} ${client.last_name}`, href: `/clients/${clientId}` },
            { label: 'Onboarding' },
          ]}
        />
      </motion.div>

      <motion.div variants={itemVariants}>
        <Card>
          <div style={heroStyle}>
            <h1 style={heroTitleStyle}>
              Let's build the right portfolio{'\n'}for {client.first_name} {client.last_name}
            </h1>
            <p style={heroSubtitleStyle}>
              We'll guide you through a simple process to assess risk tolerance,
              construct a personalized portfolio, and get everything ready for review.
            </p>
          </div>
        </Card>
      </motion.div>

      {hasRiskProfile && (
        <motion.div variants={itemVariants}>
          <Card>
            <div style={existingProfileStyle}>
              <span style={profileLabelStyle}>Current Risk Profile</span>
              <h2 style={profileNameStyle}>
                {RISK_PROFILE_LABELS[client.risk_profile!] || client.risk_profile}
              </h2>
              {client.risk_tolerance_score != null && (
                <span style={scoreBadgeStyle(profileColor)}>
                  Score: {client.risk_tolerance_score}/100
                </span>
              )}
              <div style={actionsRowStyle}>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate(`/onboarding/${clientId}/questionnaire`)}
                >
                  <RefreshCw size={15} />
                  Retake Assessment
                </Button>
                <Button
                  size="sm"
                  onClick={() => navigate('/portfolios/new')}
                >
                  Continue to Portfolio
                  <ArrowRight size={15} />
                </Button>
              </div>
            </div>
          </Card>
        </motion.div>
      )}

      <motion.div variants={itemVariants} style={stepsGridStyle}>
        {steps.map((step) => (
          <Card key={step.number}>
            <div style={stepCardStyle(step.active)}>
              <div style={stepNumberStyle(step.active)}>
                {step.active && step.number === 1 && hasRiskProfile ? (
                  <CheckCircle size={20} />
                ) : (
                  step.number
                )}
              </div>
              <step.icon
                size={24}
                style={{
                  color: step.active
                    ? 'var(--accent, #0071e3)'
                    : 'var(--text-tertiary, #aeaeb2)',
                }}
              />
              <h3 style={stepTitleStyle}>{step.title}</h3>
              <p style={stepDescStyle}>{step.description}</p>
            </div>
          </Card>
        ))}
      </motion.div>

      {!hasRiskProfile && (
        <motion.div
          variants={itemVariants}
          style={{ display: 'flex', justifyContent: 'center', paddingTop: 8 }}
        >
          <Button
            size="lg"
            onClick={() => navigate(`/onboarding/${clientId}/questionnaire`)}
          >
            Start Assessment
            <ArrowRight size={18} />
          </Button>
        </motion.div>
      )}
    </motion.div>
  )
}
