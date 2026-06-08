// Alert — feedback de tono (danger / warn / success / info).
//
// Spec: shared/design/DESIGN.md §2. Token-clean (zero hex literales).
// `role="alert"` por defecto para que SR anuncie cambios urgentes.
//
// Branding v2 (2026-06): fondos tintados suaves + texto/borde legibles, sistema
// PLANO (sin sombras). Solo tokens var(--*). La API (tone/title/
// children/className) se mantiene; las pantallas NO se tocan.
// NOTA sobre tokens disponibles en v2:
//   - danger → tokens dedicados danger-bg + danger-text.
//   - warn   → warning-bg (no hay token de texto warn) → texto onyx (text-primary),
//              legible sobre el amarillo pálido.
//   - success/info → v2 no tiene tokens dedicados; se usa surface-muted como
//              fondo neutro + texto onyx (legible sobre fondo claro), con el
//              borde como acento (lima para success/info — coherente con
//              Pill/AccentLine; danger para danger).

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

// Clases por tono: fondo + texto + borde, todo con tokens v2 (cero hex/inline).
const TONE_CLASS: Record<AlertTone, string> = {
  danger:
    'bg-[var(--color-danger-soft)] text-[var(--color-danger-strong)] border-[var(--color-danger)]',
  warn: 'bg-[var(--color-warning-soft)] text-[var(--color-text-strong)] border-[var(--color-border-checkbox)]',
  success:
    'bg-[var(--color-surface-muted)] text-[var(--color-text-strong)] border-[var(--color-primary)]',
  info: 'bg-[var(--color-surface-muted)] text-[var(--color-text-strong)] border-[var(--color-border-soft)]',
};

const TONE_ICON: Record<AlertTone, LucideIcon> = {
  danger: XCircle,
  warn: AlertTriangle,
  success: CheckCircle2,
  info: Info,
};

export function Alert({ tone = 'info', title, children, className }: AlertProps) {
  const Icon = TONE_ICON[tone];
  return (
    <div
      role="alert"
      className={cn(
        'flex items-start gap-3 rounded-md border px-3.5 py-3 text-sm leading-snug',
        'font-[family-name:var(--font-body)]',
        TONE_CLASS[tone],
        className,
      )}
    >
      <Icon size={18} className="mt-0.5 shrink-0" />
      <div className="flex flex-col gap-0.5">
        {title && <span className="font-semibold">{title}</span>}
        <span>{children}</span>
      </div>
    </div>
  );
}
