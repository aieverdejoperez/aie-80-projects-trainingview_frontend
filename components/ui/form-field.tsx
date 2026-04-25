import type { ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

interface FormFieldProps {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}

export function FormField({ label, htmlFor, error, hint, required, children, className }: FormFieldProps) {
  const hintId = htmlFor ? `${htmlFor}-hint` : undefined;
  const errorId = htmlFor ? `${htmlFor}-error` : undefined;
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label
        htmlFor={htmlFor}
        className="text-[12px] font-semibold text-[color:var(--color-text)]"
      >
        {label}
        {required && <span className="ml-0.5 text-[color:var(--color-danger)]">*</span>}
      </label>
      {children}
      {hint && !error && (
        <span id={hintId} className="text-[11px] text-[color:var(--color-text-muted)]">
          {hint}
        </span>
      )}
      {error && (
        <span
          id={errorId}
          role="alert"
          className="text-[11px] font-medium text-[color:var(--color-danger)]"
        >
          {error}
        </span>
      )}
    </div>
  );
}

interface AuthCardProps {
  eyebrow?: string;
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  frameId: string;
}

export function AuthCard({ eyebrow, title, subtitle, children, footer, frameId }: AuthCardProps) {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-[480px]">
        <section data-figma-frame={frameId}>
          <div className="mb-8 text-center">
            <div
              className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-[var(--radius-lg)] text-lg font-bold text-white"
              style={{
                background:
                  'linear-gradient(135deg, var(--color-primary), var(--color-primary-deep))',
              }}
            >
              TV
            </div>
            {eyebrow && (
              <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[color:var(--color-text-faint)]">
                {eyebrow}
              </div>
            )}
            <h1 className="mb-2 font-[family-name:var(--font-display)] text-4xl font-normal tracking-[-0.025em] text-[color:var(--color-text-strong)]">
              {title}
            </h1>
            {subtitle && (
              <p className="text-[14px] text-[color:var(--color-text-muted)]">{subtitle}</p>
            )}
          </div>
          <div className="flex flex-col gap-4 rounded-[var(--radius-xl)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 shadow-[var(--shadow-md)]">
            {children}
          </div>
          {footer && (
            <p className="mt-6 text-center text-[13px] text-[color:var(--color-text-muted)]">
              {footer}
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
