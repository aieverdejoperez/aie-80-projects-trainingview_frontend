'use client';

import { cva, type VariantProps } from 'class-variance-authority';
import { forwardRef, type HTMLAttributes } from 'react';
import { cn } from '@/lib/utils/cn';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium transition',
  {
    variants: {
      variant: {
        default:
          'bg-[color:var(--color-primary)] text-white',
        secondary:
          'bg-[color:var(--color-surface-muted)] text-[color:var(--color-text)] border border-[color:var(--color-border)]',
        outline:
          'bg-transparent text-[color:var(--color-text)] border border-[color:var(--color-border)]',
        success:
          'bg-[color:var(--color-accent-soft)] text-[color:var(--color-accent)] border border-[color:var(--color-accent-soft)]',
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
  return (
    <span ref={ref} className={cn(badgeVariants({ variant }), className)} {...props} />
  );
});

export { badgeVariants };
