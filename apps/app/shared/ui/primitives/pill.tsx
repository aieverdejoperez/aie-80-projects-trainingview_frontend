// Pill v2 — etiqueta pequena pill-shaped (radius 9999px).
//
// Branding v2 (2026-05-31): tipografia caption-tight Montserrat 11 uppercase con
// letter-spacing 1.98, padding 12x4, radius pill (--radius-pill).
// Sistema plano: cero shadow. Solo tokens v2 (var(--*)).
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
    'rounded-[var(--radius-pill)]',
    'px-[var(--space-pill-px)] py-[var(--space-pill-py)]',
    'font-[family-name:var(--text-caption-tight-font)]',
    'text-[length:var(--text-caption-tight-size)]',
    'font-[number:var(--text-caption-tight-weight)]',
    'leading-[var(--text-caption-tight-line-height)]',
    'tracking-[var(--text-caption-tight-letter-spacing)]',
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
        class: 'bg-[var(--color-primary)] text-[var(--color-text-strong)]',
      },
      {
        variant: 'solid',
        tone: 'neutral',
        class: 'bg-[var(--color-surface-muted)] text-[var(--color-text-strong)]',
      },
      {
        variant: 'solid',
        tone: 'success',
        // No hay token v2 dedicado a success aun; se usa primary lime como signal
        // de exito (alineado con AccentLine y BrandBadge en flujos OAuth OK).
        class: 'bg-[var(--color-primary)] text-[var(--color-text-strong)]',
      },
      {
        variant: 'solid',
        tone: 'danger',
        class: 'bg-[var(--color-danger-soft)] text-[var(--color-danger-strong)]',
      },
      // OUTLINE — borde coloreado, fondo transparente.
      {
        variant: 'outline',
        tone: 'primary',
        class: 'border-[var(--color-primary)] text-[var(--color-text-strong)]',
      },
      {
        variant: 'outline',
        tone: 'neutral',
        class: 'border-[var(--color-border-soft)] text-[var(--color-text-strong)]',
      },
      {
        variant: 'outline',
        tone: 'success',
        class: 'border-[var(--color-primary)] text-[var(--color-text-strong)]',
      },
      {
        variant: 'outline',
        tone: 'danger',
        class: 'border-[var(--color-danger)] text-[var(--color-danger-strong)]',
      },
      // GHOST — sin borde, sin fondo, solo texto coloreado.
      {
        variant: 'ghost',
        tone: 'primary',
        class: 'text-[var(--color-text-strong)]',
      },
      {
        variant: 'ghost',
        tone: 'neutral',
        class: 'text-[var(--color-text-muted)]',
      },
      {
        variant: 'ghost',
        tone: 'success',
        class: 'text-[var(--color-text-strong)]',
      },
      {
        variant: 'ghost',
        tone: 'danger',
        class: 'text-[var(--color-danger-strong)]',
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
