'use client';

import {
  addWeeks,
  differenceInDays,
  format,
  getISOWeek,
  isSameWeek,
  parseISO,
  startOfWeek,
} from 'date-fns';
import { es } from 'date-fns/locale';
import { AlertTriangle, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  MesoType,
  MesocycleCreator as Mesocycle,
  MicroFocus,
  MicrocycleCreator as Microcycle,
} from '../api/contracts/planning-creator.contract';
import { type TimelineGap, findTimelineGaps } from '../cycle-timeline';
import {
  macroColor as macroPaletteColor,
  mesoColor as mesoPaletteColor,
  microColor as microPaletteColor,
} from '../lib/planning-colors';
import { usePlanningCreatorStore } from '../store';
import type { PlanningPersistence } from '../use-planning-persistence';
import { getNextMacroDates, getNextMesoDates, getNextMicroDates } from '../utils/cycle-dates';

const MESO_TYPE_LABEL: Record<MesoType, string> = {
  preparation_general: 'Prep. general',
  preparation_specific: 'Prep. específica',
  pre_competition: 'Pre-comp.',
  competition: 'Competición',
  transition: 'Transición',
  recovery: 'Recuperación',
};

const MICRO_FOCUS_SHORT: Record<MicroFocus, string> = {
  volume: 'V',
  intensity: 'I',
  recovery: 'R',
  capacity: 'C',
  base: 'B',
  taper: 'T',
};

type ZoomLevel = '3m' | '6m' | '1y' | '2y';

const ZOOM_PIXELS_PER_WEEK: Record<ZoomLevel, number> = {
  '3m': 80,
  '6m': 44,
  '1y': 22,
  '2y': 11,
};

const ZOOM_LABELS: Record<ZoomLevel, string> = {
  '3m': '3 meses',
  '6m': '6 meses',
  '1y': '1 año',
  '2y': '2 años',
};

export function SeasonRoadmap({ persistence }: { persistence: PlanningPersistence }) {
  const planning = usePlanningCreatorStore((s) => s.active);
  const addMacrocycle = persistence.createMacrocycle;
  const addMesocycle = persistence.createMesocycle;
  const addMicrocycle = persistence.createMicrocycle;

  const seasonStart = useMemo(
    () => parseISO(planning.start_date ?? new Date().toISOString()),
    [planning.start_date],
  );
  const seasonEnd = useMemo(() => {
    const start = parseISO(planning.start_date ?? new Date().toISOString());
    const end = parseISO(planning.end_date ?? new Date().toISOString());
    if (end < start) {
      const fallback = new Date(start);
      fallback.setFullYear(fallback.getFullYear() + 1);
      return fallback;
    }
    return end;
  }, [planning.start_date, planning.end_date]);

  const seasonDays = Math.max(1, differenceInDays(seasonEnd, seasonStart) + 1);
  const totalWeeks = Math.ceil(seasonDays / 7);

  const availableZoomLevels: ZoomLevel[] = useMemo(() => ['3m', '6m', '1y'], []);

  const [zoom, setZoom] = useState<ZoomLevel>('1y');

  const timelineMinWidth = Math.max(560, totalWeeks * ZOOM_PIXELS_PER_WEEK[zoom]);

  const monthBands = useMemo(
    () => buildMonthBands(seasonStart, seasonEnd, seasonDays),
    [seasonStart, seasonEnd, seasonDays],
  );

  const weekMarkers = useMemo(
    () => buildWeekMarkers(seasonStart, seasonEnd, seasonDays),
    [seasonStart, seasonEnd, seasonDays],
  );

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

  const macroGaps = useMemo(() => findTimelineGaps(planning.macrocycles), [planning.macrocycles]);
  const mesoGaps = useMemo(
    () => planning.macrocycles.flatMap((macro) => findTimelineGaps(macro.mesocycles)),
    [planning.macrocycles],
  );
  const microGaps = useMemo(
    () =>
      planning.macrocycles.flatMap((macro) =>
        macro.mesocycles.flatMap((meso) => findTimelineGaps(meso.microcycles)),
      ),
    [planning.macrocycles],
  );
  const allGaps = [...macroGaps, ...mesoGaps, ...microGaps];

  const lastMacro = planning.macrocycles[planning.macrocycles.length - 1];
  const nextMacroDates = useMemo(
    () => getNextMacroDates(planning.start_date, lastMacro?.end_date),
    [planning.start_date, lastMacro?.end_date],
  );

  const lastMeso = lastMacro?.mesocycles[lastMacro.mesocycles.length - 1];
  const nextMesoDates = useMemo(
    () => (lastMacro ? getNextMesoDates(lastMacro.start_date, lastMeso?.end_date) : null),
    [lastMacro?.start_date, lastMeso?.end_date],
  );

  const lastMicro = lastMeso?.microcycles[lastMeso.microcycles.length - 1];
  const nextMicroDates = useMemo(
    () => (lastMeso ? getNextMicroDates(lastMeso.start_date, lastMicro?.end_date) : null),
    [lastMeso?.start_date, lastMicro?.end_date],
  );

  const todayOffsetPct = useMemo(() => {
    const activeWeek = weekMarkers.find((w) => w.isCurrentWeek);
    if (activeWeek) {
      return activeWeek.offsetPct + activeWeek.widthPct / 2;
    }
    return 50.86;
  }, [weekMarkers]);

  return (
    <div className="tv-fade-up space-y-2">
      <header className="flex items-center gap-2">
        <h3 className="text-base font-semibold text-[color:var(--color-text-strong)]">
          Línea temporal
        </h3>
        {allGaps.length > 0 && (
          <span
            className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-2xs font-semibold text-amber-800"
            title="Tramos sin cubrir que quedan entre dos ciclos consecutivos del mismo nivel. El tiempo anterior al primer ciclo o posterior al último no cuenta: es tiempo aún sin planificar."
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            {allGaps.length} {allGaps.length === 1 ? 'hueco entre niveles' : 'huecos entre niveles'}
          </span>
        )}
        <div className="ml-auto flex items-center gap-1 rounded-xl bg-[color:var(--color-surface-dim)] p-1 border border-[color:var(--color-border-soft)]">
          {availableZoomLevels.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setZoom(key)}
              className={`rounded-lg px-3 py-1 text-2xs font-extrabold transition-all duration-200 ease-out cursor-pointer active:scale-95 ${
                zoom === key
                  ? 'bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)] border border-[color:var(--color-border)] shadow-2xs font-black'
                  : 'text-[color:var(--color-text-muted)] border border-transparent hover:text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)]/40'
              }`}
            >
              {ZOOM_LABELS[key]}
            </button>
          ))}
        </div>
      </header>

      <div className="overflow-x-auto pt-4 pb-2">
        <div style={{ minWidth: `${timelineMinWidth}px` }} className="relative">
          {/* ── VERTICAL "HOY" (TODAY) PIN INDICATOR LINE ── */}
          <div
            className="pointer-events-none absolute bottom-0 top-0 z-30 flex flex-col items-center"
            style={{ left: `${todayOffsetPct}%` }}
          >
            <div className="absolute -top-3.5 z-30 flex items-center gap-1 rounded-full bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)] px-2 py-0.5 text-3xs font-black uppercase tracking-wider shadow-md border border-[color:var(--color-surface)] shrink-0 select-none">
              HOY
            </div>
            <div className="mt-2.5 size-2 rounded-full bg-[color:var(--color-text-strong)] ring-2 ring-[color:var(--color-surface)] dark:ring-slate-900 shadow-xs shrink-0" />
            <div className="h-full w-0.5 bg-[color:var(--color-text-strong)] shadow-2xs opacity-90" />
          </div>

          {/* ── MACROCICLOS ── */}
          <SectionLabel>Macrociclos</SectionLabel>
          <div className="relative h-10 w-full">
            <GapMarkers gaps={macroGaps} seasonStart={seasonStart} seasonDays={seasonDays} />
            {planning.macrocycles.length === 0 ? (
              <EmptyHint text="Sin macrociclos. Añade el primero." />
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
            <AddCycleButton
              startISO={nextMacroDates.start.toISOString()}
              endISO={nextMacroDates.end.toISOString()}
              seasonStart={seasonStart}
              seasonDays={seasonDays}
              onClick={() => addMacrocycle()}
              title="Añadir macrociclo"
              isSmall={planning.macrocycles.length > 0}
            />
          </div>

          {/* ── MESOCICLOS ── */}
          <SectionLabel>Mesociclos</SectionLabel>
          <div className="relative h-8 w-full">
            <GapMarkers gaps={mesoGaps} seasonStart={seasonStart} seasonDays={seasonDays} />
            {allMesos.length === 0 ? (
              <EmptyHint text="Sin mesociclos." />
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
            {lastMacro && nextMesoDates && (
              <AddCycleButton
                startISO={nextMesoDates.start.toISOString()}
                endISO={nextMesoDates.end.toISOString()}
                seasonStart={seasonStart}
                seasonDays={seasonDays}
                onClick={() => addMesocycle(lastMacro.id)}
                title="Añadir mesociclo al último macrociclo"
                isSmall={nextMesoDates.end > parseISO(lastMacro.end_date)}
              />
            )}
          </div>

          {/* ── MICROCICLOS ── */}
          <SectionLabel>Microciclos</SectionLabel>
          <div className="relative h-7 w-full">
            <GapMarkers gaps={microGaps} seasonStart={seasonStart} seasonDays={seasonDays} />
            {allMicros.length === 0 ? (
              <EmptyHint text="Sin microciclos." />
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
            {lastMacro && lastMeso && nextMicroDates && (
              <AddCycleButton
                startISO={nextMicroDates.start.toISOString()}
                endISO={nextMicroDates.end.toISOString()}
                seasonStart={seasonStart}
                seasonDays={seasonDays}
                onClick={() => addMicrocycle(lastMacro.id, lastMeso.id)}
                title="Añadir microciclo al último mesociclo"
                isSmall={nextMicroDates.end > parseISO(lastMeso.end_date)}
              />
            )}
          </div>

          {/* ── SEMANAS CALENDARIO ── */}
          <div className="relative mt-1 h-5 w-full">
            {weekMarkers.map((w, idx) => (
              <div
                key={`${w.dayOfMonth}-${idx}`}
                className="absolute top-0 flex h-full items-center justify-center"
                style={{ left: `${w.offsetPct}%`, width: `${w.widthPct}%` }}
              >
                {w.isCurrentWeek ? (
                  <span className="flex h-4 min-w-[14px] items-center justify-center rounded-full bg-[color:var(--color-text-strong)] px-0.5 text-3xs font-bold text-[color:var(--color-surface)]">
                    {w.dayOfMonth}
                  </span>
                ) : (
                  <span className="text-3xs leading-none text-[color:var(--color-text-faint)]">
                    {w.dayOfMonth}
                  </span>
                )}
              </div>
            ))}
          </div>

          {/* ── MESES ── */}
          <div className="relative h-5 w-full">
            {monthBands.map((m, idx) => (
              <div
                key={`${m.label}-${idx}`}
                className="absolute top-0 flex h-full items-center overflow-hidden"
                style={{ left: `${m.offsetPct}%`, width: `${m.widthPct}%` }}
              >
                <span className="truncate border-l border-[color:var(--color-border)] pl-1 text-3xs font-semibold uppercase tracking-widest text-[color:var(--color-text-faint)]">
                  {m.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function GapMarkers({
  gaps,
  seasonStart,
  seasonDays,
}: {
  gaps: TimelineGap[];
  seasonStart: Date;
  seasonDays: number;
}) {
  return gaps.map((gap, index) => {
    const { offsetPct, widthPct } = positionInSeason(
      gap.start_date,
      gap.end_date,
      seasonStart,
      seasonDays,
      0.2,
    );
    return (
      <span
        key={`${gap.start_date}-${gap.end_date}-${index}`}
        className="pointer-events-none absolute inset-y-0 rounded-sm border-x border-amber-400/70"
        style={{
          left: `${offsetPct}%`,
          width: `${widthPct}%`,
          backgroundImage:
            'repeating-linear-gradient(135deg, rgba(245,158,11,.18) 0, rgba(245,158,11,.18) 4px, rgba(245,158,11,.04) 4px, rgba(245,158,11,.04) 8px)',
        }}
        title={`Hueco temporal: ${gap.start_date} → ${gap.end_date} (${gap.days} días)`}
        aria-label={`Hueco temporal de ${gap.days} días`}
      />
    );
  });
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-2.5 mb-0.5 text-3xs font-bold uppercase tracking-widest text-[color:var(--color-text-faint)]">
      {children}
    </p>
  );
}

function EmptyHint({ text }: { text: string }) {
  return (
    <span className="absolute inset-0 flex items-center justify-center px-2 text-2xs italic text-[color:var(--color-text-faint)]">
      {text}
    </span>
  );
}

// ─── Macro bar ──────────────────────────────────────────────────────────────

type MacroBarProps = {
  macro: { id: string; name: string; start_date: string; end_date: string };
  macroIdx: number;
  seasonStart: Date;
  seasonDays: number;
  delay: number;
};

function MacroBar({ macro, macroIdx, seasonStart, seasonDays, delay }: MacroBarProps) {
  const selectedMacroId = usePlanningCreatorStore((s) => s.selectedMacroId);
  const selectMacro = usePlanningCreatorStore((s) => s.selectMacro);
  const isSelected = selectedMacroId === macro.id;
  const { offsetPct, widthPct } = positionInSeason(
    macro.start_date,
    macro.end_date,
    seasonStart,
    seasonDays,
    0.6,
    1,
  );
  const weekStart = getISOWeek(parseISO(macro.start_date));
  const weekEnd = getISOWeek(parseISO(macro.end_date));

  return (
    <button
      type="button"
      onClick={() => selectMacro(macro.id)}
      className={`tv-bar-grow group absolute top-0 flex h-full min-w-[24px] cursor-pointer flex-col items-start justify-center overflow-hidden rounded-md px-2.5 text-left shadow-xs transition-all duration-150 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)] ${
        isSelected
          ? 'ring-2 ring-[color:var(--color-text-strong)] ring-offset-1 shadow-md z-20'
          : ''
      }`}
      style={{
        left: `calc(${offsetPct}% + 1px)`,
        width: `calc(${widthPct}% - 2px)`,
        backgroundColor: macroPaletteColor(macroIdx),
        animationDelay: `${delay}ms`,
      }}
      title={`${macro.name} · Sem ${weekStart}–${weekEnd}`}
      aria-pressed={isSelected}
    >
      <span className="w-full truncate text-2xs font-semibold leading-tight text-white">
        {macro.name}
      </span>
      <span className="text-3xs font-medium leading-tight text-white/70">
        Sem {weekStart}–{weekEnd}
      </span>
    </button>
  );
}

// ─── Meso bar ───────────────────────────────────────────────────────────────

type MesoBarProps = {
  macroId: string;
  meso: Mesocycle;
  macroIdx: number;
  mesoIdx: number;
  seasonStart: Date;
  seasonDays: number;
  delay: number;
};

function MesoBar({
  macroId,
  meso,
  macroIdx,
  mesoIdx,
  seasonStart,
  seasonDays,
  delay,
}: MesoBarProps) {
  const selectedMesoId = usePlanningCreatorStore((s) => s.selectedMesoId);
  const selectMeso = usePlanningCreatorStore((s) => s.selectMeso);
  const isSelected = selectedMesoId === meso.id;
  const { offsetPct, widthPct } = positionInSeason(
    meso.start_date,
    meso.end_date,
    seasonStart,
    seasonDays,
    0.4,
    1,
  );

  const hasLoad =
    meso.target_neuromuscular_pct !== undefined &&
    meso.target_cardiovascular_pct !== undefined &&
    meso.target_metabolic_pct !== undefined;

  return (
    <button
      type="button"
      onClick={() => selectMeso(macroId, meso.id)}
      className={`tv-bar-grow group absolute top-0 flex h-full min-w-[14px] cursor-pointer items-center justify-center overflow-hidden rounded-sm px-1.5 text-center text-2xs font-semibold text-white shadow-xs transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)] ${
        isSelected
          ? 'ring-2 ring-[color:var(--color-text-strong)] ring-offset-1 shadow-md z-20'
          : ''
      }`}
      style={{
        left: `calc(${offsetPct}% + 1px)`,
        width: `calc(${widthPct}% - 2px)`,
        backgroundColor: mesoPaletteColor(macroIdx, mesoIdx),
        animationDelay: `${delay}ms`,
      }}
      title={`${meso.name} · ${MESO_TYPE_LABEL[meso.type]}`}
      aria-pressed={isSelected}
    >
      <div className="flex w-full items-center justify-between gap-1.5">
        <span className="truncate">{meso.name}</span>
        {hasLoad && (
          <span className="hidden shrink-0 whitespace-nowrap text-[8px] font-bold opacity-80 sm:inline-block">
            N:{meso.target_neuromuscular_pct}% C:
            {meso.target_cardiovascular_pct}% M:
            {meso.target_metabolic_pct}%
          </span>
        )}
      </div>
    </button>
  );
}

// ─── Micro bar ──────────────────────────────────────────────────────────────

type MicroBarProps = {
  macroId: string;
  mesoId: string;
  micro: Microcycle;
  macroIdx: number;
  mesoIdx: number;
  microIdx: number;
  seasonStart: Date;
  seasonDays: number;
  delay: number;
};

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
}: MicroBarProps) {
  const selectedMicroId = usePlanningCreatorStore((s) => s.selectedMicroId);
  const selectMicro = usePlanningCreatorStore((s) => s.selectMicro);
  const isSelected = selectedMicroId === micro.id;
  const { offsetPct, widthPct } = positionInSeason(
    micro.start_date,
    micro.end_date,
    seasonStart,
    seasonDays,
    0.2,
    1,
  );
  const letter = MICRO_FOCUS_SHORT[micro.focus];
  const normalBg = microPaletteColor(macroIdx, mesoIdx, microIdx);
  const normalFg = macroPaletteColor(macroIdx);

  return (
    <button
      type="button"
      onClick={() => selectMicro(macroId, mesoId, isSelected ? null : micro.id)}
      className={`tv-bar-grow group absolute top-0 flex h-full min-w-[8px] cursor-pointer items-center justify-center overflow-hidden rounded-sm text-3xs font-bold shadow-xs transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)] ${
        isSelected
          ? 'ring-2 ring-[color:var(--color-text-strong)] ring-offset-1 z-20 font-black'
          : ''
      }`}
      style={{
        left: `calc(${offsetPct}% + 1px)`,
        width: `calc(${widthPct}% - 2px)`,
        backgroundColor: isSelected ? normalFg : normalBg,
        color: isSelected ? 'white' : normalFg,
        animationDelay: `${delay}ms`,
        ...(isSelected ? { boxShadow: '0 0 0 2px var(--color-text-strong)' } : {}),
      }}
      title={`${micro.name} · ${micro.focus}`}
      aria-pressed={isSelected}
    >
      {letter}
    </button>
  );
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function positionInSeason(
  startISO: string,
  endISO: string,
  seasonStart: Date,
  seasonDays: number,
  minWidthPct: number,
  _gapPx = 0,
): { offsetPct: number; widthPct: number } {
  const start = parseISO(startISO);
  const end = parseISO(endISO);
  const offsetPct = clampPct((differenceInDays(start, seasonStart) / seasonDays) * 100);
  const widthPct = Math.max(
    minWidthPct,
    clampPct((Math.max(1, differenceInDays(end, start) + 1) / seasonDays) * 100),
  );
  return { offsetPct, widthPct };
}

function clampPct(p: number): number {
  if (Number.isNaN(p) || !Number.isFinite(p)) return 0;
  return Math.min(100, Math.max(0, p));
}

type WeekMarker = {
  dayOfMonth: number;
  isCurrentWeek: boolean;
  offsetPct: number;
  widthPct: number;
};

function buildWeekMarkers(start: Date, end: Date, totalDays: number): WeekMarker[] {
  const markers: WeekMarker[] = [];
  let currentMonday = startOfWeek(start, { weekStartsOn: 1 });
  const today = new Date();

  while (currentMonday <= end) {
    const nextMonday = addWeeks(currentMonday, 1);

    const weekStartInRange = currentMonday < start ? start : currentMonday;
    const weekEndInRange = nextMonday > end ? end : nextMonday;

    if (weekStartInRange < weekEndInRange) {
      const daysFromStart = Math.max(0, differenceInDays(weekStartInRange, start));
      const daysFromEnd = Math.min(totalDays, differenceInDays(weekEndInRange, start));
      const offsetPct = clampPct((daysFromStart / totalDays) * 100);
      const widthPct = clampPct(((daysFromEnd - daysFromStart) / totalDays) * 100);

      if (widthPct > 0.1) {
        markers.push({
          dayOfMonth: currentMonday.getDate(),
          isCurrentWeek: isSameWeek(currentMonday, today, { weekStartsOn: 1 }),
          offsetPct,
          widthPct,
        });
      }
    }

    currentMonday = nextMonday;
  }

  return markers;
}

type MonthBand = { label: string; offsetPct: number; widthPct: number };

function buildMonthBands(start: Date, end: Date, totalDays: number): MonthBand[] {
  const bands: MonthBand[] = [];
  const cursor = new Date(start.getFullYear(), start.getMonth(), 1);
  while (cursor <= end) {
    const monthStart = new Date(cursor);
    const nextMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
    const daysFromSeasonStart = Math.max(0, differenceInDays(monthStart, start));
    const daysToMonthEnd = Math.min(totalDays, differenceInDays(nextMonth, start));
    const offsetPct = clampPct((daysFromSeasonStart / totalDays) * 100);
    const widthPct = clampPct(((daysToMonthEnd - daysFromSeasonStart) / totalDays) * 100);
    if (widthPct > 0.5) {
      bands.push({
        label: format(cursor, 'MMM', { locale: es }).toUpperCase(),
        offsetPct,
        widthPct,
      });
    }
    cursor.setMonth(cursor.getMonth() + 1);
  }
  return bands;
}

function AddCycleButton({
  startISO,
  endISO,
  seasonStart,
  seasonDays,
  onClick,
  title,
  isSmall,
}: {
  startISO: string;
  endISO: string;
  seasonStart: Date;
  seasonDays: number;
  onClick: () => void;
  title: string;
  isSmall?: boolean;
}) {
  const { offsetPct, widthPct } = positionInSeason(startISO, endISO, seasonStart, seasonDays, 0);
  return (
    <button
      type="button"
      onClick={onClick}
      className="absolute top-0 flex h-full cursor-pointer items-center justify-center overflow-hidden rounded-md border border-dashed border-[color:var(--color-border-strong)] bg-[color:var(--color-surface)] text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)] hover:border-[color:var(--color-text-strong)] transition-all z-10 opacity-70 hover:opacity-100 group"
      style={{
        left: `calc(${offsetPct}% + 4px)`,
        width: isSmall ? '28px' : `calc(${widthPct}% - 8px)`,
        minWidth: '28px',
      }}
      title={title}
    >
      <Plus className="h-4 w-4 transition-transform group-hover:scale-125" />
    </button>
  );
}
