'use client';

// Input — text-entry primitive.
//
// Spec: shared/design/DESIGN.md §2.2.
// Three sizes, three states, optional icon slots, accessible by default.
// Integrates with FormField (composite) which feeds it the `id` + ARIA wiring.

import { type VariantProps, cva } from 'class-variance-authority';
import * as React from 'react';

import { cn } from '@/shared/utils/cn';

const inputStyles = cva(
  [
    'w-full rounded-md border bg-[var(--color-surface)] text-[var(--color-text)]',
    'placeholder:text-[var(--color-text-faint)]',
    'outline-none transition-[border-color,box-shadow] duration-150',
    'ease-[cubic-bezier(0.22,1,0.36,1)]',
    'focus-visible:border-[var(--color-primary)]',
    'focus-visible:ring-2 focus-visible:ring-[var(--color-primary-soft)]',
    'disabled:cursor-not-allowed disabled:bg-[var(--color-surface-muted)] disabled:opacity-60',
    'read-only:bg-[var(--color-surface-muted)]',
  ],
  {
    variants: {
      size: {
        sm: 'h-8 text-xs',
        md: 'h-10 text-sm',
        lg: 'h-12 text-base',
      },
      state: {
        default: 'border-[var(--color-border)]',
        error: [
          'border-[var(--color-danger)]',
          'focus-visible:border-[var(--color-danger)]',
          'focus-visible:ring-[color-mix(in_oklch,var(--color-danger)_18%,transparent)]',
        ],
        success: [
          'border-[var(--color-success)]',
          'focus-visible:border-[var(--color-success)]',
          'focus-visible:ring-[color-mix(in_oklch,var(--color-success)_18%,transparent)]',
        ],
      },
      hasIconLeft: { true: '', false: '' },
      hasIconRight: { true: '', false: '' },
    },
    compoundVariants: [
      { size: 'sm', hasIconLeft: false, className: 'pl-3' },
      { size: 'md', hasIconLeft: false, className: 'pl-3.5' },
      { size: 'lg', hasIconLeft: false, className: 'pl-4' },
      { size: 'sm', hasIconLeft: true, className: 'pl-9' },
      { size: 'md', hasIconLeft: true, className: 'pl-10' },
      { size: 'lg', hasIconLeft: true, className: 'pl-12' },
      { size: 'sm', hasIconRight: false, className: 'pr-3' },
      { size: 'md', hasIconRight: false, className: 'pr-3.5' },
      { size: 'lg', hasIconRight: false, className: 'pr-4' },
      { size: 'sm', hasIconRight: true, className: 'pr-9' },
      { size: 'md', hasIconRight: true, className: 'pr-10' },
      { size: 'lg', hasIconRight: true, className: 'pr-12' },
    ],
    defaultVariants: {
      size: 'md',
      state: 'default',
      hasIconLeft: false,
      hasIconRight: false,
    },
  },
);

export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'>,
    Pick<VariantProps<typeof inputStyles>, 'size' | 'state'> {
  /** Icon rendered inside the input, left side. */
  iconLeft?: React.ReactNode;
  /** Icon rendered inside the input, right side. */
  iconRight?: React.ReactNode;
  /** Mark as invalid — shorthand for `state="error"`. Wins over `state` when both set. */
  invalid?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, size, state, iconLeft, iconRight, invalid, ...rest },
  ref,
) {
  const resolvedState = invalid ? 'error' : (state ?? 'default');
  const inputEl = (
    <input
      ref={ref}
      className={cn(
        inputStyles({
          size,
          state: resolvedState,
          hasIconLeft: !!iconLeft,
          hasIconRight: !!iconRight,
        }),
        className,
      )}
      aria-invalid={resolvedState === 'error' || undefined}
      data-state={resolvedState}
      {...rest}
    />
  );

  if (!iconLeft && !iconRight) return inputEl;

  return (
    <div className="relative">
      {iconLeft && (
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-y-0 left-0 flex items-center text-[var(--color-text-muted)]',
            size === 'sm' && 'pl-2.5',
            size === 'lg' && 'pl-4',
            (!size || size === 'md') && 'pl-3',
          )}
        >
          {iconLeft}
        </span>
      )}
      {inputEl}
      {iconRight && (
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-y-0 right-0 flex items-center text-[var(--color-text-muted)]',
            size === 'sm' && 'pr-2.5',
            size === 'lg' && 'pr-4',
            (!size || size === 'md') && 'pr-3',
          )}
        >
          {iconRight}
        </span>
      )}
    </div>
  );
});
