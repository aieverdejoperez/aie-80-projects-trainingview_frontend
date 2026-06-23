'use client';

import { SportIcon } from '@/components/ui/sport-icon';
import type { SportEntry } from '@/lib/onboarding/sports-catalog';
import { Crown } from 'lucide-react';

import { SelectionCard } from './selection-card';

// CMP-R004.C020-OBR-SportChip — tarjeta de deporte (rediseño Figma R004.C020). Variante
// específica de SelectionCard: icono = SportIcon, footer = "hacer principal" / badge corona.
// Estados: default, selected, primary. Presentacional puro.

interface SportChipProps {
  sport: SportEntry;
  label: string;
  selected: boolean;
  isPrimary: boolean;
  onToggle: () => void;
  onMakePrimary?: () => void;
}

export function SportChip({
  sport,
  label,
  selected,
  isPrimary,
  onToggle,
  onMakePrimary,
}: SportChipProps) {
  return (
    <SelectionCard
      dataComponentId={`CMP-R004.C020-OBR-SportChip-${sport.slug}`}
      icon={<SportIcon sport={sport.slug} size={30} fill />}
      label={label}
      selected={selected}
      onToggle={onToggle}
      footer={
        isPrimary ? (
          <span
            className="inline-flex items-center gap-1 rounded-[var(--radius-pill)] bg-[color:var(--color-primary)] px-2.5 py-0.5 text-2xs font-bold uppercase tracking-widest text-[var(--color-on-primary)]"
            aria-hidden="true"
          >
            <Crown size={11} />
            Principal
          </span>
        ) : onMakePrimary ? (
          <button
            type="button"
            onClick={onMakePrimary}
            className="rounded-[var(--radius-sm)] px-2 py-1 text-2xs font-medium text-[color:var(--color-text-muted)] underline-offset-4 transition hover:text-[color:var(--color-text-strong)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
            aria-label={`Marcar ${label} como principal`}
          >
            Hacer principal
          </button>
        ) : undefined
      }
    />
  );
}
