'use client';

import { cn } from '@/lib/utils/cn';
import { type VariantProps, cva } from 'class-variance-authority';
import { type HTMLAttributes, forwardRef } from 'react';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-2xs font-medium transition',
  {
    variants: {
      variant: {
        default: 'bg-[color:var(--color-primary)] text-[var(--color-on-primary)]',
        secondary:
          'bg-[color:var(--color-surface-muted)] text-[color:var(--color-text)] border border-[color:var(--color-border)]',
        outline:
          'bg-transparent text-[color:var(--color-text)] border border-[color:var(--color-border)]',
        success:
          'bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)] border border-[color:var(--color-accent-soft)]',
        warning:
          'bg-[color-mix(in_oklch,var(--color-warn)_14%,transparent)] text-[color:var(--color-warn)] border border-[color-mix(in_oklch,var(--color-warn)_30%,transparent)]',
        danger:
          'bg-[color-mix(in_oklch,var(--color-danger)_12%,transparent)] text-[color:var(--color-danger)] border border-[color-mix(in_oklch,var(--color-danger)_28%,transparent)]',
      },
    },
    defaultVariants: { variant: 'default' },
  },
);

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(function Badge(
  { className, variant, ...props },
  ref,
) {
  return <span ref={ref} className={cn(badgeVariants({ variant }), className)} {...props} />;
});

export { badgeVariants };
