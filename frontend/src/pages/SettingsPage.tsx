import { motion } from 'framer-motion'
import { Moon, Sun, User } from 'lucide-react'
import { Card } from '../components/ui/Card'
import { Toggle } from '../components/ui/Toggle'
import { Avatar } from '../components/ui/Avatar'
import { Badge } from '../components/ui/Badge'
import { useTheme } from '../stores/themeStore'
import { useAppStore } from '../stores/appStore'

const pageStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 24,
  maxWidth: 640,
}

const titleStyle: React.CSSProperties = {
  fontSize: 34,
  fontWeight: 700,
  letterSpacing: '-0.03em',
  color: 'var(--text-primary)',
  margin: 0,
}

const sectionTitleStyle: React.CSSProperties = {
  fontSize: 13,
  fontWeight: 600,
  color: 'var(--text-secondary, #6e6e73)',
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
  margin: '0 0 12px',
}

const themeRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
}

const themeInfoStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 12,
}

const themeIconWrapperStyle: React.CSSProperties = {
  width: 40,
  height: 40,
  borderRadius: 10,
  backgroundColor: 'var(--bg-secondary, #f5f5f7)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
}

const themeLabelStyle: React.CSSProperties = {
  fontSize: 15,
  fontWeight: 500,
  color: 'var(--text-primary)',
  letterSpacing: '-0.01em',
}

const themeDescStyle: React.CSSProperties = {
  fontSize: 13,
  color: 'var(--text-secondary, #6e6e73)',
  marginTop: 2,
}

const profileRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 16,
}

const profileInfoStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 2,
}

const profileNameStyle: React.CSSProperties = {
  fontSize: 17,
  fontWeight: 600,
  color: 'var(--text-primary)',
  letterSpacing: '-0.01em',
}

const profileEmailStyle: React.CSSProperties = {
  fontSize: 14,
  color: 'var(--text-secondary)',
}

const profileDetailStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
  marginTop: 16,
  paddingTop: 16,
  borderTop: '1px solid var(--divider, #f0f0f0)',
}

const detailRowStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
}

const detailLabelStyle: React.CSSProperties = {
  fontSize: 14,
  color: 'var(--text-secondary, #6e6e73)',
}

const detailValueStyle: React.CSSProperties = {
  fontSize: 14,
  fontWeight: 500,
  color: 'var(--text-primary)',
}

export default function SettingsPage() {
  const { theme, toggleTheme } = useTheme()
  const currentUser = useAppStore((s) => s.currentUser)

  return (
    <div style={pageStyle}>
      <motion.h1
        style={titleStyle}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        Settings
      </motion.h1>

      {/* Appearance */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.05 }}
      >
        <h2 style={sectionTitleStyle}>Appearance</h2>
        <Card>
          <div style={themeRowStyle}>
            <div style={themeInfoStyle}>
              <div style={themeIconWrapperStyle}>
                {theme === 'dark' ? (
                  <Moon size={20} color="var(--text-secondary)" strokeWidth={1.5} />
                ) : (
                  <Sun size={20} color="var(--text-secondary)" strokeWidth={1.5} />
                )}
              </div>
              <div>
                <div style={themeLabelStyle}>Dark Mode</div>
                <div style={themeDescStyle}>
                  {theme === 'dark' ? 'Dark theme is active' : 'Switch to dark theme'}
                </div>
              </div>
            </div>
            <Toggle
              checked={theme === 'dark'}
              onChange={toggleTheme}
            />
          </div>
        </Card>
      </motion.div>

      {/* Profile */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
      >
        <h2 style={sectionTitleStyle}>Profile</h2>
        <Card>
          {currentUser ? (
            <>
              <div style={profileRowStyle}>
                <Avatar
                  name={currentUser.full_name}
                  src={currentUser.avatar_url}
                  size="lg"
                />
                <div style={profileInfoStyle}>
                  <div style={profileNameStyle}>{currentUser.full_name}</div>
                  <div style={profileEmailStyle}>{currentUser.email}</div>
                  <div style={{ marginTop: 4 }}>
                    <Badge variant="info">
                      {currentUser.role.charAt(0).toUpperCase() + currentUser.role.slice(1)}
                    </Badge>
                  </div>
                </div>
              </div>
              <div style={profileDetailStyle}>
                {currentUser.firm_name && (
                  <div style={detailRowStyle}>
                    <span style={detailLabelStyle}>Firm</span>
                    <span style={detailValueStyle}>{currentUser.firm_name}</span>
                  </div>
                )}
                <div style={detailRowStyle}>
                  <span style={detailLabelStyle}>Status</span>
                  <Badge variant={currentUser.is_active ? 'success' : 'default'}>
                    {currentUser.is_active ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
              </div>
            </>
          ) : (
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              padding: '32px 0',
              gap: 8,
            }}>
              <div style={{
                width: 48,
                height: 48,
                borderRadius: 12,
                backgroundColor: 'var(--bg-secondary, #f5f5f7)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <User size={24} color="var(--text-tertiary, #86868b)" strokeWidth={1.5} />
              </div>
              <p style={{
                fontSize: 15,
                color: 'var(--text-secondary)',
                fontWeight: 500,
                margin: 0,
              }}>
                No user profile loaded
              </p>
              <p style={{
                fontSize: 13,
                color: 'var(--text-tertiary)',
                margin: 0,
              }}>
                User info will appear once the backend is connected.
              </p>
            </div>
          )}
        </Card>
      </motion.div>
    </div>
  )
}
