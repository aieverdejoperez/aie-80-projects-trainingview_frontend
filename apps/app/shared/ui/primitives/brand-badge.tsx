// BrandBadge v2 — insignia 96x96 con wordmark TrainingView.
// Usado en hero sections + brand moments (ej. cabecera de login, OAuth conflict, splash).
//
// Spec branding v2:
//  - 96x96 cuadrado, radius var(--brand-v2-radius-badge) = 48px (medio lado → píldora completa).
//  - Wordmark "TrainingView" en Montserrat ExtraBold 16, letter-spacing -0.8 (token --brand-v2-text-wordmark).
//  - Sistema plano: cero box-shadow.
//  - Tone configurable: neutral (hero-bg), surface (page), warning (OAuth conflict).
//  - Server component: no requiere estado ni eventos DOM.

import { type VariantProps, cva } from 'class-variance-authority';

import { cn } from '@/shared/utils/cn';

const brandBadgeVariants = cva(
  // Caja base: 96x96, centrado, radius badge (48px = píldora completa para un cuadrado 96).
  // Tipografía display v2 (Montserrat) con letter-spacing tight definido en el token wordmark.
  'inline-flex h-24 w-24 items-center justify-center font-display-v2 text-[16px] font-extrabold leading-none tracking-[-0.05em] text-[var(--brand-v2-color-text-primary)]',
  {
    variants: {
      tone: {
        neutral: 'bg-[var(--brand-v2-color-surface-hero-bg)]',
        surface: 'bg-[var(--brand-v2-color-surface-page)]',
        warning: 'bg-[var(--brand-v2-color-warning-bg)]',
      },
    },
    defaultVariants: {
      tone: 'neutral',
    },
  },
);

export interface BrandBadgeProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'role' | 'aria-label'>,
    VariantProps<typeof brandBadgeVariants> {
  /** Texto del wordmark. Default: "TrainingView" (la marca). */
  wordmark?: string;
  /** Etiqueta accesible para lectores de pantalla. Default: "TrainingView". */
  'aria-label'?: string;
}

export function BrandBadge({
  tone = 'neutral',
  wordmark = 'TrainingView',
  className,
  'aria-label': ariaLabel,
  ...rest
}: BrandBadgeProps) {
  return (
    <div
      role="img"
      aria-label={ariaLabel ?? wordmark}
      data-tone={tone}
      className={cn(
        brandBadgeVariants({ tone }),
        // Radius badge v2 (48px). Lo aplicamos via rounded-full porque 96/2 = 48 → círculo completo.
        'rounded-full',
        className,
      )}
      {...rest}
    >
      <span aria-hidden="true" className="select-none whitespace-nowrap text-center">
        {wordmark}
      </span>
    </div>
  );
}
