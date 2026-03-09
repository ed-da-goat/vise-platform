import React from 'react';

type SkeletonVariant = 'text' | 'card' | 'avatar' | 'table';

interface SkeletonLoaderProps {
  variant?: SkeletonVariant;
  width?: string | number;
  height?: string | number;
  count?: number;
  className?: string;
}

const shimmerKeyframes = `
@keyframes skeleton-shimmer {
  0% {
    background-position: -200% 0;
  }
  100% {
    background-position: 200% 0;
  }
}
`;

const baseShimmerStyle: React.CSSProperties = {
  background:
    'linear-gradient(90deg, var(--bg-secondary, #f5f5f7) 25%, rgba(0,0,0,0.04) 50%, var(--bg-secondary, #f5f5f7) 75%)',
  backgroundSize: '200% 100%',
  animation: 'skeleton-shimmer 1.5s ease-in-out infinite',
  borderRadius: 'var(--radius-sm, 8px)',
};

const getVariantStyles = (
  variant: SkeletonVariant,
  width?: string | number,
  height?: string | number
): React.CSSProperties => {
  switch (variant) {
    case 'text':
      return {
        ...baseShimmerStyle,
        width: width || '100%',
        height: height || 14,
        borderRadius: 6,
      };
    case 'card':
      return {
        ...baseShimmerStyle,
        width: width || '100%',
        height: height || 120,
        borderRadius: 'var(--radius-md, 12px)',
      };
    case 'avatar':
      return {
        ...baseShimmerStyle,
        width: width || 40,
        height: height || 40,
        borderRadius: '50%',
      };
    case 'table':
      return {
        ...baseShimmerStyle,
        width: width || '100%',
        height: height || 16,
        borderRadius: 6,
      };
    default:
      return {
        ...baseShimmerStyle,
        width: width || '100%',
        height: height || 14,
      };
  }
};

const tableRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 16,
  padding: '12px 0',
  borderBottom: '1px solid var(--divider, #f0f0f0)',
};

export const SkeletonLoader: React.FC<SkeletonLoaderProps> = ({
  variant = 'text',
  width,
  height,
  count = 1,
  className,
}) => {
  if (variant === 'table') {
    const rows = count > 0 ? count : 5;
    return (
      <div className={className}>
        <style>{shimmerKeyframes}</style>
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} style={tableRowStyle}>
            <div
              style={{
                ...getVariantStyles('avatar', 32, 32),
              }}
            />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div
                style={{
                  ...getVariantStyles('text'),
                  width: `${60 + Math.random() * 30}%`,
                  height: 14,
                }}
              />
              <div
                style={{
                  ...getVariantStyles('text'),
                  width: `${30 + Math.random() * 20}%`,
                  height: 10,
                }}
              />
            </div>
            <div
              style={{
                ...getVariantStyles('text'),
                width: 60,
                height: 14,
              }}
            />
          </div>
        ))}
      </div>
    );
  }

  if (count > 1) {
    return (
      <div
        className={className}
        style={{ display: 'flex', flexDirection: 'column', gap: variant === 'card' ? 12 : 8 }}
      >
        <style>{shimmerKeyframes}</style>
        {Array.from({ length: count }).map((_, i) => (
          <div
            key={i}
            style={{
              ...getVariantStyles(variant, width, height),
              ...(variant === 'text' && i > 0 ? { width: `${70 + Math.random() * 25}%` } : {}),
            }}
          />
        ))}
      </div>
    );
  }

  return (
    <div className={className}>
      <style>{shimmerKeyframes}</style>
      <div style={getVariantStyles(variant, width, height)} />
    </div>
  );
};
