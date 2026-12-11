import type { ReactNode } from 'react';
import type { BrandConfig } from '../types/funnel';

interface BrandHeaderProps {
  brand: BrandConfig;
  variant?: 'dark' | 'light';
  rightSlot?: ReactNode;
  onLogoClick?: () => void;
}

export function BrandHeader({
  brand,
  variant = 'dark',
  rightSlot,
  onLogoClick,
}: BrandHeaderProps) {
  const isLight = variant === 'light';

  return (
    <header
      className={
        isLight
          ? 'relative z-10 border-b border-slate-200 bg-white'
          : 'relative z-10 border-b border-white/10 bg-black/25 backdrop-blur-md'
      }
    >
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <button
          type="button"
          onClick={onLogoClick}
          className="group flex items-center gap-3 text-left focus:outline-none"
        >
          {brand.logoUrl?.trim() ? (
            <img
              src={brand.logoUrl}
              alt={`${brand.name} logo`}
              className={`h-10 w-10 rounded-full object-cover ${
                isLight
                  ? 'border border-slate-200 shadow-xs'
                  : 'border border-rose-400/45 shadow-[0_0_18px_rgba(244,63,94,0.3)]'
              }`}
            />
          ) : (
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-xl text-white transition-transform group-hover:scale-[1.03] ${
                isLight
                  ? 'bg-slate-900 shadow-xs'
                  : 'border border-rose-400/40 bg-gradient-to-br from-rose-500 to-red-700 shadow-[0_0_20px_rgba(244,63,94,0.35)]'
              }`}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="h-5 w-5"
                aria-hidden="true"
              >
                <path
                  d="M7 6.5C7 5.67 7.9 5.16 8.6 5.6L17.4 11.1C18.06 11.51 18.06 12.49 17.4 12.9L8.6 18.4C7.9 18.84 7 18.33 7 17.5V6.5Z"
                  fill="currentColor"
                />
              </svg>
            </span>
          )}
          <div>
            <div
              className={`text-base font-bold tracking-tight ${
                isLight ? 'text-slate-900' : 'text-white'
              }`}
            >
              {brand.name || 'Clipadi'}
            </div>
            {brand.tagline && (
              <div
                className={`text-xs font-medium ${
                  isLight ? 'text-slate-500' : 'text-rose-200/70'
                }`}
              >
                {brand.tagline}
              </div>
            )}
          </div>
        </button>

        {rightSlot && <div className="flex items-center gap-2">{rightSlot}</div>}
      </div>
    </header>
  );
}
