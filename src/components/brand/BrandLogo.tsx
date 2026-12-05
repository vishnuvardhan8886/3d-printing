import React from 'react';
import Link from 'next/link';
import { BRAND_CONFIG } from '@/config/brand';

export interface BrandLogoProps {
  variant?: 'full' | 'compact' | 'icon' | 'admin';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  href?: string | null;
  showTagline?: boolean;
}

export const BrandLogoMark: React.FC<{ size?: 'sm' | 'md' | 'lg'; className?: string }> = ({
  size = 'md',
  className = '',
}) => {
  const dimensions = {
    sm: 'w-7 h-7',
    md: 'w-8 h-8',
    lg: 'w-11 h-11',
  }[size];

  const iconDim = {
    sm: 20,
    md: 24,
    lg: 32,
  }[size];

  return (
    <div
      className={`relative flex items-center justify-center rounded-xl bg-gradient-to-br from-[#253047] via-[#1e2738] to-[#151c29] text-white shadow-sm ring-1 ring-white/10 ${dimensions} ${className}`}
      aria-hidden="true"
    >
      <svg
        width={iconDim}
        height={iconDim}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="transform transition-transform group-hover:scale-105"
      >
        {/* Layer 3 - Top layer wings (additive slice) */}
        <path
          d="M5 7L16 19L27 7"
          stroke="#8BB8E8"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Layer 2 - Mid precision layer */}
        <path
          d="M8.5 13L16 21.5L23.5 13"
          stroke="#60A5FA"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeOpacity="0.9"
        />
        {/* Layer 1 - Foundation base apex forge */}
        <path
          d="M12 19L16 24.5L20 19"
          stroke="#3B82F6"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Central precision nozzle node dot */}
        <circle cx="16" cy="11.5" r="1.5" fill="#FFFFFF" />
      </svg>
      {/* Subtle top edge specular highlight */}
      <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-blue-400/30 to-transparent" />
    </div>
  );
};

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'full',
  size = 'md',
  className = '',
  href = '/',
  showTagline = false,
}) => {
  const content = (
    <div className={`group flex items-center gap-2.5 ${className}`}>
      <BrandLogoMark size={size} />

      {variant !== 'icon' && (
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5">
            <span
              className={`font-extrabold tracking-tight text-content-primary leading-none ${
                size === 'lg' ? 'text-xl' : size === 'sm' ? 'text-sm' : 'text-base sm:text-lg'
              }`}
            >
              {BRAND_CONFIG.name}
            </span>
            {variant === 'admin' && (
              <span className="text-[10px] font-semibold bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 px-1.5 py-0.5 rounded tracking-wide uppercase">
                Admin
              </span>
            )}
          </div>

          {showTagline ? (
            <span className="text-[10px] text-content-secondary font-medium tracking-wide block mt-0.5">
              {BRAND_CONFIG.tagline}
            </span>
          ) : (
            variant === 'full' && (
              <span className="text-[10px] text-content-secondary font-semibold tracking-wider uppercase block mt-0.5">
                Studio
              </span>
            )
          )}
        </div>
      )}
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="inline-flex items-center focus:outline-hidden">
        {content}
      </Link>
    );
  }

  return content;
};

export default BrandLogo;
