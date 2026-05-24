// Checkbox — boolean input primitive.
//
// Spec: shared/design/DESIGN.md §2.2 (input family, tokens only).
// Three sizes, three states, accessible by default. Renders a real
// <input type="checkbox"> so it inherits keyboard + screen-reader behaviour.
// Visual fill uses the CSS `accent-color` so the native check mark adopts the
// brand colour without bespoke SVGs.

'use client';

import { type VariantProps, cva } from 'class-variance-authority';
import * as React from 'react';

import { cn } from '@/shared/utils/cn';

const checkboxStyles = cva(
  [
    'shrink-0 cursor-pointer appearance-auto rounded-sm border',
    'bg-[var(--color-surface)] accent-[var(--color-primary)]',
    'outline-none transition-[border-color,box-shadow] duration-150',
    'ease-[cubic-bezier(0.22,1,0.36,1)]',
    'focus-visible:ring-2 focus-visible:ring-[var(--color-primary-soft)]',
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
        default: 'border-[var(--color-border)]',
        error: [
          'border-[var(--color-danger)]',
          'focus-visible:ring-[color-mix(in_oklch,var(--color-danger)_18%,transparent)]',
        ],
        success: [
          'border-[var(--color-success)]',
          'focus-visible:ring-[color-mix(in_oklch,var(--color-success)_18%,transparent)]',
        ],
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
