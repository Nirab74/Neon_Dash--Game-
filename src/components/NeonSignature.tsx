import { SIGNATURE_LOGO_TEXT } from '../data/catalog';

interface NeonSignatureProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Custom futuristic gaming-brand signature logo reading "NIRAB DEBNATH".
 * Combines brushed metallic silver, electric blue accents, angular ND monogram,
 * and a subtle animated specular sheen.
 */
export function NeonSignature({ size = 'md', className = '' }: NeonSignatureProps) {
  const isCompact = size === 'xs' || size === 'sm';
  const textSize =
    size === 'lg'
      ? 'text-lg min-[400px]:text-2xl sm:text-4xl tracking-[0.16em] sm:tracking-[0.26em]'
      : size === 'md'
      ? 'text-base min-[400px]:text-lg sm:text-2xl tracking-[0.15em] sm:tracking-[0.24em]'
      : size === 'sm'
      ? 'text-[11px] sm:text-sm tracking-[0.16em] sm:tracking-[0.22em]'
      : 'text-[10px] sm:text-[11px] tracking-[0.15em] sm:tracking-[0.2em]';

  const emblemSize =
    size === 'lg' ? 'w-8 h-8 sm:w-11 sm:h-11' : size === 'md' ? 'w-7 h-7 sm:w-8 sm:h-8' : size === 'sm' ? 'w-5 h-5 sm:w-6 sm:h-6' : 'w-5 h-5';

  const ruleWidth =
    size === 'lg' ? 'w-48 sm:w-80' : size === 'md' ? 'w-40 sm:w-60' : size === 'sm' ? 'w-28 sm:w-32' : 'w-24 sm:w-28';

  return (
    <div
      className={`inline-flex flex-col items-center select-none max-w-full ${className}`}
      aria-label={SIGNATURE_LOGO_TEXT}
    >
      <div className={`inline-flex items-center max-w-full ${isCompact ? 'gap-1.5 sm:gap-2' : 'gap-2 sm:gap-3'}`}>
        {/* Custom angular metallic ND monogram emblem */}
        <svg
          viewBox="0 0 40 40"
          className={`${emblemSize} shrink-0`}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="ndMonogramMetal" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f8fafc" />
              <stop offset="48%" stopColor="#94a3b8" />
              <stop offset="100%" stopColor="#38bdf8" />
            </linearGradient>
            <linearGradient id="ndMonogramBlue" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#0284c7" />
              <stop offset="100%" stopColor="#7dd3fc" />
            </linearGradient>
          </defs>
          <polygon
            points="20,2 37,11 37,29 20,38 3,29 3,11"
            fill="#0b1120"
            stroke="url(#ndMonogramMetal)"
            strokeWidth="2"
          />
          <path
            d="M11 27 L11 13 L21 27 L21 13"
            fill="none"
            stroke="url(#ndMonogramMetal)"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M25 13 L25 27 L28.5 27 C31.5 27 32.5 23.5 32.5 20 C32.5 16.5 31.5 13 28.5 13 Z"
            fill="none"
            stroke="url(#ndMonogramBlue)"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        <span
          className={`font-display font-extrabold whitespace-nowrap text-transparent bg-clip-text signature-metal ${textSize}`}
        >
          {SIGNATURE_LOGO_TEXT}
        </span>
      </div>

      {/* Sculpted metallic hairline accent bar */}
      <svg
        viewBox="0 0 280 12"
        className={`${ruleWidth} h-2.5 mt-0.5 overflow-visible`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="ndBrandLine" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#94a3b8" stopOpacity="0" />
            <stop offset="28%" stopColor="#cbd5e1" stopOpacity="0.95" />
            <stop offset="52%" stopColor="#38bdf8" />
            <stop offset="76%" stopColor="#e2e8f0" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M4 6 L96 6 L108 2.5 L172 2.5 L184 6 L276 6"
          fill="none"
          stroke="url(#ndBrandLine)"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <line
          x1="112"
          y1="8.5"
          x2="168"
          y2="8.5"
          stroke="#38bdf8"
          strokeWidth="1.2"
          strokeOpacity="0.7"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
