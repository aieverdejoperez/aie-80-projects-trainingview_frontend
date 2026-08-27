import {
  NEUTRAL_SPORT_COLOR as defaultSportColor,
  normalizeSportCode,
  sportColor,
  sportGlyphForCode,
  useSportDisciplinesQuery,
  useSportsQuery,
} from '@/shared/sports-catalog';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useCallback } from 'react';

// ─── Sport color / glyph mapping ──────────────────────────────────────────────
export function getSportGlyph(sportId: string) {
  return sportGlyphForCode(sportId) ?? 'running';
}

export function useSportColorResolver() {
  const q = useSportsQuery();
  const d = useSportDisciplinesQuery();
  return useCallback(
    (sportId: string) => {
      if (!sportId) return defaultSportColor;
      const normalizedInput = sportId.trim().toLowerCase();
      const normalizedCode = normalizeSportCode(sportId);

      let resolvedSportId = sportId;
      if (d.data) {
        const discipline = d.data.find(
          (disc) =>
            disc.id.toLowerCase() === normalizedInput ||
            disc.code.toLowerCase() === normalizedInput ||
            normalizeSportCode(disc.code) === normalizedCode ||
            normalizeSportCode(disc.name) === normalizedCode,
        );
        if (discipline) {
          resolvedSportId = discipline.sportId;
        }
      }

      const normalizedResolved = resolvedSportId.trim().toLowerCase();
      const normalizedResolvedCode = normalizeSportCode(resolvedSportId);

      const sport = (q.data ?? []).find(
        (s) =>
          s.id.toLowerCase() === normalizedResolved ||
          s.code.toLowerCase() === normalizedResolved ||
          normalizeSportCode(s.code) === normalizedResolvedCode ||
          normalizeSportCode(s.name) === normalizedResolvedCode,
      );
      return sport ? sportColor(sport) : defaultSportColor;
    },
    [q.data, d.data],
  );
}

export function useSportGlyphResolver() {
  const q = useSportsQuery();
  const d = useSportDisciplinesQuery();
  return useCallback(
    (sportId: string) => {
      if (!sportId) return 'running';
      const normalizedInput = sportId.trim().toLowerCase();
      const normalizedCode = normalizeSportCode(sportId);

      let resolvedSportId = sportId;
      if (d.data) {
        const discipline = d.data.find(
          (disc) =>
            disc.id.toLowerCase() === normalizedInput ||
            disc.code.toLowerCase() === normalizedInput ||
            normalizeSportCode(disc.code) === normalizedCode ||
            normalizeSportCode(disc.name) === normalizedCode,
        );
        if (discipline) {
          resolvedSportId = discipline.sportId;
        }
      }

      const normalizedResolved = resolvedSportId.trim().toLowerCase();
      const normalizedResolvedCode = normalizeSportCode(resolvedSportId);

      const sport = (q.data ?? []).find(
        (s) =>
          s.id.toLowerCase() === normalizedResolved ||
          s.code.toLowerCase() === normalizedResolved ||
          normalizeSportCode(s.code) === normalizedResolvedCode ||
          normalizeSportCode(s.name) === normalizedResolvedCode,
      );
      return sportGlyphForCode(sport?.code) ?? 'running';
    },
    [q.data, d.data],
  );
}

// ─── Sub-components ────────────────────────────────────────────────────────────

export function LoadLabel({ load }: { load?: number }) {
  if (!load) return <span className="text-2xs font-medium text-[color:var(--color-label)]">—</span>;
  return (
    // Figma 18869:31629 — pill 10px semibold, sin animación de hover (es un dato, no un control).
    <span className="rounded-full bg-[color:var(--color-surface)] px-2 py-[3px] text-2xs font-semibold text-[color:var(--color-label)]">
      {load} Load
    </span>
  );
}

/**
 * Grip de arrastre — Figma 18869:31638-31646: rejilla 2×3 de cuadrados de 3px con
 * `rx=1.5` (9×15 en total). Sustituye a los `circle r=1` de 2px, que a tamaño real
 * eran casi invisibles. El color se hereda con `currentColor`.
 */
export function GripDots({ className }: { className?: string }) {
  return (
    <svg
      width="9"
      height="15"
      viewBox="0 0 9 15"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <rect width="3" height="3" rx="1.5" />
      <rect x="6" width="3" height="3" rx="1.5" />
      <rect y="6" width="3" height="3" rx="1.5" />
      <rect x="6" y="6" width="3" height="3" rx="1.5" />
      <rect y="12" width="3" height="3" rx="1.5" />
      <rect x="6" y="12" width="3" height="3" rx="1.5" />
    </svg>
  );
}

/**
 * Flecha circular de navegación de semana, a los lados del gráfico de días. Hover neutro
 * (nunca lima) y foco visible; se desactiva si no llega handler, para no ofrecer un control
 * que no lleva a ningún sitio.
 */
export function WeekNavButton({
  direction,
  label,
  onClick,
}: {
  direction: 'prev' | 'next';
  label: string;
  onClick?: () => void;
}) {
  const Icon = direction === 'prev' ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      title={label}
      aria-label={label}
      className="flex size-[30px] shrink-0 items-center justify-center rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] shadow-2xs transition-colors duration-150 hover:bg-[color:var(--color-surface-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-40"
    >
      <Icon size={16} strokeWidth={2.25} />
    </button>
  );
}
