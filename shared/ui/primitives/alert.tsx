// Alert — feedback de tono (danger / warn / success / info).
//
// Spec: shared/design/DESIGN.md §2. Token-clean (zero hex literales).
// `role="alert"` por defecto para que SR anuncie cambios urgentes.

import { AlertTriangle, CheckCircle2, Info, type LucideIcon, XCircle } from 'lucide-react';
import type { ReactNode } from 'react';

import { cn } from '@/shared/utils/cn';

export type AlertTone = 'danger' | 'warn' | 'success' | 'info';

export interface AlertProps {
  tone?: AlertTone;
  title?: string;
  children: ReactNode;
  className?: string;
}

const TONE_TOKEN: Record<AlertTone, string> = {
  danger: '--color-danger',
  warn: '--color-warn',
  success: '--color-success',
  info: '--color-primary',
};

const TONE_ICON: Record<AlertTone, LucideIcon> = {
  danger: XCircle,
  warn: AlertTriangle,
  success: CheckCircle2,
  info: Info,
};

export function Alert({ tone = 'info', title, children, className }: AlertProps) {
  const token = TONE_TOKEN[tone];
  const Icon = TONE_ICON[tone];
  return (
    <div
      role="alert"
      className={cn(
        'flex items-start gap-3 rounded-[var(--radius-md)] border px-3.5 py-3 text-[13px] leading-[1.4]',
        className,
      )}
      style={{
        background: `color-mix(in oklch, var(${token}) 12%, transparent)`,
        borderColor: `var(${token})`,
        color: `var(${token})`,
      }}
    >
      <Icon size={18} className="mt-0.5 shrink-0" />
      <div className="flex flex-col gap-0.5">
        {title && <span className="font-semibold">{title}</span>}
        <span>{children}</span>
      </div>
    </div>
  );
}
