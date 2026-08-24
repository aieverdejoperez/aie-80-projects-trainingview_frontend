'use client';

import type { PricingSegment } from '@/lib/data/pricing';

// CMP-R001.C002-PricingSegmented — control segmentado del Hero, fiel a Figma 13409:7088.
// Contenedor blanco rounded-full compacto · segmento ACTIVO = onyx (#1a1c1d) texto blanco ·
// inactivos = texto gris. NO es una barra ancha ni lleva el color lima.
// 3 segmentos (Deportistas/Entrenadores/Clubes) como en el rediseño.

interface PricingTabsBarProps {
  active: PricingSegment;
  onChange: (s: PricingSegment) => void;
}

const HERO_SEGMENTS: { seg: PricingSegment; label: string }[] = [
  { seg: 'athlete', label: 'Deportistas' },
  { seg: 'coach', label: 'Entrenadores' },
  { seg: 'org', label: 'Clubes' },
];

export function PricingTabsBar({ active, onChange }: PricingTabsBarProps) {
  return (
    <div
      role="tablist"
      aria-label="Segmento de plan"
      className="inline-flex items-center gap-1 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] p-1"
      data-component-id="CMP-R001.C002-PricingSegmented"
    >
      {HERO_SEGMENTS.map(({ seg, label }) => {
        const isActive = seg === active;
        return (
          <button
            key={seg}
            type="button"
            role="tab"
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onChange(seg)}
            className={`rounded-full px-[22px] py-2.5 text-sm font-semibold transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 ${
              isActive
                ? 'bg-[var(--color-text-strong)] text-[var(--color-surface)]'
                : 'text-[var(--color-text-muted)] hover:bg-[var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)]'
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
