// Text — typography primitive. Maps the 8 typographic steps to semantic
// elements. Use this instead of raw <h1>/<p> so the scale stays the contract.
//
// Spec: shared/design/DESIGN.md §4.
//
// Branding v2 (2026-06): el sistema de color (tone) y de fuente (family) apunta
// a tokens var(--*). Por defecto: fuente body Hanken + color onyx
// (text-primary). El API agnóstico por variantes se mantiene intacto; las
// pantallas que ya usan <Text tone/family> heredan v2 sin tocarse.
// Mapeos donde v2 no tiene token dedicado:
//   - success → primary (lima como señal de éxito, igual que Pill/Input v2).
//   - warn    → text-secondary (v2 no define color warn; oliva oscuro legible).
//   - faint   → text-caption.  strong/base → text-primary.  muted → text-secondary.
//   - inverse → blanco (no es token; contraste sobre superficies lima/oscuras).
//   - mono    → stack monospace del sistema (v2 no define familia mono).

import { type VariantProps, cva } from 'class-variance-authority';
import * as React from 'react';

import { cn } from '@/shared/utils/cn';

const textStyles = cva('', {
  variants: {
    size: {
      xs: 'text-xs leading-4',
      sm: 'text-sm leading-5',
      base: 'text-base leading-6',
      lg: 'text-lg leading-7',
      xl: 'text-xl leading-7',
      '2xl': 'text-2xl leading-8',
      '3xl': 'text-3xl leading-9',
      '4xl': 'text-4xl leading-10',
    },
    weight: {
      regular: 'font-normal',
      medium: 'font-medium',
      semibold: 'font-semibold',
      bold: 'font-bold',
    },
    tone: {
      strong: 'text-[var(--color-text-strong)]',
      base: 'text-[var(--color-text-strong)]',
      muted: 'text-[var(--color-text-muted)]',
      faint: 'text-[var(--color-text-faint)]',
      primary: 'text-[color:var(--color-text-strong)]',
      danger: 'text-[var(--color-danger)]',
      // v2 no tiene token success → lima (señal de éxito, igual que Pill/Input).
      success: 'text-[color:var(--color-text-strong)]',
      // v2 no tiene token warn → oliva oscuro (text-secondary), legible.
      warn: 'text-[var(--color-text-muted)]',
      inverse: 'text-white',
    },
    family: {
      body: 'font-[family-name:var(--font-body)]',
      display: 'font-[family-name:var(--font-display)]',
      // v2 no define familia mono → stack monospace del sistema.
      mono: 'font-mono',
    },
    align: {
      left: 'text-left',
      center: 'text-center',
      right: 'text-right',
    },
    truncate: { true: 'truncate', false: '' },
  },
  defaultVariants: {
    size: 'base',
    weight: 'regular',
    tone: 'base',
    family: 'body',
    align: 'left',
    truncate: false,
  },
});

type AllowedElement =
  | 'p'
  | 'span'
  | 'div'
  | 'label'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'h4'
  | 'h5'
  | 'h6'
  | 'small'
  | 'strong'
  | 'em';

export interface TextProps
  extends Omit<React.HTMLAttributes<HTMLElement>, 'color'>,
    VariantProps<typeof textStyles> {
  as?: AllowedElement;
}

export const Text = React.forwardRef<HTMLElement, TextProps>(function Text(
  { as = 'p', className, size, weight, tone, family, align, truncate, children, ...rest },
  ref,
) {
  const Comp = as as 'p';
  return (
    <Comp
      ref={ref as React.Ref<HTMLParagraphElement>}
      className={cn(textStyles({ size, weight, tone, family, align, truncate }), className)}
      {...rest}
    >
      {children}
    </Comp>
  );
});

/** Convenience wrappers for the most common heading + body shapes. */
export function Heading({
  level = 1,
  ...rest
}: { level?: 1 | 2 | 3 | 4 | 5 | 6 } & Omit<TextProps, 'as'>) {
  const sizeByLevel = {
    1: '4xl',
    2: '3xl',
    3: '2xl',
    4: 'xl',
    5: 'lg',
    6: 'base',
  } as const;
  return (
    <Text
      as={`h${level}` as AllowedElement}
      family="display"
      weight="bold"
      tone="strong"
      size={rest.size ?? sizeByLevel[level]}
      {...rest}
    />
  );
}
