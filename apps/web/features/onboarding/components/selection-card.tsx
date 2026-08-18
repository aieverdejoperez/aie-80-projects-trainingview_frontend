'use client';

import { cn } from '@/shared/utils/cn';
import { Check } from 'lucide-react';
import type { ReactNode } from 'react';

// CMP-R004-OBR-SelectionCard — tarjeta vertical de selección (rediseño Figma R004.C020/C040):
// icono en círculo + label (+ sublabel/footer opcionales). Seleccionada = fondo lima suave +
// borde lima + check arriba-derecha. Genérica: la usan Deportes (SportChip) y Objetivos.
// El color del icono lo hereda del círculo (currentColor): los iconos lucide se tiñen,
// los assets custom de deporte conservan su paleta fija.

interface SelectionCardProps {
  /** Icono ya construido (lucide o SportIcon). Hereda el color del círculo. */
  icon: ReactNode;
  label: string;
  sublabel?: string;
  selected: boolean;
  onToggle: () => void;
  ariaLabel?: string;
  /** Contenido bajo el label cuando está seleccionada (ej. "hacer principal"). */
  footer?: ReactNode;
  dataComponentId?: string;
}

export function SelectionCard({
  icon,
  label,
  sublabel,
  selected,
  onToggle,
  ariaLabel,
  footer,
  dataComponentId,
}: SelectionCardProps) {
  return (
    <div
      className={cn(
        'group relative flex flex-col rounded-[var(--radius-xl)] border p-5 text-center transition',
        'focus-within:ring-2 focus-within:ring-[color:var(--color-primary)] focus-within:ring-offset-1',
        selected
          ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)]'
          : 'border-[color:var(--color-border)] bg-[color:var(--color-surface)] hover:border-[color:var(--color-primary)]/55 hover:bg-[color:var(--color-primary-soft)]/40',
      )}
      data-component-id={dataComponentId}
    >
      {selected && (
        <span
          className="absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-[var(--radius-md)] bg-[color:var(--color-primary)] text-[var(--color-on-primary)]"
          aria-hidden="true"
        >
          <Check size={13} strokeWidth={3} />
        </span>
      )}

      <button
        type="button"
        onClick={onToggle}
        aria-pressed={selected}
        aria-label={ariaLabel}
        className="flex flex-col items-center gap-3 focus:outline-none"
      >
        <span
          className={cn(
            'flex h-14 w-14 items-center justify-center rounded-full transition',
            selected
              ? 'bg-[color:var(--color-primary)] text-[var(--color-on-primary)]'
              : 'bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)]',
          )}
        >
          {icon}
        </span>
        <span className="flex flex-col gap-0.5">
          <span className="text-base font-bold text-[color:var(--color-text-strong)]">{label}</span>
          {sublabel && (
            <span className="text-xs text-[color:var(--color-text-muted)]">{sublabel}</span>
          )}
        </span>
      </button>

      {selected && footer && <div className="mt-3 flex items-center justify-center">{footer}</div>}
    </div>
  );
}
