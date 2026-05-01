'use client';

// CMP-R013-MACRO-Timeline · SeasonRoadmap
//
// Modelo de visualización tipo Gantt de periodización deportiva (estándar
// TrainingPeaks / Final Surge): UN CARRIL HORIZONTAL POR NIVEL JERÁRQUICO.
//
//   Eje meses                    │ ENE FEB MAR ABR MAY JUN JUL AGO SEP OCT NOV DIC
//   ──────────────────────────────┼─────────────────────────────────────────────
//   Fila 1 — Macrociclos          │ [== Macro 1 ==][== Macro 2 ==][== Macro 3 ==]
//   Fila 2 — Mesociclos           │ [M1][M2][M3]   [M1][M2]       [M1]
//   Fila 3 — Microciclos          │ ◆◆◆ ◆◆ ◆◆◆◆    ◆◆◆ ◆◆◆        ◆◆
//   (Fila 4 futura — Días)
//   (Fila 5 futura — Objetivos)
//
// La sincronización jerárquica (meso ⊆ macro, micro ⊆ meso) la garantiza el
// store. Aquí solo posicionamos absolutamente cada bloque sobre el eje X común
// de la temporada (0 → seasonDays).

import {
  differenceInCalendarMonths,
  differenceInDays,
  format,
  parseISO,
} from 'date-fns';
import { es } from 'date-fns/locale';
import { CalendarRange, Sparkles } from 'lucide-react';
import { useMemo } from 'react';
import { Badge } from '@/components/ui/badge';
import type {
  MesoType,
  Mesocycle,
  MicroFocus,
  Microcycle,
} from '@/lib/api/contracts/r013.contract';
import {
  macroColor as macroPaletteColor,
  mesoColor as mesoPaletteColor,
  microColor as microPaletteColor,
} from '@/lib/data/planning-colors';
import { usePlanningStore } from '@/lib/data/planning-store';

// Labels semánticos (tipo de mesociclo, focus de microciclo) — solo para
// tooltips/aria. El color visual ahora deriva de la paleta jerárquica por
// macrociclo padre, no de estos enums.
const MESO_TYPE_LABEL: Record<MesoType, string> = {
  preparation_general: 'Prep. general',
  preparation_specific: 'Prep. específica',
  pre_competition: 'Pre-competición',
  competition: 'Competición',
  transition: 'Transición',
  recovery: 'Recuperación',
};

const MICRO_FOCUS_LABEL: Record<MicroFocus, string> = {
  volume: 'Volumen',
  intensity: 'Intensidad',
  capacity: 'Capacidad',
  recovery: 'Recuperación',
  base: 'Base',
  taper: 'Taper',
};

// Anchura fija del label lateral. Mantiene los carriles alineados con el eje.
const LABEL_COL = 'w-[80px] shrink-0';

export function SeasonRoadmap() {
  const planning = usePlanningStore((s) => s.active);

  const seasonStart = useMemo(
    () => parseISO(planning.start_date),
    [planning.start_date],
  );
  const seasonEnd = useMemo(
    () => parseISO(planning.end_date),
    [planning.end_date],
  );
  const seasonDays = Math.max(1, differenceInDays(seasonEnd, seasonStart));

  const monthMarkers = useMemo(
    () => buildMonthMarkers(seasonStart, seasonEnd),
    [seasonStart, seasonEnd],
  );

  // Etiqueta resumen de la temporada en el header (duración humanamente legible)
  const seasonSpan = useMemo(() => {
    const months = differenceInCalendarMonths(seasonEnd, seasonStart) + 1;
    const years = Math.floor(months / 12);
    const remMonths = months % 12;
    if (years === 0) return `${months} ${months === 1 ? 'mes' : 'meses'}`;
    if (remMonths === 0)
      return `${years} ${years === 1 ? 'año' : 'años'}`;
    return `${years} ${years === 1 ? 'año' : 'años'} ${remMonths} ${
      remMonths === 1 ? 'mes' : 'meses'
    }`;
  }, [seasonStart, seasonEnd]);

  // Aplanamos preservando los índices jerárquicos para derivar el color de
  // la paleta familia → macro → meso → micro.
  const allMesos = useMemo(
    () =>
      planning.macrocycles.flatMap((macro, macroIdx) =>
        macro.mesocycles.map((meso, mesoIdx) => ({
          macro,
          meso,
          macroIdx,
          mesoIdx,
        })),
      ),
    [planning.macrocycles],
  );
  const allMicros = useMemo(
    () =>
      planning.macrocycles.flatMap((macro, macroIdx) =>
        macro.mesocycles.flatMap((meso, mesoIdx) =>
          meso.microcycles.map((micro, microIdx) => ({
            macro,
            meso,
            micro,
            macroIdx,
            mesoIdx,
            microIdx,
          })),
        ),
      ),
    [planning.macrocycles],
  );

  if (planning.macrocycles.length === 0) {
    return (
      <div className="tv-fade-up flex flex-col items-center justify-center gap-3 rounded-[var(--radius-lg)] border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface)] py-12 text-center">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[color:var(--color-primary-soft)] text-[color:var(--color-primary)]">
          <Sparkles className="h-5 w-5" />
        </span>
        <div className="space-y-1">
          <p className="text-[14px] font-semibold text-[color:var(--color-text-strong)]">
            La temporada espera tu primer macrociclo
          </p>
          <p className="mx-auto max-w-[320px] text-[12px] leading-snug text-[color:var(--color-text-muted)]">
            Define bloques de varias semanas y verás aquí la línea temporal
            completa, con macros, mesos y micros como carriles separados.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="tv-fade-up space-y-3">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[color:var(--color-primary-soft)] text-[color:var(--color-primary)]">
            <CalendarRange className="h-4 w-4" />
          </span>
          <h3 className="text-[13px] font-semibold text-[color:var(--color-text-strong)]">
            Línea temporal de la temporada
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline">{seasonSpan}</Badge>
          <Badge variant="secondary">
            {format(seasonStart, 'd MMM yyyy', { locale: es })} →{' '}
            {format(seasonEnd, 'd MMM yyyy', { locale: es })}
          </Badge>
        </div>
      </header>

      {/* Cuerpo del Gantt: cada fila es etiqueta lateral + track. Si la
          temporada cubre varios años, añadimos guías verticales cross-row a
          la altura de cada cambio de año para anclar la lectura. */}
      <div className="relative space-y-1">
        {monthMarkers
          .filter((m) => m.isYearStart && m.offsetPct > 0)
          .map((marker, idx) => (
            <span
              key={`year-divider-${idx}`}
              aria-hidden="true"
              className="pointer-events-none absolute top-6 bottom-0 w-px bg-[color:var(--color-primary)]/30"
              style={{
                left: `calc(80px + 12px + (100% - 92px) * ${marker.offsetPct} / 100)`,
              }}
            />
          ))}
        {/* Eje de meses (cabecera). Cambios de año marcados con divisor más
            prominente y etiqueta del año embebida. */}
        <div className="flex items-center">
          <span className={`${LABEL_COL} pr-3 text-right text-[10px] font-semibold uppercase tracking-[0.06em] text-[color:var(--color-text-muted)]`}>
            Meses
          </span>
          <div className="relative h-6 flex-1 overflow-hidden rounded-full bg-[color:var(--color-surface-muted)]">
            {monthMarkers.map((marker, idx) => (
              <div
                key={`${marker.label}-${idx}`}
                className="absolute top-0 flex h-full items-center"
                style={{ left: `${marker.offsetPct}%` }}
              >
                <span
                  className={
                    marker.isYearStart
                      ? 'border-l-2 border-[color:var(--color-primary)] pl-1.5 text-[10px] font-bold uppercase tracking-wide text-[color:var(--color-primary)]'
                      : 'border-l border-[color:var(--color-border)] pl-1.5 text-[10px] font-semibold uppercase tracking-wide text-[color:var(--color-text-muted)]'
                  }
                >
                  {marker.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Fila 1 — Macrociclos. Cada uno con su hue base distinto. */}
        <Row label="Macros" height={36}>
          {planning.macrocycles.map((macro, idx) => (
            <MacroBar
              key={macro.id}
              macro={macro}
              macroIdx={idx}
              seasonStart={seasonStart}
              seasonDays={seasonDays}
              delay={idx * 50}
            />
          ))}
        </Row>

        {/* Fila 2 — Mesociclos. Heredan hue de su macro padre, lightness +1. */}
        <Row label="Mesos" height={28}>
          {allMesos.length === 0 ? (
            <EmptyHint text="Sin mesos. Añádelos al macro seleccionado en el editor." />
          ) : (
            allMesos.map(({ meso, macroIdx, mesoIdx }, idx) => (
              <MesoBar
                key={meso.id}
                meso={meso}
                macroIdx={macroIdx}
                mesoIdx={mesoIdx}
                seasonStart={seasonStart}
                seasonDays={seasonDays}
                delay={idx * 30}
              />
            ))
          )}
        </Row>

        {/* Fila 3 — Microciclos. Heredan hue de macro, lightness +2. */}
        <Row label="Micros" height={20}>
          {allMicros.length === 0 ? (
            <EmptyHint text="Sin micros. Añade micros dentro de un meso." />
          ) : (
            allMicros.map(({ micro, macroIdx, mesoIdx, microIdx }, idx) => (
              <MicroBar
                key={micro.id}
                micro={micro}
                macroIdx={macroIdx}
                mesoIdx={mesoIdx}
                microIdx={microIdx}
                seasonStart={seasonStart}
                seasonDays={seasonDays}
                delay={idx * 20}
              />
            ))
          )}
        </Row>
      </div>

      {/* Leyenda jerárquica: una pastilla por macrociclo mostrando su familia
          (oscuro = macro, medio = meso, claro = micro). Reemplaza las leyendas
          tipo/focus que ahora son metadata semántica, no codificación cromática. */}
      <div className="space-y-2 border-t border-[color:var(--color-border-soft)] pt-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[color:var(--color-text-muted)]">
            Familias
          </span>
          {planning.macrocycles.map((macro, idx) => (
            <FamilySwatch key={macro.id} name={macro.name} macroIdx={idx} />
          ))}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Row — esqueleto de carril: etiqueta lateral fija + track relativo flexible
// ─────────────────────────────────────────────────────────────────────────────

function Row({
  label,
  height,
  children,
}: {
  label: string;
  height: number;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center">
      <span
        className={`${LABEL_COL} pr-3 text-right text-[10px] font-semibold uppercase tracking-[0.06em] text-[color:var(--color-text-muted)]`}
      >
        {label}
      </span>
      <div
        className="relative flex-1 overflow-hidden rounded-md bg-[color:var(--color-surface-muted)]/60 ring-1 ring-inset ring-[color:var(--color-border-soft)]"
        style={{ height: `${height}px` }}
      >
        {children}
      </div>
    </div>
  );
}

function EmptyHint({ text }: { text: string }) {
  return (
    <span className="absolute inset-0 flex items-center justify-center px-2 text-[10px] italic text-[color:var(--color-text-faint)]">
      {text}
    </span>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Bloques posicionados absolutamente contra la temporada
// ─────────────────────────────────────────────────────────────────────────────

function MacroBar({
  macro,
  macroIdx,
  seasonStart,
  seasonDays,
  delay,
}: {
  macro: Macrocycle;
  macroIdx: number;
  seasonStart: Date;
  seasonDays: number;
  delay: number;
}) {
  const { offsetPct, widthPct } = positionInSeason(
    macro.start_date,
    macro.end_date,
    seasonStart,
    seasonDays,
    0.6,
  );

  return (
    <div
      className="tv-bar-grow group absolute top-0 flex h-full min-w-[24px] items-center overflow-hidden rounded-md px-2 text-[11px] font-semibold text-white shadow-[var(--shadow-sm)] transition-shadow duration-150 hover:shadow-[var(--shadow-md)]"
      style={{
        left: `${offsetPct}%`,
        width: `${widthPct}%`,
        backgroundColor: macroPaletteColor(macroIdx),
        animationDelay: `${delay}ms`,
      }}
      title={`${macro.name} · ${format(parseISO(macro.start_date), 'd MMM', { locale: es })} → ${format(parseISO(macro.end_date), 'd MMM', { locale: es })}`}
      aria-label={`Macrociclo ${macro.name}, ${format(parseISO(macro.start_date), 'd MMM', { locale: es })} a ${format(parseISO(macro.end_date), 'd MMM', { locale: es })}`}
    >
      <span className="truncate">{macro.name}</span>
    </div>
  );
}

function MesoBar({
  meso,
  macroIdx,
  mesoIdx,
  seasonStart,
  seasonDays,
  delay,
}: {
  meso: Mesocycle;
  macroIdx: number;
  mesoIdx: number;
  seasonStart: Date;
  seasonDays: number;
  delay: number;
}) {
  const { offsetPct, widthPct } = positionInSeason(
    meso.start_date,
    meso.end_date,
    seasonStart,
    seasonDays,
    0.5,
  );

  return (
    <div
      className="tv-bar-grow group absolute top-0 flex h-full min-w-[18px] items-center overflow-hidden rounded-sm px-1.5 text-[10px] font-semibold text-white shadow-[var(--shadow-sm)] transition-transform duration-150 hover:scale-y-[1.08]"
      style={{
        left: `${offsetPct}%`,
        width: `${widthPct}%`,
        backgroundColor: mesoPaletteColor(macroIdx, mesoIdx),
        animationDelay: `${delay}ms`,
      }}
      title={`${meso.name} · ${MESO_TYPE_LABEL[meso.type]} · ${format(parseISO(meso.start_date), 'd MMM', { locale: es })} → ${format(parseISO(meso.end_date), 'd MMM', { locale: es })}`}
      aria-label={`Mesociclo ${meso.name}, ${MESO_TYPE_LABEL[meso.type]}`}
    >
      <span className="truncate">{meso.name}</span>
    </div>
  );
}

function MicroBar({
  micro,
  macroIdx,
  mesoIdx,
  microIdx,
  seasonStart,
  seasonDays,
  delay,
}: {
  micro: Microcycle;
  macroIdx: number;
  mesoIdx: number;
  microIdx: number;
  seasonStart: Date;
  seasonDays: number;
  delay: number;
}) {
  const { offsetPct, widthPct } = positionInSeason(
    micro.start_date,
    micro.end_date,
    seasonStart,
    seasonDays,
    0.3,
  );

  const sessionCount = micro.days.reduce((acc, d) => acc + d.sessions.length, 0);

  return (
    <div
      className="tv-bar-grow group absolute top-0 h-full min-w-[8px] overflow-hidden rounded-[2px] shadow-[var(--shadow-sm)] transition-transform duration-150 hover:scale-y-[1.15]"
      style={{
        left: `${offsetPct}%`,
        width: `${widthPct}%`,
        backgroundColor: microPaletteColor(macroIdx, mesoIdx, microIdx),
        animationDelay: `${delay}ms`,
      }}
      title={`${micro.name} · ${MICRO_FOCUS_LABEL[micro.focus]}${
        sessionCount > 0 ? ` · ${sessionCount} sesiones` : ''
      }`}
      aria-label={`Microciclo ${micro.name}, ${MICRO_FOCUS_LABEL[micro.focus]}, ${sessionCount} sesiones`}
    />
  );
}

/**
 * FamilySwatch — pastilla 3-en-1 que muestra la triada cromática (macro
 * oscuro · meso medio · micro claro) de un macrociclo en la leyenda.
 * Comunica visualmente que toda la familia comparte el mismo hue.
 */
function FamilySwatch({ name, macroIdx }: { name: string; macroIdx: number }) {
  return (
    <div className="inline-flex items-center gap-1.5">
      <div className="inline-flex h-4 overflow-hidden rounded-sm shadow-[var(--shadow-sm)]">
        <span
          className="block w-2.5"
          style={{ backgroundColor: macroPaletteColor(macroIdx) }}
        />
        <span
          className="block w-2.5"
          style={{ backgroundColor: mesoPaletteColor(macroIdx, 0) }}
        />
        <span
          className="block w-2.5"
          style={{ backgroundColor: microPaletteColor(macroIdx, 0, 0) }}
        />
      </div>
      <span className="text-[10px] font-medium text-[color:var(--color-text-muted)]">
        {name}
      </span>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers de posicionamiento
// ─────────────────────────────────────────────────────────────────────────────

function positionInSeason(
  startISO: string,
  endISO: string,
  seasonStart: Date,
  seasonDays: number,
  minWidthPct: number,
): { offsetPct: number; widthPct: number } {
  const start = parseISO(startISO);
  const end = parseISO(endISO);
  const offsetPct = clampPct(
    (differenceInDays(start, seasonStart) / seasonDays) * 100,
  );
  const widthPct = Math.max(
    minWidthPct,
    clampPct((Math.max(1, differenceInDays(end, start)) / seasonDays) * 100),
  );
  return { offsetPct, widthPct };
}

function clampPct(p: number): number {
  if (Number.isNaN(p) || !Number.isFinite(p)) return 0;
  return Math.min(100, Math.max(0, p));
}

type MonthMarker = {
  label: string;
  offsetPct: number;
  isYearStart: boolean;
};

/**
 * Markers adaptativos:
 *   span ≤ 12 meses → todos los meses, label "ene", "feb", ...
 *   span 13-24 meses → todos los meses, primer mes de cada año "ene 2027"
 *   span > 24 meses → solo trimestres (ene/abr/jul/oct), año en cada trimestre
 *                     que abre año, label compacto "ene '27"
 */
function buildMonthMarkers(start: Date, end: Date): MonthMarker[] {
  const totalDays = Math.max(1, differenceInDays(end, start));
  const monthsSpan = differenceInCalendarMonths(end, start) + 1;
  const everyN = monthsSpan > 24 ? 3 : 1;

  const markers: MonthMarker[] = [];
  const cursor = new Date(start.getFullYear(), start.getMonth(), 1);
  let monthIdx = 0;
  while (cursor <= end) {
    if (monthIdx % everyN === 0) {
      const isYearStart = cursor.getMonth() === 0 || markers.length === 0;
      const offsetDays = Math.max(0, differenceInDays(cursor, start));
      const monthLabel = format(cursor, 'MMM', { locale: es });
      let label = monthLabel;
      if (isYearStart) {
        label =
          monthsSpan > 24
            ? `${monthLabel} '${format(cursor, 'yy')}`
            : `${monthLabel} ${format(cursor, 'yyyy')}`;
      }
      markers.push({
        label,
        offsetPct: clampPct((offsetDays / totalDays) * 100),
        isYearStart,
      });
    }
    cursor.setMonth(cursor.getMonth() + 1);
    monthIdx += 1;
  }
  return markers;
}

