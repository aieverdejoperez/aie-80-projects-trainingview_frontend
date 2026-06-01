// Pill v2 — etiqueta pequena pill-shaped (radius 9999px).
//
// Branding v2 (2026-05-31): tipografia caption-tight Montserrat 11 uppercase con
// letter-spacing 1.98, padding 12x4, radius pill (--brand-v2-radius-pill).
// Sistema plano: cero shadow. Solo tokens v2 (var(--brand-v2-*)).
//
// Variants:
//   - variant: solid | outline | ghost
//   - tone:    primary | neutral | success | danger
//
// Server component por defecto (sin state ni eventos DOM). Si se necesita
// onClick, pasarlo via props HTML estandar — sigue siendo server-safe porque
// React serializa el handler en el wrapper que lo use.

import { type VariantProps, cva } from 'class-variance-authority';
import type { HTMLAttributes } from 'react';

import { cn } from '@/shared/utils/cn';

const pillVariants = cva(
  // Base: pill shape + caption-tight typography + flex layout + no shadow.
  [
    'inline-flex items-center justify-center gap-1.5',
    'rounded-[var(--brand-v2-radius-pill)]',
    'px-[var(--brand-v2-space-pill-px)] py-[var(--brand-v2-space-pill-py)]',
    'font-[family-name:var(--brand-v2-text-caption-tight-font)]',
    'text-[length:var(--brand-v2-text-caption-tight-size)]',
    'font-[number:var(--brand-v2-text-caption-tight-weight)]',
    'leading-[var(--brand-v2-text-caption-tight-line-height)]',
    'tracking-[var(--brand-v2-text-caption-tight-letter-spacing)]',
    'uppercase whitespace-nowrap select-none',
  ],
  {
    variants: {
      variant: {
        solid: 'border-0',
        outline: 'border border-solid bg-transparent',
        ghost: 'border-0 bg-transparent',
      },
      tone: {
        primary: '',
        neutral: '',
        success: '',
        danger: '',
      },
    },
    compoundVariants: [
      // SOLID — fondo coloreado, texto contrastado.
      {
        variant: 'solid',
        tone: 'primary',
        class: 'bg-[var(--brand-v2-color-primary)] text-[var(--brand-v2-color-text-primary)]',
      },
      {
        variant: 'solid',
        tone: 'neutral',
        class: 'bg-[var(--brand-v2-color-surface-muted)] text-[var(--brand-v2-color-text-primary)]',
      },
      {
        variant: 'solid',
        tone: 'success',
        // No hay token v2 dedicado a success aun; se usa primary lime como signal
        // de exito (alineado con AccentLine y BrandBadge en flujos OAuth OK).
        class: 'bg-[var(--brand-v2-color-primary)] text-[var(--brand-v2-color-text-primary)]',
      },
      {
        variant: 'solid',
        tone: 'danger',
        class: 'bg-[var(--brand-v2-color-danger-bg)] text-[var(--brand-v2-color-danger-text)]',
      },
      // OUTLINE — borde coloreado, fondo transparente.
      {
        variant: 'outline',
        tone: 'primary',
        class: 'border-[var(--brand-v2-color-primary)] text-[var(--brand-v2-color-text-primary)]',
      },
      {
        variant: 'outline',
        tone: 'neutral',
        class:
          'border-[var(--brand-v2-color-border-divider)] text-[var(--brand-v2-color-text-primary)]',
      },
      {
        variant: 'outline',
        tone: 'success',
        class: 'border-[var(--brand-v2-color-primary)] text-[var(--brand-v2-color-text-primary)]',
      },
      {
        variant: 'outline',
        tone: 'danger',
        class: 'border-[var(--brand-v2-color-danger)] text-[var(--brand-v2-color-danger-text)]',
      },
      // GHOST — sin borde, sin fondo, solo texto coloreado.
      {
        variant: 'ghost',
        tone: 'primary',
        class: 'text-[var(--brand-v2-color-text-primary)]',
      },
      {
        variant: 'ghost',
        tone: 'neutral',
        class: 'text-[var(--brand-v2-color-text-secondary)]',
      },
      {
        variant: 'ghost',
        tone: 'success',
        class: 'text-[var(--brand-v2-color-text-primary)]',
      },
      {
        variant: 'ghost',
        tone: 'danger',
        class: 'text-[var(--brand-v2-color-danger-text)]',
      },
    ],
    defaultVariants: {
      variant: 'solid',
      tone: 'primary',
    },
  },
);

export interface PillProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof pillVariants> {
  /**
   * Etiqueta semantica accesible. Si se omite, el contenido textual del pill
   * actua como label. Util cuando el pill solo contiene un icono.
   */
  'aria-label'?: string;
}

export function Pill({
  variant = 'solid',
  tone = 'primary',
  className,
  children,
  role = 'status',
  ...rest
}: PillProps) {
  return (
    <span
      role={role}
      data-variant={variant ?? 'solid'}
      data-tone={tone ?? 'primary'}
      className={cn(pillVariants({ variant, tone }), className)}
      {...rest}
    >
      {children}
    </span>
  );
}
