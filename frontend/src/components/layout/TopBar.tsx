import { useState, useEffect } from 'react'
import { Search, Bell } from 'lucide-react'

const styles = {
  topBar: {
    position: 'sticky' as const,
    top: 0,
    left: 'var(--sidebar-width, 260px)',
    right: 0,
    height: 'var(--topbar-height, 52px)',
    display: 'flex',
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    padding: '0 24px',
    backgroundColor: 'var(--frosted-bg, rgba(255, 255, 255, 0.72))',
    borderBottom: '0.5px solid var(--border)',
    zIndex: 50,
    transition: 'backdrop-filter 0.2s ease',
  },
  topBarScrolled: {
    backdropFilter: 'blur(20px) saturate(180%)',
    WebkitBackdropFilter: 'blur(20px) saturate(180%)',
  },
  left: {
    display: 'flex',
    alignItems: 'center' as const,
  },
  right: {
    display: 'flex',
    alignItems: 'center' as const,
    gap: 4,
  },
  iconButton: {
    display: 'flex',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    width: 34,
    height: 34,
    borderRadius: 8,
    border: 'none',
    backgroundColor: 'transparent',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
    transition: 'background-color 0.15s ease',
  },
  avatar: {
    display: 'flex',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    width: 32,
    height: 32,
    borderRadius: '50%',
    backgroundColor: 'var(--accent)',
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 600,
    letterSpacing: '0.02em',
    marginLeft: 8,
    cursor: 'pointer',
  },
}

export function TopBar() {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 0)
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <header
      style={{
        ...styles.topBar,
        ...(scrolled ? styles.topBarScrolled : {}),
      }}
    >
      {/* Left: Page title placeholder */}
      <div style={styles.left} />

      {/* Right: Actions */}
      <div style={styles.right}>
        <button
          style={styles.iconButton}
          aria-label="Search"
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = 'rgba(0, 0, 0, 0.04)'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'transparent'
          }}
        >
          <Search size={18} strokeWidth={1.8} />
        </button>

        <button
          style={styles.iconButton}
          aria-label="Notifications"
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = 'rgba(0, 0, 0, 0.04)'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'transparent'
          }}
        >
          <Bell size={18} strokeWidth={1.8} />
        </button>

        <div style={styles.avatar}>EA</div>
      </div>
    </header>
  )
}

export default TopBar
