import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  Briefcase,
  RefreshCw,
  Scissors,
  DollarSign,
  GitCompare,
  FileText,
  Zap,
  Settings,
  Sun,
  Moon,
} from 'lucide-react'
import { useTheme } from '../../stores/themeStore'

interface NavItem {
  label: string
  path: string
  icon: React.ElementType
}

interface NavSection {
  title: string
  items: NavItem[]
}

const navSections: NavSection[] = [
  {
    title: 'Main',
    items: [
      { label: 'Dashboard', path: '/', icon: LayoutDashboard },
      { label: 'Clients', path: '/clients', icon: Users },
      { label: 'Portfolios', path: '/portfolios', icon: Briefcase },
    ],
  },
  {
    title: 'Manage',
    items: [
      { label: 'Rebalance', path: '/manage/rebalance', icon: RefreshCw },
      { label: 'Tax Harvesting', path: '/manage/tax-harvesting', icon: Scissors },
      { label: 'Cash Management', path: '/manage/cash', icon: DollarSign },
    ],
  },
  {
    title: 'Explain',
    items: [
      { label: 'Comparisons', path: '/comparisons', icon: GitCompare },
      { label: 'Reports', path: '/reports', icon: FileText },
    ],
  },
  {
    title: 'System',
    items: [
      { label: 'Workflows', path: '/workflows', icon: Zap },
      { label: 'Settings', path: '/settings', icon: Settings },
    ],
  },
]

const styles = {
  sidebar: {
    position: 'fixed' as const,
    top: 0,
    left: 0,
    width: 'var(--sidebar-width, 260px)',
    height: '100vh',
    backgroundColor: 'var(--bg-secondary)',
    borderRight: '0.5px solid var(--border)',
    display: 'flex',
    flexDirection: 'column' as const,
    zIndex: 100,
    overflowY: 'auto' as const,
  },
  logoArea: {
    padding: '20px 20px 12px',
    borderBottom: '0.5px solid var(--border)',
  },
  logoText: {
    fontSize: 22,
    fontWeight: 700,
    color: 'var(--text-primary)',
    letterSpacing: '-0.02em',
    lineHeight: 1,
    margin: 0,
  },
  logoSubtitle: {
    fontSize: 11,
    fontWeight: 500,
    color: 'var(--text-secondary)',
    letterSpacing: '0.04em',
    textTransform: 'uppercase' as const,
    marginTop: 2,
  },
  nav: {
    flex: 1,
    padding: '12px 12px 0',
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: 600,
    color: 'var(--text-secondary)',
    letterSpacing: '0.04em',
    textTransform: 'uppercase' as const,
    padding: '16px 8px 6px',
    margin: 0,
  },
  navLink: {
    display: 'flex',
    alignItems: 'center' as const,
    gap: 10,
    height: 36,
    padding: '0 10px',
    borderRadius: 8,
    fontSize: 14,
    fontWeight: 500,
    color: 'var(--text-secondary)',
    textDecoration: 'none',
    transition: 'background-color 0.15s ease, color 0.15s ease',
    cursor: 'pointer',
  },
  navLinkActive: {
    backgroundColor: 'var(--accent-subtle)',
    color: 'var(--accent)',
  },
  navLinkHover: {
    backgroundColor: 'rgba(0, 0, 0, 0.04)',
  },
  footer: {
    padding: '12px 16px',
    borderTop: '0.5px solid var(--border)',
  },
  themeToggle: {
    display: 'flex',
    alignItems: 'center' as const,
    gap: 10,
    height: 36,
    padding: '0 10px',
    borderRadius: 8,
    fontSize: 13,
    fontWeight: 500,
    color: 'var(--text-secondary)',
    backgroundColor: 'transparent',
    border: 'none',
    cursor: 'pointer',
    width: '100%',
    transition: 'background-color 0.15s ease',
  },
}

export function Sidebar() {
  const { theme, toggleTheme } = useTheme()

  return (
    <aside style={styles.sidebar}>
      {/* Logo */}
      <div style={styles.logoArea}>
        <h1 style={styles.logoText}>VISE</h1>
        <div style={styles.logoSubtitle}>Platform</div>
      </div>

      {/* Navigation */}
      <nav style={styles.nav}>
        {navSections.map((section) => (
          <div key={section.title}>
            <p style={styles.sectionTitle}>{section.title}</p>
            {section.items.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === '/'}
                  style={({ isActive }) => ({
                    ...styles.navLink,
                    ...(isActive ? styles.navLinkActive : {}),
                  })}
                  onMouseEnter={(e) => {
                    const target = e.currentTarget
                    if (!target.classList.contains('active')) {
                      Object.assign(target.style, {
                        backgroundColor: 'rgba(0, 0, 0, 0.04)',
                      })
                    }
                  }}
                  onMouseLeave={(e) => {
                    const target = e.currentTarget
                    if (!target.classList.contains('active')) {
                      target.style.backgroundColor = ''
                    }
                  }}
                >
                  <Icon size={18} strokeWidth={1.8} />
                  <span>{item.label}</span>
                </NavLink>
              )
            })}
          </div>
        ))}
      </nav>

      {/* Footer: Dark Mode Toggle */}
      <div style={styles.footer}>
        <button
          style={styles.themeToggle}
          onClick={toggleTheme}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = 'rgba(0, 0, 0, 0.04)'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'transparent'
          }}
        >
          {theme === 'light' ? (
            <Moon size={18} strokeWidth={1.8} />
          ) : (
            <Sun size={18} strokeWidth={1.8} />
          )}
          <span>{theme === 'light' ? 'Dark Mode' : 'Light Mode'}</span>
        </button>
      </div>
    </aside>
  )
}

export default Sidebar
