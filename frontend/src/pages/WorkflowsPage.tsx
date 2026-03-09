import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Zap,
  Play,
  Plus,
  Clock,
  Calendar,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Loader,
  ChevronDown,
  ChevronUp,
  Search,
  TrendingDown,
  BarChart3,
  DollarSign,
  FileText,
  Trash2,
} from 'lucide-react'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Toggle } from '../components/ui/Toggle'
import { Modal } from '../components/ui/Modal'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { EmptyState } from '../components/ui/EmptyState'
import { SkeletonLoader } from '../components/ui/SkeletonLoader'
import api from '../utils/api'
import { formatDate } from '../utils/format'
import type { Workflow, WorkflowRun } from '../types'

/* ------------------------------------------------------------------ */
/*  Styles (Apple design system, CSS variables)                       */
/* ------------------------------------------------------------------ */

const pageStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 24,
}

const headerStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
}

const titleStyle: React.CSSProperties = {
  fontSize: 34,
  fontWeight: 700,
  letterSpacing: '-0.03em',
  color: 'var(--text-primary)',
  margin: 0,
}

const subtitleStyle: React.CSSProperties = {
  fontSize: 15,
  color: 'var(--text-secondary, #6e6e73)',
  marginTop: 4,
}

const gridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))',
  gap: 16,
}

const cardHeaderStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'flex-start',
  justifyContent: 'space-between',
  marginBottom: 12,
}

const cardTitleStyle: React.CSSProperties = {
  fontSize: 17,
  fontWeight: 600,
  color: 'var(--text-primary)',
  margin: 0,
  letterSpacing: '-0.02em',
}

const cardDescStyle: React.CSSProperties = {
  fontSize: 13,
  color: 'var(--text-secondary, #6e6e73)',
  marginTop: 4,
  lineHeight: 1.4,
}

const stepsRowStyle: React.CSSProperties = {
  display: 'flex',
  gap: 6,
  flexWrap: 'wrap',
  marginTop: 12,
}

const stepBadgeStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
  fontSize: 11,
  fontWeight: 500,
  padding: '3px 8px',
  borderRadius: 6,
  backgroundColor: 'rgba(0,113,227,0.08)',
  color: 'var(--accent, #0071e3)',
}

const cardFooterStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  marginTop: 16,
  paddingTop: 14,
  borderTop: '0.5px solid var(--border, rgba(0,0,0,0.06))',
}

const lastRunStyle: React.CSSProperties = {
  fontSize: 12,
  color: 'var(--text-secondary, #6e6e73)',
}

const sectionTitleStyle: React.CSSProperties = {
  fontSize: 22,
  fontWeight: 700,
  letterSpacing: '-0.02em',
  color: 'var(--text-primary)',
  margin: 0,
}

const tableStyle: React.CSSProperties = {
  width: '100%',
  borderCollapse: 'collapse' as const,
}

const thStyle: React.CSSProperties = {
  fontSize: 11,
  fontWeight: 600,
  color: 'var(--text-secondary, #6e6e73)',
  letterSpacing: '0.04em',
  textTransform: 'uppercase',
  textAlign: 'left',
  padding: '10px 12px',
  borderBottom: '1px solid var(--border, rgba(0,0,0,0.06))',
}

const tdStyle: React.CSSProperties = {
  fontSize: 14,
  fontWeight: 500,
  color: 'var(--text-primary)',
  padding: '12px 12px',
  borderBottom: '0.5px solid var(--border, rgba(0,0,0,0.06))',
}

const formGroupStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 16,
}

const stepsBuilderStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 8,
}

const stepRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
}

/* ------------------------------------------------------------------ */
/*  Action metadata                                                   */
/* ------------------------------------------------------------------ */

const ACTION_META: Record<string, { label: string; icon: React.ElementType; description: string }> = {
  tlh_scan: { label: 'TLH Scan', icon: Search, description: 'Scan for tax-loss harvesting opportunities' },
  drift_check: { label: 'Drift Check', icon: TrendingDown, description: 'Check portfolio drift against targets' },
  generate_xray: { label: 'Generate X-Ray', icon: BarChart3, description: 'Generate portfolio X-Ray analysis' },
  cash_check: { label: 'Cash Check', icon: DollarSign, description: 'Check cash levels against bands' },
  log_activity: { label: 'Log Activity', icon: FileText, description: 'Create an activity log entry' },
}

const ACTION_OPTIONS = Object.entries(ACTION_META).map(([value, meta]) => ({
  value,
  label: meta.label,
}))

const TRIGGER_OPTIONS = [
  { value: 'manual', label: 'Manual' },
  { value: 'schedule', label: 'Schedule' },
  { value: 'event', label: 'Event' },
]

function getTriggerVariant(type: string): 'default' | 'info' | 'warning' {
  switch (type) {
    case 'manual': return 'default'
    case 'schedule': return 'info'
    case 'event': return 'warning'
    default: return 'default'
  }
}

function getTriggerIcon(type: string) {
  switch (type) {
    case 'manual': return Play
    case 'schedule': return Calendar
    case 'event': return AlertTriangle
    default: return Clock
  }
}

function getStatusVariant(status: string): 'success' | 'destructive' | 'warning' | 'default' {
  switch (status) {
    case 'completed': return 'success'
    case 'failed': return 'destructive'
    case 'running': return 'warning'
    case 'cancelled': return 'default'
    default: return 'default'
  }
}

function getStatusIcon(status: string) {
  switch (status) {
    case 'completed': return CheckCircle
    case 'failed': return XCircle
    case 'running': return Loader
    case 'cancelled': return XCircle
    default: return Clock
  }
}

/* ------------------------------------------------------------------ */
/*  New Workflow form state                                            */
/* ------------------------------------------------------------------ */

interface NewWorkflowForm {
  name: string
  description: string
  trigger_type: string
  trigger_config_cron: string
  trigger_config_event: string
  steps: { action: string; config: Record<string, unknown> }[]
}

const initialForm: NewWorkflowForm = {
  name: '',
  description: '',
  trigger_type: 'manual',
  trigger_config_cron: '',
  trigger_config_event: '',
  steps: [{ action: 'tlh_scan', config: {} }],
}

/* ------------------------------------------------------------------ */
/*  WorkflowsPage                                                     */
/* ------------------------------------------------------------------ */

export default function WorkflowsPage() {
  const [workflows, setWorkflows] = useState<Workflow[]>([])
  const [recentRuns, setRecentRuns] = useState<WorkflowRun[]>([])
  const [loading, setLoading] = useState(true)
  const [runningId, setRunningId] = useState<string | null>(null)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [showNewModal, setShowNewModal] = useState(false)
  const [form, setForm] = useState<NewWorkflowForm>({ ...initialForm })
  const [saving, setSaving] = useState(false)

  const fetchData = useCallback(async () => {
    try {
      const [workflowsRes, runsRes] = await Promise.all([
        api.get('/workflows'),
        api.get('/workflows/runs/recent'),
      ])
      setWorkflows(workflowsRes.data)
      setRecentRuns(runsRes.data)
    } catch (err) {
      console.error('Failed to fetch workflows:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const handleRunWorkflow = async (id: string) => {
    setRunningId(id)
    try {
      await api.post(`/workflows/${id}/run`)
      await fetchData()
    } catch (err) {
      console.error('Failed to run workflow:', err)
    } finally {
      setRunningId(null)
    }
  }

  const handleToggleActive = async (id: string, currentActive: boolean) => {
    try {
      await api.put(`/workflows/${id}`, { is_active: !currentActive })
      await fetchData()
    } catch (err) {
      console.error('Failed to toggle workflow:', err)
    }
  }

  const handleDeactivate = async (id: string) => {
    try {
      await api.delete(`/workflows/${id}`)
      await fetchData()
    } catch (err) {
      console.error('Failed to deactivate workflow:', err)
    }
  }

  const handleCreateWorkflow = async () => {
    if (!form.name.trim() || form.steps.length === 0) return
    setSaving(true)

    try {
      let trigger_config: Record<string, unknown> | undefined
      if (form.trigger_type === 'schedule' && form.trigger_config_cron) {
        trigger_config = { cron: form.trigger_config_cron }
      } else if (form.trigger_type === 'event' && form.trigger_config_event) {
        trigger_config = { event: form.trigger_config_event }
      }

      await api.post('/workflows', {
        name: form.name,
        description: form.description || undefined,
        trigger_type: form.trigger_type,
        trigger_config,
        steps: form.steps,
      })

      setShowNewModal(false)
      setForm({ ...initialForm })
      await fetchData()
    } catch (err) {
      console.error('Failed to create workflow:', err)
    } finally {
      setSaving(false)
    }
  }

  const addStep = () => {
    setForm(prev => ({
      ...prev,
      steps: [...prev.steps, { action: 'tlh_scan', config: {} }],
    }))
  }

  const removeStep = (index: number) => {
    setForm(prev => ({
      ...prev,
      steps: prev.steps.filter((_, i) => i !== index),
    }))
  }

  const updateStepAction = (index: number, action: string) => {
    setForm(prev => ({
      ...prev,
      steps: prev.steps.map((s, i) => i === index ? { ...s, action } : s),
    }))
  }

  // Find last run for a workflow
  const getLastRun = (workflowId: string): WorkflowRun | undefined => {
    return recentRuns.find(r => r.workflow_id === workflowId)
  }

  // Get workflow name by id (for run history table)
  const getWorkflowName = (workflowId: string): string => {
    const wf = workflows.find(w => w.id === workflowId)
    return wf?.name || 'Unknown'
  }

  /* ---------------------------------------------------------------- */
  /*  Render                                                          */
  /* ---------------------------------------------------------------- */

  if (loading) {
    return (
      <div style={pageStyle}>
        <div style={headerStyle}>
          <div>
            <h1 style={titleStyle}>Workflow Automations</h1>
            <p style={subtitleStyle}>Loading...</p>
          </div>
        </div>
        <div style={gridStyle}>
          {[1, 2, 3, 4].map(i => (
            <Card key={i}><SkeletonLoader height={180} /></Card>
          ))}
        </div>
      </div>
    )
  }

  return (
    <motion.div
      style={pageStyle}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      {/* Header */}
      <div style={headerStyle}>
        <div>
          <h1 style={titleStyle}>Workflow Automations</h1>
          <p style={subtitleStyle}>
            {workflows.length} workflow{workflows.length !== 1 ? 's' : ''} configured
          </p>
        </div>
        <Button onClick={() => setShowNewModal(true)}>
          <Plus size={16} style={{ marginRight: 6 }} />
          New Workflow
        </Button>
      </div>

      {/* Workflow Cards */}
      {workflows.length === 0 ? (
        <EmptyState
          icon={Zap}
          title="No workflows yet"
          description="Create your first workflow to automate portfolio management tasks."
          actionLabel="Create Workflow"
          onAction={() => setShowNewModal(true)}
        />
      ) : (
        <div style={gridStyle}>
          <AnimatePresence>
            {workflows.map(wf => {
              const lastRun = getLastRun(wf.id)
              const TriggerIcon = getTriggerIcon(wf.trigger_type)
              const isExpanded = expandedId === wf.id
              const isRunning = runningId === wf.id

              return (
                <motion.div
                  key={wf.id}
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.2 }}
                >
                  <Card>
                    {/* Card Header */}
                    <div style={cardHeaderStyle}>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <h3 style={cardTitleStyle}>{wf.name}</h3>
                          <Badge variant={getTriggerVariant(wf.trigger_type)}>
                            <TriggerIcon size={12} style={{ marginRight: 3 }} />
                            {wf.trigger_type}
                          </Badge>
                        </div>
                        {wf.description && (
                          <p style={cardDescStyle}>{wf.description}</p>
                        )}
                      </div>
                      <Toggle
                        checked={wf.is_active}
                        onChange={() => handleToggleActive(wf.id, wf.is_active)}
                      />
                    </div>

                    {/* Steps */}
                    <div style={stepsRowStyle}>
                      {(wf.steps || []).map((step, idx) => {
                        const meta = ACTION_META[(step as Record<string, unknown>).action as string]
                        const StepIcon = meta?.icon || Zap
                        return (
                          <div key={idx} style={stepBadgeStyle}>
                            <StepIcon size={12} />
                            {meta?.label || String((step as Record<string, unknown>).action)}
                          </div>
                        )
                      })}
                    </div>

                    {/* Trigger Config (expanded) */}
                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          style={{ overflow: 'hidden', marginTop: 12 }}
                        >
                          {wf.trigger_config && (
                            <div style={{
                              fontSize: 12,
                              color: 'var(--text-secondary)',
                              padding: '8px 12px',
                              backgroundColor: 'var(--bg-secondary, rgba(0,0,0,0.02))',
                              borderRadius: 8,
                              fontFamily: 'monospace',
                            }}>
                              {(wf.trigger_config as Record<string, string>).cron ? (
                                <div>Cron: {(wf.trigger_config as Record<string, string>).cron}</div>
                              ) : null}
                              {(wf.trigger_config as Record<string, string>).event ? (
                                <div>Event: {(wf.trigger_config as Record<string, string>).event}</div>
                              ) : null}
                            </div>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Card Footer */}
                    <div style={cardFooterStyle}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        {lastRun && (
                          <div style={lastRunStyle}>
                            Last run: <Badge variant={getStatusVariant(lastRun.status)}>{lastRun.status}</Badge>
                            {lastRun.started_at && (
                              <span style={{ marginLeft: 6 }}>{formatDate(lastRun.started_at)}</span>
                            )}
                          </div>
                        )}
                        {!lastRun && (
                          <span style={lastRunStyle}>Never run</span>
                        )}
                      </div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          onClick={() => setExpandedId(isExpanded ? null : wf.id)}
                          style={{
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                            color: 'var(--text-secondary)',
                            padding: 4,
                            borderRadius: 4,
                            display: 'flex',
                            alignItems: 'center',
                          }}
                          title="Toggle details"
                        >
                          {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        </button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleRunWorkflow(wf.id)}
                          disabled={isRunning || !wf.is_active}
                        >
                          {isRunning ? (
                            <Loader size={14} style={{ marginRight: 4, animation: 'spin 1s linear infinite' }} />
                          ) : (
                            <Play size={14} style={{ marginRight: 4 }} />
                          )}
                          {isRunning ? 'Running...' : 'Run Now'}
                        </Button>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>
      )}

      {/* Recent Runs Section */}
      <div style={{ marginTop: 8 }}>
        <h2 style={sectionTitleStyle}>Recent Runs</h2>
        <div style={{ marginTop: 16 }}>
          {recentRuns.length === 0 ? (
            <Card>
              <div style={{
                textAlign: 'center',
                padding: '32px 16px',
                color: 'var(--text-secondary)',
                fontSize: 14,
              }}>
                No workflow runs yet. Run a workflow to see results here.
              </div>
            </Card>
          ) : (
            <Card>
              <div style={{ overflowX: 'auto' }}>
                <table style={tableStyle}>
                  <thead>
                    <tr>
                      <th style={thStyle}>Workflow</th>
                      <th style={thStyle}>Status</th>
                      <th style={thStyle}>Started</th>
                      <th style={thStyle}>Completed</th>
                      <th style={thStyle}>Results</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentRuns.map(run => {
                      const StatusIcon = getStatusIcon(run.status)
                      const results = run.results as Record<string, unknown> | null
                      const steps = (results?.steps as Record<string, unknown>[] | undefined) || []
                      const summaryParts: string[] = []
                      for (const step of steps) {
                        const res = step.result as Record<string, unknown> | undefined
                        if (res) {
                          const action = step.action as string
                          if (action === 'tlh_scan' && res.opportunities_found !== undefined) {
                            summaryParts.push(`${res.opportunities_found} TLH opportunities`)
                          } else if (action === 'drift_check' && res.flagged !== undefined) {
                            summaryParts.push(`${res.flagged} flagged`)
                          } else if (action === 'generate_xray' && res.generated !== undefined) {
                            summaryParts.push(`${res.generated} X-Rays`)
                          } else if (action === 'cash_check' && res.alerts !== undefined) {
                            summaryParts.push(`${res.alerts} alerts`)
                          } else if (action === 'log_activity') {
                            summaryParts.push('logged')
                          }
                        }
                      }

                      return (
                        <tr key={run.id}>
                          <td style={tdStyle}>{getWorkflowName(run.workflow_id)}</td>
                          <td style={tdStyle}>
                            <Badge variant={getStatusVariant(run.status)}>
                              <StatusIcon size={12} style={{ marginRight: 3 }} />
                              {run.status}
                            </Badge>
                          </td>
                          <td style={{ ...tdStyle, fontVariantNumeric: 'tabular-nums' }}>
                            {run.started_at ? formatDate(run.started_at) : '-'}
                          </td>
                          <td style={{ ...tdStyle, fontVariantNumeric: 'tabular-nums' }}>
                            {run.completed_at ? formatDate(run.completed_at) : '-'}
                          </td>
                          <td style={{ ...tdStyle, fontSize: 13, color: 'var(--text-secondary)' }}>
                            {summaryParts.length > 0 ? summaryParts.join(', ') : '-'}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* New Workflow Modal */}
      <Modal
        isOpen={showNewModal}
        onClose={() => { setShowNewModal(false); setForm({ ...initialForm }) }}
        title="New Workflow"
        size="lg"
      >
        <div style={formGroupStyle}>
          <Input
            label="Name"
            value={form.name}
            onChange={(val) => setForm(prev => ({ ...prev, name: val }))}
            placeholder="e.g., Daily TLH Scan"
          />

          <Input
            label="Description (optional)"
            value={form.description}
            onChange={(val) => setForm(prev => ({ ...prev, description: val }))}
            placeholder="Brief description of what this workflow does"
          />

          <Select
            label="Trigger Type"
            options={TRIGGER_OPTIONS}
            value={form.trigger_type}
            onChange={(value) => setForm(prev => ({ ...prev, trigger_type: value }))}
          />

          {form.trigger_type === 'schedule' && (
            <Input
              label="Cron Expression"
              value={form.trigger_config_cron}
              onChange={(val) => setForm(prev => ({ ...prev, trigger_config_cron: val }))}
              placeholder="e.g., 0 9 * * 1-5"
            />
          )}

          {form.trigger_type === 'event' && (
            <Input
              label="Event Name"
              value={form.trigger_config_event}
              onChange={(val) => setForm(prev => ({ ...prev, trigger_config_event: val }))}
              placeholder="e.g., cash_below_min"
            />
          )}

          {/* Steps Builder */}
          <div>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 8,
            }}>
              <label style={{
                fontSize: 13,
                fontWeight: 600,
                color: 'var(--text-primary)',
                letterSpacing: '-0.01em',
              }}>
                Steps
              </label>
              <button
                onClick={addStep}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: 13,
                  fontWeight: 500,
                  color: 'var(--accent, #0071e3)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '4px 0',
                }}
              >
                <Plus size={14} />
                Add Step
              </button>
            </div>
            <div style={stepsBuilderStyle}>
              {form.steps.map((step, idx) => (
                <div key={idx} style={stepRowStyle}>
                  <div style={{
                    width: 24,
                    height: 24,
                    borderRadius: '50%',
                    backgroundColor: 'var(--accent-subtle, rgba(0,113,227,0.08))',
                    color: 'var(--accent, #0071e3)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 11,
                    fontWeight: 700,
                    flexShrink: 0,
                  }}>
                    {idx + 1}
                  </div>
                  <div style={{ flex: 1 }}>
                    <Select
                      options={ACTION_OPTIONS}
                      value={step.action}
                      onChange={(val) => updateStepAction(idx, val)}
                    />
                  </div>
                  {form.steps.length > 1 && (
                    <button
                      onClick={() => removeStep(idx)}
                      style={{
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        color: 'var(--text-secondary)',
                        padding: 4,
                        borderRadius: 4,
                        display: 'flex',
                        alignItems: 'center',
                      }}
                      title="Remove step"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Action descriptions */}
          <div style={{
            padding: '12px 14px',
            borderRadius: 8,
            backgroundColor: 'var(--bg-secondary, rgba(0,0,0,0.02))',
            fontSize: 12,
            color: 'var(--text-secondary)',
            lineHeight: 1.5,
          }}>
            {form.steps.map((step, idx) => {
              const meta = ACTION_META[step.action]
              return meta ? (
                <div key={idx} style={{ marginBottom: idx < form.steps.length - 1 ? 4 : 0 }}>
                  <strong>{idx + 1}. {meta.label}:</strong> {meta.description}
                </div>
              ) : null
            })}
          </div>

          {/* Submit */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
            <Button
              variant="secondary"
              onClick={() => { setShowNewModal(false); setForm({ ...initialForm }) }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreateWorkflow}
              disabled={!form.name.trim() || form.steps.length === 0 || saving}
            >
              {saving ? 'Creating...' : 'Create Workflow'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Spinner keyframes (injected once) */}
      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </motion.div>
  )
}
