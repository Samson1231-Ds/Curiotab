import { memo, useState } from 'react';

interface CurioLogoMarkProps {
  size?: 'sm' | 'md' | 'lg';
}

export const CurioLogoMark = memo(function CurioLogoMark({ size = 'md' }: CurioLogoMarkProps) {
  const [imgError, setImgError] = useState(false);

  const boxClass =
    size === 'lg'
      ? 'w-14 h-14 rounded-[14px]'
      : size === 'sm'
        ? 'w-8 h-8 rounded-[8px]'
        : 'w-10 h-10 rounded-[10px]';

  const svgClass =
    size === 'lg' ? 'w-8 h-8' : size === 'sm' ? 'w-5 h-5' : 'w-6 h-6';

  return (
    <span className={`glass-icon-wrap ${boxClass} shrink-0`}>
      <span className={`glass-icon-badge ${boxClass} flex items-center justify-center overflow-hidden`}>
        {!imgError ? (
          <img
            src="/logo.jpg"
            alt="CurioTab logo"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <svg
            viewBox="0 0 48 32"
            fill="none"
            className={`${svgClass} text-[var(--bt-text)]`}
            aria-hidden="true"
          >
            <path
              d="M4 11C4 8.79086 5.79086 7 8 7H19C21.2091 7 23 8.79086 23 11V21H4V11Z"
              fill="var(--bt-accent)"
            />
            <path
              d="M25 13C25 11.3431 26.3431 10 28 10H32C33.6569 10 35 11.3431 35 13V21H25V13Z"
              fill="currentColor"
            />
            <path
              d="M37 13C37 11.3431 38.3431 10 40 10H42C43.6569 10 45 11.3431 45 13V21H37V13Z"
              fill="currentColor"
              fillOpacity="0.72"
            />
            <rect x="2" y="21" width="44" height="4.5" rx="2.25" fill="currentColor" />
          </svg>
        )}
      </span>
    </span>
  );
});
