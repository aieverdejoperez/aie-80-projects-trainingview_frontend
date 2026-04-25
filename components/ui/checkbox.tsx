'use client';

import { Check } from 'lucide-react';
import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

interface CheckboxProps extends InputHTMLAttributes<HTMLInputElement> {
  label: ReactNode;
  hint?: string;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { className, label, hint, id, ...props },
  ref,
) {
  return (
    <label className={cn('flex items-start gap-2.5 cursor-pointer', className)}>
      <span className="relative mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border border-[color:var(--color-border)] bg-[color:var(--color-surface)] transition has-[:checked]:border-[color:var(--color-primary)] has-[:checked]:bg-[color:var(--color-primary)]">
        <input
          ref={ref}
          type="checkbox"
          id={id}
          className="peer absolute inset-0 cursor-pointer opacity-0"
          {...props}
        />
        <Check
          size={12}
          className="pointer-events-none text-white opacity-0 peer-checked:opacity-100"
          strokeWidth={3}
        />
      </span>
      <span className="flex flex-col gap-0.5">
        <span className="text-[13px] text-[color:var(--color-text)]">{label}</span>
        {hint && <span className="text-[11px] text-[color:var(--color-text-muted)]">{hint}</span>}
      </span>
    </label>
  );
});
