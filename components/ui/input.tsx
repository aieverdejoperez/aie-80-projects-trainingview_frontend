'use client';

import { forwardRef, type InputHTMLAttributes } from 'react';
import { cn } from '@/lib/utils/cn';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, invalid, ...props },
  ref,
) {
  return (
    <input
      ref={ref}
      className={cn(
        'h-11 w-full rounded-lg border bg-[color:var(--color-surface)] px-3.5 text-[14px] outline-none transition',
        'border-[color:var(--color-border)] focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]',
        'disabled:cursor-not-allowed disabled:bg-[color:var(--color-surface-muted)]',
        invalid &&
          'border-[color:var(--color-danger)] focus:border-[color:var(--color-danger)] focus:ring-[rgb(255,220,220)]',
        className,
      )}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
});
