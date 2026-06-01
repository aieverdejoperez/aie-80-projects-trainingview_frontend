// ProgressHint — indicador step-by-step (p.ej. "Paso 2 de 4" en onboarding).
//
// Branding v2 (plano, sin sombras). Pinta una linea de texto-hint + una barra
// fina de progreso con track muted y fill primario.
//
// Tokens exclusivamente v2 (var(--brand-v2-*)). Tipografia body via la clase
// `font-body-v2` declarada en la guia v2.

import { cn } from '@/shared/utils/cn';

export interface ProgressHintProps {
  /** Paso actual (1-indexed). Se clamps al rango [0, total]. */
  current: number;
  /** Numero total de pasos. Debe ser >= 1. */
  total: number;
  /**
   * Texto descriptivo opcional a la izquierda. Si se omite, se renderiza el
   * texto canonico "Paso {current} de {total}".
   */
  label?: string;
  /**
   * Variante visual. `default` muestra label + contador + barra. `compact` solo
   * muestra la barra (con aria-label para accesibilidad).
   */
  variant?: 'default' | 'compact';
  className?: string;
  'aria-label'?: string;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function ProgressHint({
  current,
  total,
  label,
  variant = 'default',
  className,
  'aria-label': ariaLabel,
}: ProgressHintProps) {
  const safeTotal = Math.max(1, Math.floor(total));
  const safeCurrent = clamp(Math.floor(current), 0, safeTotal);
  const percent = (safeCurrent / safeTotal) * 100;

  const resolvedLabel = label ?? `Paso ${safeCurrent} de ${safeTotal}`;
  const accessibleLabel = ariaLabel ?? resolvedLabel;

  const isCompact = variant === 'compact';

  return (
    <div
      className={cn('flex w-full flex-col gap-[var(--brand-v2-space-progress-hint)]', className)}
      aria-label={accessibleLabel}
      data-variant={variant}
    >
      {!isCompact && (
        <div
          className={cn(
            'font-body-v2 flex items-center justify-between',
            'text-[length:var(--brand-v2-text-body-hint-size)]',
            'font-[number:var(--brand-v2-text-body-hint-weight)]',
            'text-[color:var(--brand-v2-color-text-secondary)]',
          )}
        >
          <span>{resolvedLabel}</span>
          <span aria-hidden="true" className="text-[color:var(--brand-v2-color-text-caption)]">
            {safeCurrent}/{safeTotal}
          </span>
        </div>
      )}
      <div
        role="progressbar"
        tabIndex={-1}
        aria-valuemin={0}
        aria-valuemax={safeTotal}
        aria-valuenow={safeCurrent}
        aria-label={accessibleLabel}
        className={cn(
          'relative h-[var(--brand-v2-size-meter-bar-h)] w-full overflow-hidden',
          'rounded-[var(--brand-v2-radius-pill)]',
          'bg-[color:var(--brand-v2-color-surface-muted)]',
        )}
      >
        <div
          className={cn(
            'h-full rounded-[var(--brand-v2-radius-pill)]',
            'bg-[color:var(--brand-v2-color-primary)]',
            'transition-[width] duration-200 ease-out',
          )}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
