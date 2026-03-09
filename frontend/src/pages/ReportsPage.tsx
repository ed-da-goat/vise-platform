import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { FileText, Download, Plus, Eye } from 'lucide-react'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Breadcrumbs } from '../components/ui/Breadcrumbs'
import { SkeletonLoader } from '../components/ui/SkeletonLoader'
import { EmptyState } from '../components/ui/EmptyState'
import { Tabs } from '../components/ui/Tabs'
import api from '../utils/api'
import { formatDate } from '../utils/format'
import type { Proposal, Client } from '../types'

/* ------------------------------------------------------------------ */
/*  Style constants                                                    */
/* ------------------------------------------------------------------ */

const pageStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 24,
}

const headerStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
}

const headerLeftStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 4,
}

const titleStyle: React.CSSProperties = {
  fontSize: 28,
  fontWeight: 700,
  letterSpacing: '-0.03em',
  color: 'var(--text-primary)',
  margin: 0,
}

const subtitleStyle: React.CSSProperties = {
  fontSize: 15,
  color: 'var(--text-secondary, #6e6e73)',
  letterSpacing: '-0.01em',
}

const tableWrapperStyle: React.CSSProperties = {
  overflowX: 'auto',
  borderRadius: 'var(--radius-md, 12px)',
  border: '0.5px solid var(--border, rgba(0,0,0,0.08))',
}

const tableStyle: React.CSSProperties = {
  width: '100%',
  borderCollapse: 'collapse',
  fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, sans-serif',
}

const thStyle: React.CSSProperties = {
  padding: '10px 16px',
  textAlign: 'left',
  fontSize: 12,
  fontWeight: 600,
  letterSpacing: '0.02em',
  textTransform: 'uppercase',
  color: 'var(--text-tertiary, #86868b)',
  borderBottom: '1px solid var(--border, rgba(0,0,0,0.08))',
}

const tdStyle: React.CSSProperties = {
  padding: '14px 16px',
  fontSize: 14,
  color: 'var(--text-primary, #1d1d1f)',
  borderBottom: '0.5px solid var(--border, rgba(0,0,0,0.06))',
}

const rowHoverHandler = (e: React.MouseEvent<HTMLTableRowElement>) => {
  ;(e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-hover, rgba(0,0,0,0.02))'
}

const rowLeaveHandler = (e: React.MouseEvent<HTMLTableRowElement>) => {
  ;(e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'
}

const statusVariants: Record<string, 'default' | 'info' | 'success' | 'warning'> = {
  draft: 'default',
  generated: 'info',
  sent: 'warning',
  viewed: 'success',
}

const statusLabels: Record<string, string> = {
  draft: 'Draft',
  generated: 'Generated',
  sent: 'Sent',
  viewed: 'Viewed',
}

const tabs = [
  { key: 'all', label: 'All Reports' },
]

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export default function ReportsPage() {
  const navigate = useNavigate()
  const [proposals, setProposals] = useState<Proposal[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [downloading, setDownloading] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState('all')

  useEffect(() => {
    let cancelled = false

    async function fetchData() {
      setLoading(true)
      try {
        const [propRes, clientRes] = await Promise.all([
          api.get<Proposal[]>('/proposals'),
          api.get<Client[]>('/clients'),
        ])
        if (!cancelled) {
          setProposals(Array.isArray(propRes.data) ? propRes.data : [])
          setClients(Array.isArray(clientRes.data) ? clientRes.data : (clientRes.data as { items?: Client[] }).items || [])
        }
      } catch {
        if (!cancelled) {
          setProposals([])
          setClients([])
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchData()
    return () => { cancelled = true }
  }, [])

  function getClientName(clientId: string): string {
    const c = clients.find(cl => cl.id === clientId)
    return c ? `${c.first_name} ${c.last_name}` : 'Unknown'
  }

  async function handleDownload(proposal: Proposal) {
    setDownloading(proposal.id)
    try {
      const response = await api.get(`/proposals/${proposal.id}/download`, {
        responseType: 'blob',
      })
      const blob = new Blob([response.data], { type: 'application/pdf' })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${proposal.title || 'report'}.pdf`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
    } catch {
      // Try opening in a new tab as fallback
      try {
        window.open(`/api/proposals/${proposal.id}/download`, '_blank')
      } catch {
        // silently fail
      }
    } finally {
      setDownloading(null)
    }
  }

  /* ---------- Loading ---------- */
  if (loading) {
    return (
      <div style={pageStyle}>
        <SkeletonLoader variant="text" width="30%" height={16} />
        <SkeletonLoader variant="text" width="50%" height={28} />
        <SkeletonLoader variant="card" height={300} />
      </div>
    )
  }

  /* ---------- Stats ---------- */
  const draftCount = proposals.filter(p => p.status === 'draft').length
  const generatedCount = proposals.filter(p => p.status === 'generated').length
  const sentCount = proposals.filter(p => p.status === 'sent').length
  const viewedCount = proposals.filter(p => p.status === 'viewed').length

  return (
    <div style={pageStyle}>
      {/* Breadcrumbs */}
      <Breadcrumbs
        items={[
          { label: 'Dashboard', href: '/' },
          { label: 'Reports' },
        ]}
      />

      {/* Header */}
      <motion.div
        style={headerStyle}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div style={headerLeftStyle}>
          <h1 style={titleStyle}>Reports</h1>
          <span style={subtitleStyle}>
            Generated proposals and portfolio reports
          </span>
        </div>
        <Button variant="primary" size="md" onClick={() => navigate('/comparisons/new')}>
          <Plus size={16} strokeWidth={2} />
          New Report
        </Button>
      </motion.div>

      {/* Stats Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
        {[
          { label: 'Draft', count: draftCount, color: '#86868b', bg: 'rgba(142,142,147,0.08)' },
          { label: 'Generated', count: generatedCount, color: '#0071e3', bg: 'rgba(0,113,227,0.08)' },
          { label: 'Sent', count: sentCount, color: '#FF9500', bg: 'rgba(255,149,0,0.08)' },
          { label: 'Viewed', count: viewedCount, color: '#34C759', bg: 'rgba(52,199,89,0.08)' },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: i * 0.05 }}
          >
            <Card>
              <div style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                backgroundColor: stat.bg,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 10,
              }}>
                <FileText size={18} color={stat.color} strokeWidth={1.5} />
              </div>
              <div style={{
                fontSize: 13,
                fontWeight: 500,
                color: 'var(--text-secondary, #6e6e73)',
                marginBottom: 2,
              }}>
                {stat.label}
              </div>
              <div style={{
                fontSize: 22,
                fontWeight: 700,
                color: 'var(--text-primary)',
                letterSpacing: '-0.02em',
                fontVariantNumeric: 'tabular-nums',
              }}>
                {stat.count}
              </div>
            </Card>
          </motion.div>
        ))}
      </div>

      <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      {/* Reports Table */}
      {proposals.length === 0 ? (
        <Card>
          <EmptyState
            icon={FileText}
            title="No reports yet"
            description="Generate a report from a portfolio comparison to get started."
            actionLabel="Create Comparison"
            onAction={() => navigate('/comparisons/new')}
          />
        </Card>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          <div style={tableWrapperStyle}>
            <table style={tableStyle}>
              <thead>
                <tr>
                  <th style={thStyle}>Title</th>
                  <th style={thStyle}>Client</th>
                  <th style={thStyle}>Status</th>
                  <th style={thStyle}>Created</th>
                  <th style={{ ...thStyle, textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {proposals.map((proposal, i) => (
                  <motion.tr
                    key={proposal.id}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, delay: i * 0.03 }}
                    style={{ transition: 'background 200ms' }}
                    onMouseEnter={rowHoverHandler}
                    onMouseLeave={rowLeaveHandler}
                  >
                    <td style={{ ...tdStyle, fontWeight: 600 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{
                          width: 32,
                          height: 32,
                          borderRadius: 8,
                          backgroundColor: 'rgba(0,113,227,0.08)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}>
                          <FileText size={16} color="#0071e3" strokeWidth={1.5} />
                        </div>
                        {proposal.title}
                      </div>
                    </td>
                    <td style={tdStyle}>{getClientName(proposal.client_id)}</td>
                    <td style={tdStyle}>
                      <Badge variant={statusVariants[proposal.status] || 'default'}>
                        {statusLabels[proposal.status] || proposal.status}
                      </Badge>
                    </td>
                    <td style={tdStyle}>{formatDate(proposal.created_at)}</td>
                    <td style={{ ...tdStyle, textAlign: 'right' }}>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 4 }}>
                        {(proposal.status === 'generated' || proposal.status === 'sent' || proposal.status === 'viewed') && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDownload(proposal)}
                            loading={downloading === proposal.id}
                          >
                            <Download size={14} strokeWidth={2} />
                            Download
                          </Button>
                        )}
                        {proposal.status === 'draft' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              if (proposal.comparison_id) {
                                navigate(`/comparisons`)
                              }
                            }}
                          >
                            <Eye size={14} strokeWidth={2} />
                            View
                          </Button>
                        )}
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}
    </div>
  )
}
