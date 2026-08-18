'use client';

// Checkbox — boolean input primitive.
//
// Spec: shared/design/DESIGN.md §2.2 (input family, tokens only).
// Three sizes, three states, accessible by default. Renders a real
// <input type="checkbox"> so it inherits keyboard + screen-reader behaviour.
// Visual fill uses the CSS `accent-color` so the native check mark adopts the
// brand colour without bespoke SVGs.
//
// Branding v2 (2026-06): radio checkbox (--radius-checkbox), borde
// checkbox (--color-border-checkbox) y relleno lima vía accent-color
// (el tick nativo queda oscuro sobre lima por contraste del navegador). Foco
// neón lima coherente con el resto de inputs v2. La API (size/state/invalid) se
// mantiene; las pantallas NO se tocan. Solo tokens var(--*).
// NOTA: v2 no tiene token `success` dedicado → el estado success reusa el lima.

import { type VariantProps, cva } from 'class-variance-authority';
import * as React from 'react';

import { cn } from '@/shared/utils/cn';

const checkboxStyles = cva(
  [
    'shrink-0 cursor-pointer appearance-auto border',
    'rounded-[var(--radius-checkbox)]',
    'bg-[var(--color-surface)] accent-[var(--color-primary)]',
    'outline-none transition-[border-color,box-shadow] duration-150',
    'ease-[cubic-bezier(0.22,1,0.36,1)]',
    'focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]',
    'disabled:cursor-not-allowed disabled:opacity-60',
  ],
  {
    variants: {
      size: {
        sm: 'h-3.5 w-3.5',
        md: 'h-4 w-4',
        lg: 'h-5 w-5',
      },
      state: {
        default: 'border-[var(--color-border-checkbox)]',
        error: ['border-[var(--color-danger)]', 'focus-visible:ring-[var(--color-danger)]'],
        success: ['border-[var(--color-primary)]', 'focus-visible:ring-[var(--color-primary)]'],
      },
    },
    defaultVariants: {
      size: 'md',
      state: 'default',
    },
  },
);

export interface CheckboxProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size' | 'type'>,
    Pick<VariantProps<typeof checkboxStyles>, 'size' | 'state'> {
  /** Mark as invalid — shorthand for `state="error"`. Wins over `state` when both set. */
  invalid?: boolean;
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { className, size, state, invalid, ...rest },
  ref,
) {
  const resolvedState = invalid ? 'error' : state;
  return (
    <input
      ref={ref}
      type="checkbox"
      className={cn(checkboxStyles({ size, state: resolvedState }), className)}
      aria-invalid={resolvedState === 'error' || undefined}
      data-state={resolvedState ?? 'default'}
      {...rest}
    />
  );
});
