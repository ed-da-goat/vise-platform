import { ReactNode } from 'react'

interface PageWrapperProps {
  title?: string
  subtitle?: string
  children: ReactNode
}

const styles = {
  wrapper: {
    padding: '32px 32px 48px',
    maxWidth: 1200,
    marginLeft: 0,
    marginRight: 'auto',
  },
  header: {
    marginBottom: 28,
  },
  title: {
    fontSize: 34,
    fontWeight: 700,
    letterSpacing: '-0.03em',
    color: 'var(--text-primary)',
    margin: 0,
    lineHeight: 1.15,
  },
  subtitle: {
    fontSize: 15,
    color: 'var(--text-secondary)',
    marginTop: 4,
    lineHeight: 1.4,
  },
}

export function PageWrapper({ title, subtitle, children }: PageWrapperProps) {
  return (
    <div style={styles.wrapper}>
      {(title || subtitle) && (
        <div style={styles.header}>
          {title && <h1 style={styles.title}>{title}</h1>}
          {subtitle && <p style={styles.subtitle}>{subtitle}</p>}
        </div>
      )}
      {children}
    </div>
  )
}

export default PageWrapper
