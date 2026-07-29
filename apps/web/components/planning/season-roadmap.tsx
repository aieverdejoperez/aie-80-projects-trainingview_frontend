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

import { Badge } from '@/components/ui/badge';
import type { Macrocycle, MesoType, Mesocycle, MicroFocus, Microcycle } from '@/features/planning';
import {
  macroColor as macroPaletteColor,
  mesoColor as mesoPaletteColor,
  microColor as microPaletteColor,
} from '@/lib/data/planning-colors';
import { usePlanningStore } from '@/lib/data/planning-store';
import {
  addDays,
  differenceInCalendarMonths,
  differenceInDays,
  format,
  max as maxDate,
  min as minDate,
  parseISO,
} from 'date-fns';
import { es } from 'date-fns/locale';
import { CalendarRange } from 'lucide-react';
import { useMemo } from 'react';
import { PanelDragHandle } from './reorderable-panel';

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

  // Span efectivo del eje:
  //   · sin macros → ventana fija de 1 año desde planning.start_date (rails vacíos)
  //   · con macros → snap al min(start) / max(end) de los bloques (auto-fit)
  // Mantener la lógica local evita tener que mutar el store al añadir/quitar bloques.
  const { seasonStart, seasonEnd } = useMemo(() => {
    const planningStart = parseISO(planning.start_date);
    if (planning.macrocycles.length === 0) {
      return {
        seasonStart: planningStart,
        seasonEnd: addDays(planningStart, 365),
      };
    }
    const allStarts = planning.macrocycles.map((m) => parseISO(m.start_date));
    const allEnds: Date[] = [];
    planning.macrocycles.forEach((macro) => {
      allEnds.push(parseISO(macro.end_date));
      macro.mesocycles.forEach((meso) => {
        allEnds.push(parseISO(meso.end_date));
        meso.microcycles.forEach((micro) => {
          allEnds.push(parseISO(micro.end_date));
        });
      });
    });
    return {
      seasonStart: minDate(allStarts),
      seasonEnd: maxDate(allEnds),
    };
  }, [planning.start_date, planning.macrocycles]);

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
    if (remMonths === 0) return `${years} ${years === 1 ? 'año' : 'años'}`;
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

  return (
    <div className="tv-fade-up space-y-3">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <PanelDragHandle />
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]">
            <CalendarRange className="h-4 w-4" />
          </span>
          <h3 className="text-sm font-semibold text-[color:var(--color-text-strong)]">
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
        {/* ── VERTICAL "HOY" (TODAY) PIN INDICATOR LINE ── */}
        <div
          className="pointer-events-none absolute bottom-0 top-0 z-30 flex flex-col items-center"
          style={{ left: `calc(80px + 12px + (100% - 92px) * 0.5086)` }}
        >
          <div className="absolute -top-3.5 z-30 flex items-center gap-1 rounded-full bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)] px-2 py-0.5 text-3xs font-black uppercase tracking-wider shadow-md border border-[color:var(--color-surface)] shrink-0 select-none">
            HOY
          </div>
          <div className="mt-2.5 size-2 rounded-full bg-[color:var(--color-text-strong)] ring-2 ring-[color:var(--color-surface)] dark:ring-slate-900 shadow-xs shrink-0" />
          <div className="h-full w-0.5 bg-[color:var(--color-text-strong)] shadow-2xs opacity-90" />
        </div>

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
          <span
            className={`${LABEL_COL} pr-3 text-right text-2xs font-semibold uppercase tracking-wider text-[color:var(--color-text-muted)]`}
          >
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
                      ? 'border-l-2 border-[color:var(--color-primary)] pl-1.5 text-2xs font-bold uppercase tracking-wide text-[color:var(--color-text-strong)]'
                      : 'border-l border-[color:var(--color-border)] pl-1.5 text-2xs font-semibold uppercase tracking-wide text-[color:var(--color-text-muted)]'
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
          {planning.macrocycles.length === 0 ? (
            <EmptyHint text="Sin macrociclos. Añade el primero y la línea temporal se ajustará a su duración." />
          ) : (
            planning.macrocycles.map((macro, idx) => (
              <MacroBar
                key={macro.id}
                macro={macro}
                macroIdx={idx}
                seasonStart={seasonStart}
                seasonDays={seasonDays}
                delay={idx * 50}
              />
            ))
          )}
        </Row>

        {/* Fila 2 — Mesociclos. Heredan hue de su macro padre, lightness +1. */}
        <Row label="Mesos" height={28}>
          {allMesos.length === 0 ? (
            <EmptyHint text="Sin mesos. Añádelos al macro seleccionado en el editor." />
          ) : (
            allMesos.map(({ macro, meso, macroIdx, mesoIdx }, idx) => (
              <MesoBar
                key={meso.id}
                macroId={macro.id}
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
            allMicros.map(({ macro, meso, micro, macroIdx, mesoIdx, microIdx }, idx) => (
              <MicroBar
                key={micro.id}
                macroId={macro.id}
                mesoId={meso.id}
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
        className={`${LABEL_COL} pr-3 text-right text-2xs font-semibold uppercase tracking-wider text-[color:var(--color-text-muted)]`}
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
    <span className="absolute inset-0 flex items-center justify-center px-2 text-2xs italic text-[color:var(--color-text-faint)]">
      {text}
    </span>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Bloques posicionados absolutamente contra la temporada
// ─────────────────────────────────────────────────────────────────────────────

// Anillo de selección compartido por las 3 barras. Se aplica como
// outline para que NO altere el ancho/alto de la barra (que está
// posicionada en porcentajes calculados sobre la temporada).
const SELECTED_RING = 'outline outline-2 outline-offset-2 outline-[color:var(--color-primary)]';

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
  const selectedMacroId = usePlanningStore((s) => s.selectedMacroId);
  const selectMacro = usePlanningStore((s) => s.selectMacro);
  const isSelected = selectedMacroId === macro.id;
  const { offsetPct, widthPct } = positionInSeason(
    macro.start_date,
    macro.end_date,
    seasonStart,
    seasonDays,
    0.6,
  );

  return (
    <button
      type="button"
      onClick={() => selectMacro(macro.id)}
      className={`tv-bar-grow group absolute top-0 flex h-full min-w-[24px] cursor-pointer items-center justify-center overflow-hidden rounded-md px-2 text-center text-2xs font-semibold text-white shadow-[var(--shadow-sm)] transition-shadow duration-150 hover:shadow-[var(--shadow-md)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)] ${
        isSelected ? SELECTED_RING : ''
      }`}
      style={{
        left: `${offsetPct}%`,
        width: `${widthPct}%`,
        backgroundColor: macroPaletteColor(macroIdx),
        animationDelay: `${delay}ms`,
      }}
      title={`${macro.name} · ${format(parseISO(macro.start_date), 'd MMM', { locale: es })} → ${format(parseISO(macro.end_date), 'd MMM', { locale: es })}`}
      aria-label={`Macrociclo ${macro.name}, ${format(parseISO(macro.start_date), 'd MMM', { locale: es })} a ${format(parseISO(macro.end_date), 'd MMM', { locale: es })}`}
      aria-pressed={isSelected}
    >
      <span className="truncate">{macro.name}</span>
    </button>
  );
}

function MesoBar({
  macroId,
  meso,
  macroIdx,
  mesoIdx,
  seasonStart,
  seasonDays,
  delay,
}: {
  macroId: string;
  meso: Mesocycle;
  macroIdx: number;
  mesoIdx: number;
  seasonStart: Date;
  seasonDays: number;
  delay: number;
}) {
  const selectedMesoId = usePlanningStore((s) => s.selectedMesoId);
  const selectMeso = usePlanningStore((s) => s.selectMeso);
  const isSelected = selectedMesoId === meso.id;
  const { offsetPct, widthPct } = positionInSeason(
    meso.start_date,
    meso.end_date,
    seasonStart,
    seasonDays,
    0.5,
  );

  return (
    <button
      type="button"
      onClick={() => selectMeso(macroId, meso.id)}
      className={`tv-bar-grow group absolute top-0 flex h-full min-w-[18px] cursor-pointer items-center justify-center overflow-hidden rounded-sm px-1.5 text-center text-2xs font-semibold text-white shadow-[var(--shadow-sm)] transition-transform duration-150 hover:scale-y-[1.08] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)] ${
        isSelected ? SELECTED_RING : ''
      }`}
      style={{
        left: `${offsetPct}%`,
        width: `${widthPct}%`,
        backgroundColor: mesoPaletteColor(macroIdx, mesoIdx),
        animationDelay: `${delay}ms`,
      }}
      title={`${meso.name} · ${MESO_TYPE_LABEL[meso.type]} · ${format(parseISO(meso.start_date), 'd MMM', { locale: es })} → ${format(parseISO(meso.end_date), 'd MMM', { locale: es })}`}
      aria-label={`Mesociclo ${meso.name}, ${MESO_TYPE_LABEL[meso.type]}`}
      aria-pressed={isSelected}
    >
      <span className="truncate">{meso.name}</span>
    </button>
  );
}

function MicroBar({
  macroId,
  mesoId,
  micro,
  macroIdx,
  mesoIdx,
  microIdx,
  seasonStart,
  seasonDays,
  delay,
}: {
  macroId: string;
  mesoId: string;
  micro: Microcycle;
  macroIdx: number;
  mesoIdx: number;
  microIdx: number;
  seasonStart: Date;
  seasonDays: number;
  delay: number;
}) {
  const selectedMicroId = usePlanningStore((s) => s.selectedMicroId);
  const selectMicro = usePlanningStore((s) => s.selectMicro);
  const isSelected = selectedMicroId === micro.id;
  const { offsetPct, widthPct } = positionInSeason(
    micro.start_date,
    micro.end_date,
    seasonStart,
    seasonDays,
    0.3,
  );

  const sessionCount = micro.days.reduce((acc, d) => acc + d.sessions.length, 0);

  return (
    <button
      type="button"
      onClick={() => selectMicro(macroId, mesoId, isSelected ? null : micro.id)}
      className={`tv-bar-grow group absolute top-0 h-full min-w-[8px] cursor-pointer overflow-hidden rounded-sm shadow-[var(--shadow-sm)] transition-transform duration-150 hover:scale-y-[1.15] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)] ${
        isSelected ? SELECTED_RING : ''
      }`}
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
      aria-pressed={isSelected}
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
        <span className="block w-2.5" style={{ backgroundColor: macroPaletteColor(macroIdx) }} />
        <span className="block w-2.5" style={{ backgroundColor: mesoPaletteColor(macroIdx, 0) }} />
        <span
          className="block w-2.5"
          style={{ backgroundColor: microPaletteColor(macroIdx, 0, 0) }}
        />
      </div>
      <span className="text-2xs font-medium text-[color:var(--color-text-muted)]">{name}</span>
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
  const offsetPct = clampPct((differenceInDays(start, seasonStart) / seasonDays) * 100);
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

  // Anti-solapamiento: descartar markers que caen demasiado cerca del anterior.
  // Las etiquetas con año (MAY 2025) son más anchas y necesitan más holgura.
  const filtered: MonthMarker[] = [];
  for (const m of markers) {
    if (filtered.length === 0) {
      filtered.push(m);
      continue;
    }
    const prev = filtered[filtered.length - 1]!;
    const gap = m.offsetPct - prev.offsetPct;
    const minGap = prev.isYearStart ? 8 : 4;
    if (gap < minGap) continue;
    filtered.push(m);
  }
  return filtered;
}
