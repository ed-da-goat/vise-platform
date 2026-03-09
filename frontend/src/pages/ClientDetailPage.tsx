import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Mail, Phone, MapPin, Building, DollarSign, Shield, FileText,
  ChevronLeft, Tag, User as UserIcon, Clock, Briefcase,
} from 'lucide-react'
import { Card } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import { Avatar } from '../components/ui/Avatar'
import { Tabs } from '../components/ui/Tabs'
import { Breadcrumbs } from '../components/ui/Breadcrumbs'
import { SkeletonLoader } from '../components/ui/SkeletonLoader'
import { EmptyState } from '../components/ui/EmptyState'
import { Button } from '../components/ui/Button'
import api from '../utils/api'
import { formatCurrency, formatDate } from '../utils/format'
import type { Client, Portfolio, ActivityLog, EntityType } from '../types'

const pageStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 24,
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

const headerStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 20,
}

const headerInfoStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 6,
}

const nameStyle: React.CSSProperties = {
  fontSize: 28,
  fontWeight: 700,
  letterSpacing: '-0.03em',
  color: 'var(--text-primary)',
  margin: 0,
}

const badgesRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
}

const infoCardsGridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(3, 1fr)',
  gap: 16,
}

const infoCardTitleStyle: React.CSSProperties = {
  fontSize: 13,
  fontWeight: 600,
  color: 'var(--text-secondary, #6e6e73)',
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
  margin: '0 0 16px',
}

const infoItemStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  padding: '8px 0',
}

const infoIconStyle: React.CSSProperties = {
  flexShrink: 0,
  color: 'var(--text-tertiary, #86868b)',
}

const infoLabelStyle: React.CSSProperties = {
  fontSize: 13,
  fontWeight: 500,
  color: 'var(--text-secondary, #6e6e73)',
}

const infoValueStyle: React.CSSProperties = {
  fontSize: 15,
  fontWeight: 500,
  color: 'var(--text-primary)',
  letterSpacing: '-0.01em',
}

const tabContentStyle: React.CSSProperties = {
  marginTop: 24,
}

const overviewSectionStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 20,
}

const sectionLabelStyle: React.CSSProperties = {
  fontSize: 15,
  fontWeight: 600,
  color: 'var(--text-primary)',
  margin: '0 0 8px',
  letterSpacing: '-0.01em',
}

const noteTextStyle: React.CSSProperties = {
  fontSize: 15,
  lineHeight: 1.6,
  color: 'var(--text-secondary)',
  margin: 0,
  whiteSpace: 'pre-wrap',
}

const tagsContainerStyle: React.CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: 8,
}

const portfolioItemStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '14px 0',
  borderBottom: '1px solid var(--divider, #f0f0f0)',
}

const portfolioNameStyle: React.CSSProperties = {
  fontSize: 15,
  fontWeight: 500,
  color: 'var(--text-primary)',
}

const portfolioValueStyle: React.CSSProperties = {
  fontSize: 15,
  fontWeight: 600,
  color: 'var(--text-primary)',
  fontVariantNumeric: 'tabular-nums',
}

const activityItemStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 14,
  padding: '14px 0',
  borderBottom: '1px solid var(--divider, #f0f0f0)',
}

const activityTextStyle: React.CSSProperties = {
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  gap: 2,
}

const activityActionStyle: React.CSSProperties = {
  fontSize: 15,
  fontWeight: 500,
  color: 'var(--text-primary)',
}

const activityTimeStyle: React.CSSProperties = {
  fontSize: 13,
  color: 'var(--text-tertiary, #86868b)',
}

const documentItemStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  padding: '14px 0',
  borderBottom: '1px solid var(--divider, #f0f0f0)',
}

const entityTypeLabels: Record<EntityType, string> = {
  individual: 'Individual',
  sole_prop: 'Sole Prop',
  partnership: 'Partnership',
  s_corp: 'S Corp',
  c_corp: 'C Corp',
  llc: 'LLC',
  trust: 'Trust',
  estate: 'Estate',
  nonprofit: 'Nonprofit',
}

const statusVariantMap: Record<string, 'success' | 'warning' | 'default' | 'destructive' | 'info'> = {
  active: 'success',
  inactive: 'default',
  archived: 'destructive',
  prospect: 'info',
  former: 'warning',
  lead: 'info',
}

const riskProfileLabels: Record<string, string> = {
  conservative: 'Conservative',
  moderate_conservative: 'Moderate Conservative',
  moderate: 'Moderate',
  moderate_aggressive: 'Moderate Aggressive',
  aggressive: 'Aggressive',
}

interface Document {
  id: string
  filename: string
  file_type?: string
  uploaded_at: string
}

const clientTabs = [
  { key: 'overview', label: 'Overview' },
  { key: 'portfolios', label: 'Portfolios' },
  { key: 'documents', label: 'Documents' },
  { key: 'activity', label: 'Activity' },
]

export default function ClientDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [client, setClient] = useState<Client | null>(null)
  const [portfolios, setPortfolios] = useState<Portfolio[]>([])
  const [activities, setActivities] = useState<ActivityLog[]>([])
  const [documents, setDocuments] = useState<Document[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('overview')

  useEffect(() => {
    if (!id) return
    let cancelled = false

    async function fetchData() {
      setLoading(true)
      try {
        const [clientRes, portfoliosRes, activityRes, docsRes] = await Promise.allSettled([
          api.get<Client>(`/clients/${id}`),
          api.get<Portfolio[]>(`/clients/${id}/portfolios`),
          api.get<ActivityLog[]>(`/clients/${id}/activity`),
          api.get<Document[]>(`/clients/${id}/documents`),
        ])

        if (cancelled) return

        if (clientRes.status === 'fulfilled') setClient(clientRes.value.data)
        if (portfoliosRes.status === 'fulfilled') {
          const data = portfoliosRes.value.data
          setPortfolios(Array.isArray(data) ? data : [])
        }
        if (activityRes.status === 'fulfilled') {
          const data = activityRes.value.data
          setActivities(Array.isArray(data) ? data : [])
        }
        if (docsRes.status === 'fulfilled') {
          const data = docsRes.value.data
          setDocuments(Array.isArray(data) ? data : [])
        }
      } catch {
        // Silently handle
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchData()
    return () => { cancelled = true }
  }, [id])

  if (loading) {
    return (
      <div style={pageStyle}>
        <SkeletonLoader variant="text" width="30%" height={16} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <SkeletonLoader variant="avatar" width={64} height={64} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
            <SkeletonLoader variant="text" width="40%" height={28} />
            <SkeletonLoader variant="text" width="25%" height={14} />
          </div>
        </div>
        <div style={infoCardsGridStyle}>
          <SkeletonLoader variant="card" height={180} />
          <SkeletonLoader variant="card" height={180} />
          <SkeletonLoader variant="card" height={180} />
        </div>
        <SkeletonLoader variant="text" width="100%" height={44} />
        <SkeletonLoader variant="card" height={200} />
      </div>
    )
  }

  if (!client) {
    return (
      <div style={pageStyle}>
        <EmptyState
          icon={UserIcon}
          title="Client not found"
          description="The client you're looking for doesn't exist or has been removed."
          actionLabel="Back to Clients"
          onAction={() => navigate('/clients')}
        />
      </div>
    )
  }

  const fullName = `${client.first_name} ${client.last_name}`

  return (
    <div style={pageStyle}>
      {/* Breadcrumbs & Back */}
      <div style={backRowStyle}>
        <button style={backButtonStyle} onClick={() => navigate('/clients')}>
          <ChevronLeft size={18} strokeWidth={2} />
          Clients
        </button>
        <Breadcrumbs
          items={[
            { label: 'Dashboard', href: '/' },
            { label: 'Clients', href: '/clients' },
            { label: fullName },
          ]}
        />
      </div>

      {/* Header */}
      <motion.div
        style={headerStyle}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <Avatar name={fullName} size="lg" />
        <div style={headerInfoStyle}>
          <h1 style={nameStyle}>{fullName}</h1>
          <div style={badgesRowStyle}>
            <Badge variant="info">
              {entityTypeLabels[client.entity_type] || client.entity_type}
            </Badge>
            <Badge variant={statusVariantMap[client.status] || 'default'}>
              {client.status.charAt(0).toUpperCase() + client.status.slice(1)}
            </Badge>
            {client.risk_profile && (
              <Badge variant="default">
                {riskProfileLabels[client.risk_profile] || client.risk_profile}
              </Badge>
            )}
          </div>
        </div>
      </motion.div>

      {/* Info Cards */}
      <div style={infoCardsGridStyle}>
        {/* Contact Info */}
        <Card>
          <h3 style={infoCardTitleStyle}>Contact Information</h3>
          {client.email && (
            <div style={infoItemStyle}>
              <Mail size={16} strokeWidth={1.5} style={infoIconStyle} />
              <div>
                <div style={infoLabelStyle}>Email</div>
                <div style={infoValueStyle}>{client.email}</div>
              </div>
            </div>
          )}
          {client.phone && (
            <div style={infoItemStyle}>
              <Phone size={16} strokeWidth={1.5} style={infoIconStyle} />
              <div>
                <div style={infoLabelStyle}>Phone</div>
                <div style={infoValueStyle}>{client.phone}</div>
              </div>
            </div>
          )}
          {(client.city || client.state) && (
            <div style={infoItemStyle}>
              <MapPin size={16} strokeWidth={1.5} style={infoIconStyle} />
              <div>
                <div style={infoLabelStyle}>Location</div>
                <div style={infoValueStyle}>
                  {[client.address_line1, client.city, client.state, client.zip]
                    .filter(Boolean)
                    .join(', ')}
                </div>
              </div>
            </div>
          )}
          {client.company_name && (
            <div style={infoItemStyle}>
              <Building size={16} strokeWidth={1.5} style={infoIconStyle} />
              <div>
                <div style={infoLabelStyle}>Company</div>
                <div style={infoValueStyle}>{client.company_name}</div>
              </div>
            </div>
          )}
          {!client.email && !client.phone && !client.city && !client.company_name && (
            <p style={{ fontSize: 14, color: 'var(--text-tertiary)', margin: 0 }}>
              No contact information on file.
            </p>
          )}
        </Card>

        {/* Financial Info */}
        <Card>
          <h3 style={infoCardTitleStyle}>Financial Information</h3>
          <div style={infoItemStyle}>
            <DollarSign size={16} strokeWidth={1.5} style={infoIconStyle} />
            <div>
              <div style={infoLabelStyle}>Total AUM</div>
              <div style={{ ...infoValueStyle, fontVariantNumeric: 'tabular-nums' }}>
                {client.total_aum ? formatCurrency(client.total_aum) : '\u2014'}
              </div>
            </div>
          </div>
          {client.risk_tolerance_score !== undefined && client.risk_tolerance_score !== null && (
            <div style={infoItemStyle}>
              <Shield size={16} strokeWidth={1.5} style={infoIconStyle} />
              <div>
                <div style={infoLabelStyle}>Risk Score</div>
                <div style={infoValueStyle}>{client.risk_tolerance_score} / 100</div>
              </div>
            </div>
          )}
          {client.risk_profile && (
            <div style={infoItemStyle}>
              <Shield size={16} strokeWidth={1.5} style={infoIconStyle} />
              <div>
                <div style={infoLabelStyle}>Risk Profile</div>
                <div style={infoValueStyle}>
                  {riskProfileLabels[client.risk_profile] || client.risk_profile}
                </div>
              </div>
            </div>
          )}
        </Card>

        {/* Tax / Account Info */}
        <Card>
          <h3 style={infoCardTitleStyle}>Account Details</h3>
          <div style={infoItemStyle}>
            <Tag size={16} strokeWidth={1.5} style={infoIconStyle} />
            <div>
              <div style={infoLabelStyle}>Client Type</div>
              <div style={infoValueStyle}>
                {client.client_type.charAt(0).toUpperCase() + client.client_type.slice(1)}
              </div>
            </div>
          </div>
          <div style={infoItemStyle}>
            <Clock size={16} strokeWidth={1.5} style={infoIconStyle} />
            <div>
              <div style={infoLabelStyle}>Created</div>
              <div style={infoValueStyle}>{formatDate(client.created_at)}</div>
            </div>
          </div>
          <div style={infoItemStyle}>
            <Clock size={16} strokeWidth={1.5} style={infoIconStyle} />
            <div>
              <div style={infoLabelStyle}>Last Updated</div>
              <div style={infoValueStyle}>{formatDate(client.updated_at)}</div>
            </div>
          </div>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs tabs={clientTabs} activeTab={activeTab} onChange={setActiveTab} />

      <div style={tabContentStyle}>
        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <motion.div
            style={overviewSectionStyle}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
          >
            {/* Notes */}
            <Card>
              <h3 style={sectionLabelStyle}>Notes</h3>
              {client.notes ? (
                <p style={noteTextStyle}>{client.notes}</p>
              ) : (
                <p style={{ ...noteTextStyle, color: 'var(--text-tertiary)', fontStyle: 'italic' }}>
                  No notes added yet.
                </p>
              )}
            </Card>

            {/* Tags */}
            <Card>
              <h3 style={sectionLabelStyle}>Tags</h3>
              {client.tags && client.tags.length > 0 ? (
                <div style={tagsContainerStyle}>
                  {client.tags.map((tag) => (
                    <Badge key={tag} variant="default">{tag}</Badge>
                  ))}
                </div>
              ) : (
                <p style={{ fontSize: 14, color: 'var(--text-tertiary)', margin: 0, fontStyle: 'italic' }}>
                  No tags assigned.
                </p>
              )}
            </Card>

            {/* Assigned Advisor */}
            <Card>
              <h3 style={sectionLabelStyle}>Assigned Advisor</h3>
              {client.assigned_user ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <Avatar
                    name={client.assigned_user.full_name}
                    src={client.assigned_user.avatar_url}
                    size="sm"
                  />
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 500, color: 'var(--text-primary)' }}>
                      {client.assigned_user.full_name}
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                      {client.assigned_user.role.charAt(0).toUpperCase() + client.assigned_user.role.slice(1)}
                    </div>
                  </div>
                </div>
              ) : (
                <p style={{ fontSize: 14, color: 'var(--text-tertiary)', margin: 0, fontStyle: 'italic' }}>
                  No advisor assigned.
                </p>
              )}
            </Card>
          </motion.div>
        )}

        {/* Portfolios Tab */}
        {activeTab === 'portfolios' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
          >
            <Card>
              {portfolios.length === 0 ? (
                <EmptyState
                  icon={Briefcase}
                  title="No portfolios"
                  description="This client doesn't have any portfolios yet."
                />
              ) : (
                <div>
                  {portfolios.map((portfolio, idx) => (
                    <div
                      key={portfolio.id}
                      style={{
                        ...portfolioItemStyle,
                        ...(idx === portfolios.length - 1 ? { borderBottom: 'none' } : {}),
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{
                          width: 36,
                          height: 36,
                          borderRadius: 10,
                          backgroundColor: 'rgba(0,113,227,0.08)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}>
                          <Briefcase size={18} color="var(--accent, #0071e3)" strokeWidth={1.5} />
                        </div>
                        <div>
                          <div style={portfolioNameStyle}>{portfolio.name}</div>
                          <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                            <Badge variant={portfolio.status === 'active' ? 'success' : 'default'}>
                              {portfolio.status}
                            </Badge>
                            {' '}
                            <span style={{ marginLeft: 4 }}>
                              {portfolio.portfolio_type.charAt(0).toUpperCase() + portfolio.portfolio_type.slice(1)}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div style={portfolioValueStyle}>
                        {portfolio.total_value ? formatCurrency(portfolio.total_value) : '\u2014'}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </motion.div>
        )}

        {/* Documents Tab */}
        {activeTab === 'documents' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
          >
            <Card>
              {documents.length === 0 ? (
                <EmptyState
                  icon={FileText}
                  title="No documents"
                  description="No documents have been uploaded for this client."
                />
              ) : (
                <div>
                  {documents.map((doc, idx) => (
                    <div
                      key={doc.id}
                      style={{
                        ...documentItemStyle,
                        ...(idx === documents.length - 1 ? { borderBottom: 'none' } : {}),
                      }}
                    >
                      <div style={{
                        width: 36,
                        height: 36,
                        borderRadius: 10,
                        backgroundColor: 'rgba(88,86,214,0.08)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                        <FileText size={18} color="#5856D6" strokeWidth={1.5} />
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 15, fontWeight: 500, color: 'var(--text-primary)' }}>
                          {doc.filename}
                        </div>
                        <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                          {doc.file_type || 'Document'} &middot; {formatDate(doc.uploaded_at)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </motion.div>
        )}

        {/* Activity Tab */}
        {activeTab === 'activity' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
          >
            <Card>
              {activities.length === 0 ? (
                <EmptyState
                  icon={Clock}
                  title="No activity"
                  description="No activity has been recorded for this client yet."
                />
              ) : (
                <div>
                  {activities.map((activity, idx) => (
                    <div
                      key={activity.id}
                      style={{
                        ...activityItemStyle,
                        ...(idx === activities.length - 1 ? { borderBottom: 'none' } : {}),
                      }}
                    >
                      <Avatar
                        name={activity.user?.full_name || 'System'}
                        src={activity.user?.avatar_url}
                        size="sm"
                      />
                      <div style={activityTextStyle}>
                        <span style={activityActionStyle}>{activity.action}</span>
                        <span style={activityTimeStyle}>
                          {activity.user?.full_name || 'System'} &middot; {formatDate(activity.created_at)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </motion.div>
        )}
      </div>
    </div>
  )
}
