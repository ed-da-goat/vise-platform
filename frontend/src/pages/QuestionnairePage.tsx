import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronLeft, ChevronRight, Loader2, ArrowRight } from 'lucide-react'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { ProgressBar } from '../components/ui/ProgressBar'
import { Breadcrumbs } from '../components/ui/Breadcrumbs'
import { SkeletonLoader } from '../components/ui/SkeletonLoader'
import { ScoreGauge } from '../components/charts/ScoreGauge'
import api from '../utils/api'

interface QuestionOption {
  value: number
  label: string
}

interface Question {
  id: number
  text: string
  options: QuestionOption[]
}

interface Template {
  id: string
  name: string
  description?: string
  questions: Question[]
}

interface SubmitResult {
  client_id: string
  calculated_score: number
  risk_profile: string
  recommended_model_portfolio?: string
}

const RISK_PROFILE_LABELS: Record<string, string> = {
  conservative: 'Conservative',
  moderate_conservative: 'Moderate Conservative',
  moderate: 'Moderate',
  moderate_aggressive: 'Moderate Aggressive',
  aggressive: 'Aggressive',
}

const RISK_PROFILE_DESCRIPTIONS: Record<string, string> = {
  conservative: 'Focus on capital preservation with steady, reliable income. Lower risk, lower expected returns.',
  moderate_conservative: 'Balanced approach leaning toward stability. Some growth potential with limited downside.',
  moderate: 'Equal balance between growth and income. A diversified mix for long-term wealth building.',
  moderate_aggressive: 'Growth-oriented strategy with higher equity exposure. Willing to accept more volatility.',
  aggressive: 'Maximum growth potential. High equity concentration with significant return potential and volatility.',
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

const titleStyle: React.CSSProperties = {
  fontSize: 28,
  fontWeight: 700,
  letterSpacing: '-0.03em',
  color: 'var(--text-primary)',
  margin: 0,
}

const stepLabelStyle: React.CSSProperties = {
  fontSize: 14,
  fontWeight: 500,
  color: 'var(--text-secondary, #86868b)',
  marginBottom: 4,
  letterSpacing: '-0.01em',
}

const questionTextStyle: React.CSSProperties = {
  fontSize: 22,
  fontWeight: 600,
  color: 'var(--text-primary)',
  letterSpacing: '-0.02em',
  lineHeight: 1.35,
  margin: '8px 0 24px',
}

const optionsGridStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
}

const optionButtonStyle = (selected: boolean): React.CSSProperties => ({
  display: 'flex',
  alignItems: 'center',
  gap: 14,
  padding: '16px 20px',
  borderRadius: 'var(--radius-md, 12px)',
  border: selected
    ? '2px solid var(--accent, #0071e3)'
    : '1.5px solid var(--border, rgba(0,0,0,0.08))',
  backgroundColor: selected
    ? 'var(--accent-subtle, rgba(0,113,227,0.08))'
    : 'var(--bg-primary, #ffffff)',
  cursor: 'pointer',
  textAlign: 'left' as const,
  fontFamily: 'inherit',
  fontSize: 16,
  fontWeight: selected ? 600 : 400,
  color: selected ? 'var(--accent, #0071e3)' : 'var(--text-primary)',
  letterSpacing: '-0.01em',
  transition: 'all 200ms ease',
  outline: 'none',
})

const radioCircleStyle = (selected: boolean): React.CSSProperties => ({
  width: 22,
  height: 22,
  borderRadius: '50%',
  border: selected
    ? '7px solid var(--accent, #0071e3)'
    : '2px solid var(--text-tertiary, #aeaeb2)',
  flexShrink: 0,
  transition: 'all 200ms ease',
})

const navRowStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  marginTop: 8,
}

const resultContainerStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 24,
  padding: '32px 0',
  textAlign: 'center',
}

const resultTitleStyle: React.CSSProperties = {
  fontSize: 24,
  fontWeight: 700,
  letterSpacing: '-0.02em',
  color: 'var(--text-primary)',
  margin: 0,
}

const resultProfileStyle: React.CSSProperties = {
  fontSize: 18,
  fontWeight: 600,
  color: 'var(--accent, #0071e3)',
  margin: 0,
}

const resultDescriptionStyle: React.CSSProperties = {
  fontSize: 15,
  color: 'var(--text-secondary, #86868b)',
  maxWidth: 480,
  lineHeight: 1.55,
}

const recommendedCardStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 8,
  padding: '20px 28px',
  borderRadius: 'var(--radius-md, 12px)',
  backgroundColor: 'var(--bg-secondary, #f5f5f7)',
  border: '1px solid var(--border, rgba(0,0,0,0.08))',
}

const recommendedLabelStyle: React.CSSProperties = {
  fontSize: 12,
  fontWeight: 600,
  textTransform: 'uppercase' as const,
  letterSpacing: '0.06em',
  color: 'var(--text-secondary, #86868b)',
}

const recommendedNameStyle: React.CSSProperties = {
  fontSize: 18,
  fontWeight: 700,
  color: 'var(--text-primary)',
  letterSpacing: '-0.01em',
}

const slideVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 300 : -300,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction > 0 ? -300 : 300,
    opacity: 0,
  }),
}

export default function QuestionnairePage() {
  const { clientId } = useParams<{ clientId: string }>()
  const navigate = useNavigate()

  const [template, setTemplate] = useState<Template | null>(null)
  const [loading, setLoading] = useState(true)
  const [currentStep, setCurrentStep] = useState(0)
  const [responses, setResponses] = useState<Record<string, number>>({})
  const [direction, setDirection] = useState(1)
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<SubmitResult | null>(null)

  useEffect(() => {
    loadTemplate()
  }, [])

  async function loadTemplate() {
    try {
      const res = await api.get('/questionnaires/templates')
      if (res.data.length > 0) {
        setTemplate(res.data[0])
      }
    } catch (err) {
      console.error('Failed to load questionnaire template', err)
    } finally {
      setLoading(false)
    }
  }

  async function handleSubmit() {
    if (!clientId) return
    setSubmitting(true)
    try {
      const res = await api.post('/questionnaires/submit', {
        client_id: clientId,
        responses,
      })
      setResult(res.data)
      setDirection(1)
      setCurrentStep(totalSteps)
    } catch (err) {
      console.error('Failed to submit questionnaire', err)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div style={pageStyle}>
        <SkeletonLoader height={32} width={200} />
        <SkeletonLoader height={24} width={300} />
        <SkeletonLoader height={200} />
        <SkeletonLoader height={48} count={5} />
      </div>
    )
  }

  if (!template) {
    return (
      <div style={pageStyle}>
        <p style={{ color: 'var(--text-secondary)' }}>
          No questionnaire template found. Please seed the database first.
        </p>
      </div>
    )
  }

  const questions = template.questions
  const totalSteps = questions.length
  const isResultStep = result !== null && currentStep >= totalSteps
  const currentQuestion = !isResultStep ? questions[currentStep] : null
  const selectedValue = currentQuestion ? responses[String(currentQuestion.id)] : undefined
  const progress = isResultStep ? 100 : ((currentStep) / totalSteps) * 100

  function goNext() {
    if (currentStep < totalSteps - 1) {
      setDirection(1)
      setCurrentStep((s) => s + 1)
    } else if (currentStep === totalSteps - 1) {
      handleSubmit()
    }
  }

  function goPrev() {
    if (currentStep > 0) {
      setDirection(-1)
      setCurrentStep((s) => s - 1)
    }
  }

  function selectOption(questionId: number, value: number) {
    setResponses((prev) => ({ ...prev, [String(questionId)]: value }))
  }

  return (
    <div style={pageStyle}>
      <div style={backRowStyle}>
        <button
          style={backButtonStyle}
          onClick={() => navigate(`/onboarding/${clientId}`)}
        >
          <ChevronLeft size={18} />
          Back to Onboarding
        </button>
      </div>

      <Breadcrumbs
        items={[
          { label: 'Clients', href: '/clients' },
          { label: 'Onboarding', href: `/onboarding/${clientId}` },
          { label: 'Risk Assessment' },
        ]}
      />

      <h1 style={titleStyle}>Risk Tolerance Assessment</h1>

      <div style={{ maxWidth: 480 }}>
        <ProgressBar value={progress} showLabel />
      </div>

      <AnimatePresence mode="wait" custom={direction}>
        {!isResultStep && currentQuestion ? (
          <motion.div
            key={currentStep}
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }}
          >
            <Card>
              <div style={stepLabelStyle}>
                Question {currentStep + 1} of {totalSteps}
              </div>
              <div style={questionTextStyle}>{currentQuestion.text}</div>
              <div style={optionsGridStyle}>
                {currentQuestion.options.map((opt) => (
                  <motion.button
                    key={opt.value}
                    style={optionButtonStyle(selectedValue === opt.value)}
                    onClick={() => selectOption(currentQuestion.id, opt.value)}
                    whileHover={{
                      backgroundColor:
                        selectedValue === opt.value
                          ? 'var(--accent-subtle, rgba(0,113,227,0.08))'
                          : 'var(--bg-secondary, #f5f5f7)',
                    }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ duration: 0.15 }}
                  >
                    <div style={radioCircleStyle(selectedValue === opt.value)} />
                    {opt.label}
                  </motion.button>
                ))}
              </div>
            </Card>

            <div style={navRowStyle}>
              <Button
                variant="ghost"
                size="sm"
                onClick={goPrev}
                disabled={currentStep === 0}
              >
                <ChevronLeft size={16} />
                Previous
              </Button>

              {currentStep < totalSteps - 1 ? (
                <Button
                  size="sm"
                  onClick={goNext}
                  disabled={selectedValue === undefined}
                >
                  Next
                  <ChevronRight size={16} />
                </Button>
              ) : (
                <Button
                  size="sm"
                  onClick={goNext}
                  disabled={selectedValue === undefined}
                  loading={submitting}
                >
                  {submitting ? 'Calculating...' : 'Complete Assessment'}
                </Button>
              )}
            </div>
          </motion.div>
        ) : isResultStep && result ? (
          <motion.div
            key="result"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
          >
            <Card>
              <div style={resultContainerStyle}>
                <ScoreGauge
                  score={result.calculated_score}
                  label="Risk Score"
                  size={200}
                />

                <h2 style={resultTitleStyle}>Assessment Complete</h2>
                <p style={resultProfileStyle}>
                  {RISK_PROFILE_LABELS[result.risk_profile] || result.risk_profile}
                </p>
                <p style={resultDescriptionStyle}>
                  {RISK_PROFILE_DESCRIPTIONS[result.risk_profile] || ''}
                </p>

                {result.recommended_model_portfolio && (
                  <div style={recommendedCardStyle}>
                    <span style={recommendedLabelStyle}>Recommended Model Portfolio</span>
                    <span style={recommendedNameStyle}>{result.recommended_model_portfolio}</span>
                  </div>
                )}

                <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
                  <Button
                    variant="secondary"
                    onClick={() => navigate(`/clients/${clientId}`)}
                  >
                    View Client
                  </Button>
                  <Button
                    onClick={() => navigate('/portfolios/new')}
                  >
                    Build Portfolio
                    <ArrowRight size={16} />
                  </Button>
                </div>
              </div>
            </Card>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}
