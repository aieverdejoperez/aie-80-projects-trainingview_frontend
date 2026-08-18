'use client';

import { SportIcon } from '@/components/ui/sport-icon';
import { Crown } from 'lucide-react';

import type { OnboardingSportOption } from '../lib/sport-options';
import { SelectionCard } from './selection-card';

// CMP-R004.C020-OBR-SportChip — tarjeta de deporte (rediseño Figma R004.C020). Variante
// específica de SelectionCard: icono = SportIcon, footer = "hacer principal" / badge corona.
// Estados: default, selected, primary. Presentacional puro.
//
// El deporte llega YA resuelto desde el catálogo (`code`, `name`, `color`): esta tarjeta
// no busca nada en ninguna lista. El pictograma sale del `code` y el color del `colorHex`
// del catálogo; sin color, `sportColor()` ya ha devuelto el neutro. Ninguno de los dos cae
// nunca al de otro deporte.

interface SportChipProps {
  sport: OnboardingSportOption;
  primaryLabel: string;
  makePrimaryLabel: string;
  makePrimaryAriaLabel: string;
  selected: boolean;
  isPrimary: boolean;
  onToggle: () => void;
  onMakePrimary?: () => void;
}

export function SportChip({
  sport,
  primaryLabel,
  makePrimaryLabel,
  makePrimaryAriaLabel,
  selected,
  isPrimary,
  onToggle,
  onMakePrimary,
}: SportChipProps) {
  return (
    <SelectionCard
      dataComponentId={`CMP-R004.C020-OBR-SportChip-${sport.code}`}
      icon={
        <SportIcon
          sport={sport.code}
          size={30}
          // Seleccionada, el círculo se rellena de primary y el pictograma tiene que ir
          // en on-primary para contrastar (lo hereda de SelectionCard). Sin seleccionar,
          // el color es el del catálogo.
          style={selected ? undefined : { color: sport.color }}
        />
      }
      label={sport.name}
      selected={selected}
      onToggle={onToggle}
      footer={
        isPrimary ? (
          <span
            className="inline-flex items-center gap-1 rounded-[var(--radius-pill)] bg-[color:var(--color-primary)] px-2.5 py-0.5 text-2xs font-bold uppercase tracking-widest text-[var(--color-on-primary)]"
            aria-hidden="true"
          >
            <Crown size={11} />
            {primaryLabel}
          </span>
        ) : onMakePrimary ? (
          <button
            type="button"
            onClick={onMakePrimary}
            className="rounded-[var(--radius-sm)] px-2 py-1 text-2xs font-medium text-[color:var(--color-text-muted)] underline-offset-4 transition hover:text-[color:var(--color-text-strong)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
            aria-label={makePrimaryAriaLabel}
          >
            {makePrimaryLabel}
          </button>
        ) : undefined
      }
    />
  );
}
