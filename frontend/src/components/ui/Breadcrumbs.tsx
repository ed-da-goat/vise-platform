import React from 'react';

interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
}

const navStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 0,
  fontSize: 13,
  fontWeight: 400,
  letterSpacing: '-0.01em',
};

const linkStyle: React.CSSProperties = {
  color: 'var(--text-secondary, #6e6e73)',
  textDecoration: 'none',
  cursor: 'pointer',
  transition: 'color 150ms ease',
  padding: '2px 0',
  borderBottom: '1px solid transparent',
};

const currentStyle: React.CSSProperties = {
  color: 'var(--text-primary, #1d1d1f)',
  fontWeight: 600,
};

const separatorStyle: React.CSSProperties = {
  color: 'var(--text-secondary, #6e6e73)',
  opacity: 0.5,
  margin: '0 8px',
  fontSize: 12,
  userSelect: 'none',
};

export const Breadcrumbs: React.FC<BreadcrumbsProps> = ({ items }) => {
  return (
    <nav style={navStyle} aria-label="Breadcrumb">
      {items.map((item, index) => {
        const isLast = index === items.length - 1;

        return (
          <React.Fragment key={index}>
            {index > 0 && <span style={separatorStyle}>/</span>}
            {isLast || !item.href ? (
              <span style={isLast ? currentStyle : linkStyle} aria-current={isLast ? 'page' : undefined}>
                {item.label}
              </span>
            ) : (
              <a
                href={item.href}
                style={linkStyle}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLAnchorElement).style.color =
                    'var(--text-primary, #1d1d1f)';
                  (e.currentTarget as HTMLAnchorElement).style.borderBottomColor =
                    'var(--text-primary, #1d1d1f)';
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLAnchorElement).style.color =
                    'var(--text-secondary, #6e6e73)';
                  (e.currentTarget as HTMLAnchorElement).style.borderBottomColor = 'transparent';
                }}
              >
                {item.label}
              </a>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
};
