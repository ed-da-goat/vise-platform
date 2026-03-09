import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Users, DollarSign, Briefcase, FileText, Clock } from 'lucide-react'
import { Card } from '../components/ui/Card'
import { Avatar } from '../components/ui/Avatar'
import { SkeletonLoader } from '../components/ui/SkeletonLoader'
import api from '../utils/api'
import { formatCompactCurrency, formatDate } from '../utils/format'
import type { DashboardStats, ActivityLog } from '../types'
import { useAppStore } from '../stores/appStore'

const pageStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 32,
}

const headerStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 4,
}

const titleStyle: React.CSSProperties = {
  fontSize: 34,
  fontWeight: 700,
  letterSpacing: '-0.03em',
  color: 'var(--text-primary)',
  margin: 0,
}

const subtitleStyle: React.CSSProperties = {
  fontSize: 17,
  fontWeight: 400,
  color: 'var(--text-secondary)',
  margin: 0,
  letterSpacing: '-0.01em',
}

const statsGridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(4, 1fr)',
  gap: 16,
}

const statCardContentStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
}

const statIconWrapperStyle = (color: string): React.CSSProperties => ({
  width: 40,
  height: 40,
  borderRadius: 12,
  backgroundColor: color + '14',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
})

const statValueStyle: React.CSSProperties = {
  fontSize: 32,
  fontWeight: 700,
  letterSpacing: '-0.03em',
  color: 'var(--text-primary)',
  lineHeight: 1,
  margin: 0,
}

const statLabelStyle: React.CSSProperties = {
  fontSize: 13,
  fontWeight: 500,
  color: 'var(--text-secondary)',
  letterSpacing: '0.01em',
  margin: 0,
}

const sectionTitleStyle: React.CSSProperties = {
  fontSize: 22,
  fontWeight: 600,
  letterSpacing: '-0.02em',
  color: 'var(--text-primary)',
  margin: 0,
  marginBottom: 16,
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
  letterSpacing: '-0.01em',
}

const activityTimeStyle: React.CSSProperties = {
  fontSize: 13,
  fontWeight: 400,
  color: 'var(--text-tertiary, #86868b)',
}

const skeletonStatsStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(4, 1fr)',
  gap: 16,
}

interface StatCardConfig {
  label: string
  icon: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>
  color: string
  getValue: (stats: DashboardStats) => string | number
}

const statCards: StatCardConfig[] = [
  {
    label: 'Total Clients',
    icon: Users,
    color: '#0071e3',
    getValue: (s) => s.total_clients,
  },
  {
    label: 'Total AUM',
    icon: DollarSign,
    color: '#34C759',
    getValue: (s) => formatCompactCurrency(s.total_aum),
  },
  {
    label: 'Portfolios',
    icon: Briefcase,
    color: '#5856D6',
    getValue: (s) => s.total_portfolios,
  },
  {
    label: 'Proposals',
    icon: FileText,
    color: '#FF9500',
    getValue: (s) => s.total_proposals,
  },
]

function formatRelativeTime(dateStr: string): string {
  const now = new Date()
  const date = new Date(dateStr)
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  return formatDate(dateStr)
}

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [activities, setActivities] = useState<ActivityLog[]>([])
  const [loading, setLoading] = useState(true)
  const setDashboardStats = useAppStore((s) => s.setDashboardStats)

  useEffect(() => {
    let cancelled = false

    async function fetchData() {
      setLoading(true)
      try {
        const [statsRes, activityRes] = await Promise.allSettled([
          api.get<DashboardStats>('/dashboard/stats'),
          api.get<ActivityLog[]>('/dashboard/activity'),
        ])

        if (cancelled) return

        if (statsRes.status === 'fulfilled') {
          setStats(statsRes.value.data)
          setDashboardStats(statsRes.value.data)
        }
        if (activityRes.status === 'fulfilled') {
          setActivities(activityRes.value.data)
        }
      } catch {
        // Silently handle — UI shows skeletons or empty state
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchData()
    return () => { cancelled = true }
  }, [setDashboardStats])

  return (
    <div style={pageStyle}>
      <div style={headerStyle}>
        <h1 style={titleStyle}>Dashboard</h1>
        <p style={subtitleStyle}>Welcome to VISE Platform</p>
      </div>

      {/* Stat Cards */}
      {loading ? (
        <div style={skeletonStatsStyle}>
          {[0, 1, 2, 3].map((i) => (
            <Card key={i}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <SkeletonLoader variant="avatar" width={40} height={40} />
                <SkeletonLoader variant="text" width="40%" height={32} />
                <SkeletonLoader variant="text" width="60%" height={14} />
              </div>
            </Card>
          ))}
        </div>
      ) : stats ? (
        <div style={statsGridStyle}>
          {statCards.map((card, idx) => {
            const Icon = card.icon
            return (
              <motion.div
                key={card.label}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: idx * 0.08, ease: 'easeOut' }}
              >
                <Card hoverable>
                  <div style={statCardContentStyle}>
                    <div style={statIconWrapperStyle(card.color)}>
                      <Icon size={20} color={card.color} strokeWidth={2} />
                    </div>
                    <p style={statValueStyle}>{card.getValue(stats)}</p>
                    <p style={statLabelStyle}>{card.label}</p>
                  </div>
                </Card>
              </motion.div>
            )
          })}
        </div>
      ) : null}

      {/* Recent Activity */}
      <div>
        <h2 style={sectionTitleStyle}>Recent Activity</h2>
        <Card>
          {loading ? (
            <SkeletonLoader variant="table" count={5} />
          ) : activities.length === 0 ? (
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              padding: '40px 0',
              gap: 8,
            }}>
              <Clock size={28} color="var(--text-tertiary, #86868b)" strokeWidth={1.5} />
              <p style={{
                fontSize: 15,
                color: 'var(--text-secondary)',
                fontWeight: 500,
                margin: 0,
              }}>
                No recent activity
              </p>
            </div>
          ) : (
            <div>
              {activities.map((activity, idx) => (
                <motion.div
                  key={activity.id}
                  style={{
                    ...activityItemStyle,
                    ...(idx === activities.length - 1 ? { borderBottom: 'none' } : {}),
                  }}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: idx * 0.04 }}
                >
                  <Avatar
                    name={activity.user?.full_name || 'System'}
                    src={activity.user?.avatar_url}
                    size="sm"
                  />
                  <div style={activityTextStyle}>
                    <span style={activityActionStyle}>{activity.action}</span>
                    <span style={activityTimeStyle}>
                      {activity.user?.full_name || 'System'} &middot; {formatRelativeTime(activity.created_at)}
                    </span>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
