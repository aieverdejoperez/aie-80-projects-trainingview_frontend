// PasswordField — composite con toggle eye/eye-off para mostrar/ocultar contraseña.
// Encapsula <input type="password|text"> + botón visibility en un mismo wrapper.

'use client';

import { Eye, EyeOff } from 'lucide-react';
import { type InputHTMLAttributes, type ReactNode, forwardRef, useState } from 'react';

import { cn } from '@/shared/utils/cn';

export interface PasswordFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
  showLabel?: string;
  hideLabel?: string;
  leadingIcon?: ReactNode;
}

export const PasswordField = forwardRef<HTMLInputElement, PasswordFieldProps>(
  function PasswordField(
    {
      className,
      invalid,
      showLabel = 'Mostrar contraseña',
      hideLabel = 'Ocultar contraseña',
      leadingIcon,
      ...props
    },
    ref,
  ) {
    const [visible, setVisible] = useState(false);
    const hasLeading = Boolean(leadingIcon);
    return (
      <div className="relative">
        {hasLeading && (
          <span
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]"
            aria-hidden="true"
          >
            {leadingIcon}
          </span>
        )}
        <input
          ref={ref}
          type={visible ? 'text' : 'password'}
          className={cn(
            'h-12 w-full rounded-[var(--radius-md)] border bg-[var(--color-surface)] pr-12 text-[15px] outline-none transition',
            hasLeading ? 'pl-10' : 'pl-3.5',
            'border-[var(--color-border)] focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary-soft)]',
            'disabled:cursor-not-allowed disabled:bg-[var(--color-surface-muted)]',
            invalid &&
              'border-[var(--color-danger)] focus:border-[var(--color-danger)] focus:ring-[color-mix(in_oklch,var(--color-danger)_20%,transparent)]',
            className,
          )}
          aria-invalid={invalid || undefined}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-text-muted)] transition hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-text-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
          aria-label={visible ? hideLabel : showLabel}
          tabIndex={-1}
        >
          {visible ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
    );
  },
);
