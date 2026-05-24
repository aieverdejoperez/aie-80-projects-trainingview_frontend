import { cn } from '@/lib/utils/cn';
import { type SVGAttributes, forwardRef } from 'react';

// CMP-LOGO-TRAININGVIEW — official mark + wordmark.
// Concept: T crossbar (training foundation) + ascending sparkline (progression) +
// teal endpoint dot (the "view" — moment of analytical clarity).
// Tokens: navy primary `var(--color-primary)` · accent teal `var(--color-accent)`.

type LogoVariant = 'mark' | 'horizontal' | 'stacked';
type LogoTone = 'brand' | 'inverse' | 'mono';

interface LogoProps extends SVGAttributes<SVGSVGElement> {
  variant?: LogoVariant;
  tone?: LogoTone;
  size?: number;
  withWordmark?: boolean;
}

const TONES: Record<LogoTone, { primary: string; accent: string; word1: string; word2: string }> = {
  brand: {
    primary: 'var(--color-primary)',
    accent: 'var(--color-accent)',
    word1: 'var(--color-text-strong)',
    word2: 'var(--color-accent)',
  },
  inverse: {
    primary: 'var(--color-surface)',
    accent: 'var(--color-accent)',
    word1: 'var(--color-surface)',
    word2: 'var(--color-accent)',
  },
  mono: {
    primary: 'currentColor',
    accent: 'currentColor',
    word1: 'currentColor',
    word2: 'currentColor',
  },
};

function MarkPath({ primary, accent }: { primary: string; accent: string }) {
  return (
    <>
      <path
        d="M5 8 H21"
        stroke={primary}
        strokeWidth="3"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d="M13 8 L13 19"
        stroke={primary}
        strokeWidth="3"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d="M6 25 L12 21 L17 23 L22 16 L26 12"
        stroke={primary}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        fill="none"
      />
      <circle cx="26" cy="12" r="2.6" fill={accent} />
    </>
  );
}

export const Logo = forwardRef<SVGSVGElement, LogoProps>(function Logo(
  { variant = 'horizontal', tone = 'brand', size, className, withWordmark = true, ...props },
  ref,
) {
  const palette = TONES[tone];

  if (variant === 'mark') {
    const s = size ?? 32;
    return (
      <svg
        ref={ref}
        width={s}
        height={s}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="TrainingView"
        className={cn('shrink-0', className)}
        {...props}
      >
        <MarkPath primary={palette.primary} accent={palette.accent} />
      </svg>
    );
  }

  if (variant === 'stacked') {
    const s = size ?? 64;
    return (
      <svg
        ref={ref}
        width={s}
        height={(s * 92) / 64}
        viewBox="0 0 64 92"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="TrainingView"
        className={cn('shrink-0', className)}
        {...props}
      >
        <g transform="translate(16 0)">
          <MarkPath primary={palette.primary} accent={palette.accent} />
        </g>
        {withWordmark && (
          <g
            fontFamily="var(--font-display, Inter Tight)"
            fontWeight={700}
            fontSize="14"
            letterSpacing="-0.02em"
          >
            <text x="32" y="58" textAnchor="middle" fill={palette.word1}>
              Training
            </text>
            <text x="32" y="76" textAnchor="middle" fill={palette.word2}>
              View
            </text>
          </g>
        )}
      </svg>
    );
  }

  // horizontal (default)
  const h = size ?? 28;
  const w = (h * 168) / 28;
  return (
    <svg
      ref={ref}
      width={w}
      height={h}
      viewBox="0 0 168 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="TrainingView"
      className={cn('shrink-0', className)}
      {...props}
    >
      <g transform="translate(0 -2)">
        <MarkPath primary={palette.primary} accent={palette.accent} />
      </g>
      {withWordmark && (
        <g
          fontFamily="var(--font-display, Inter Tight)"
          fontWeight={700}
          fontSize="18"
          letterSpacing="-0.02em"
        >
          <text x="40" y="20" fill={palette.word1}>
            Training
          </text>
          <text x="108" y="20" fill={palette.word2}>
            View
          </text>
        </g>
      )}
    </svg>
  );
});

Logo.displayName = 'Logo';
