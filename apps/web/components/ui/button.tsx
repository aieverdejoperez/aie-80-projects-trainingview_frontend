'use client';

import { cn } from '@/lib/utils/cn';
import { Slot } from '@radix-ui/react-slot';
import { type VariantProps, cva } from 'class-variance-authority';
import { type ButtonHTMLAttributes, forwardRef } from 'react';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-lg text-base font-semibold transition disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]',
  {
    variants: {
      variant: {
        primary:
          'bg-[color:var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[color:var(--color-primary-deep)]',
        secondary:
          'bg-[color:var(--color-surface)] border border-[color:var(--color-border)] text-[color:var(--color-text)] hover:bg-[color:var(--color-surface-muted)]',
        ghost:
          'bg-transparent text-[color:var(--color-text)] hover:bg-[color:var(--color-surface-muted)]',
        danger: 'bg-[color:var(--color-danger)] text-white hover:brightness-95',
        link: 'bg-transparent text-[color:var(--color-text-strong)] hover:underline p-0 h-auto',
        outline:
          'border border-[color:var(--color-border)] bg-transparent hover:bg-[color:var(--color-surface-muted)] text-[color:var(--color-text)]',
      },
      size: {
        sm: 'h-9 px-3 text-sm',
        md: 'h-11 px-4',
        lg: 'h-12 px-5 text-md',
        icon: 'h-10 w-10 p-0',
      },
      full: {
        true: 'w-full',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant, size, full, asChild = false, ...props },
  ref,
) {
  const Component = asChild ? Slot : 'button';
  return (
    <Component
      ref={ref}
      className={cn(buttonVariants({ variant, size, full }), className)}
      {...props}
    />
  );
});

export { buttonVariants };
