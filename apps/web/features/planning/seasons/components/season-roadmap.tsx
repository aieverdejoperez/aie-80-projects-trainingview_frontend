'use client';

import {
  addDays,
  differenceInDays,
  format,
  max as maxDate,
  min as minDate,
  parseISO,
} from 'date-fns';
import { es } from 'date-fns/locale';
import { CalendarRange } from 'lucide-react';
import { useMemo } from 'react';
import type {
  MesoType,
  MesocycleCreator as Mesocycle,
  MicroFocus,
  MicrocycleCreator as Microcycle,
} from '../api/contracts/planning-creator.contract';
import {
  macroColor as macroPaletteColor,
  mesoColor as mesoPaletteColor,
  microColor as microPaletteColor,
} from '../lib/planning-colors';
import { usePlanningCreatorStore } from '../store';
import { PanelDragHandle } from './reorderable-panel';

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

export function SeasonRoadmap() {
  const planning = usePlanningCreatorStore((s) => s.active);

  const { seasonStart, seasonEnd } = useMemo(() => {
    const planningStart = parseISO(planning.start_date);
    if (planning.macrocycles.length === 0) {
      return { seasonStart: planningStart, seasonEnd: addDays(planningStart, 365) };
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
    return { seasonStart: minDate(allStarts), seasonEnd: maxDate(allEnds) };
  }, [planning.start_date, planning.macrocycles]);

  const seasonDays = Math.max(1, differenceInDays(seasonEnd, seasonStart));
  const totalWeeks = Math.ceil(seasonDays / 7);

  const monthBands = useMemo(
    () => buildMonthBands(seasonStart, seasonEnd, seasonDays),
    [seasonStart, seasonEnd, seasonDays],
  );

  const weekMarkers = useMemo(
    () => buildWeekMarkers(seasonDays, totalWeeks),
    [seasonDays, totalWeeks],
  );

  const allMesos = useMemo(
    () =>
      planning.macrocycles.flatMap((macro, macroIdx) =>
        macro.mesocycles.map((meso, mesoIdx) => ({ macro, meso, macroIdx, mesoIdx })),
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

  const currentWeekInSeason = useMemo(() => {
    const today = new Date();
    if (today < seasonStart || today > seasonEnd) return null;
    return Math.floor(differenceInDays(today, seasonStart) / 7) + 1;
  }, [seasonStart, seasonEnd]);

  return (
    <div className="tv-fade-up space-y-2">
      <header className="flex items-center gap-2">
        <PanelDragHandle />
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[color:var(--color-primary-soft)] text-[color:var(--color-primary)]">
          <CalendarRange className="h-4 w-4" />
        </span>
        <h3 className="text-[13px] font-semibold text-[color:var(--color-text-strong)]">
          Línea temporal
        </h3>
      </header>

      <div className="overflow-x-auto">
        <div className="min-w-[560px]">
          {/* ── MACROCICLOS ── */}
          <SectionLabel>Macrociclos</SectionLabel>
          <div className="relative h-10 w-full">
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
          </div>

          {/* ── MESOCICLOS ── */}
          <SectionLabel>Mesociclos</SectionLabel>
          <div className="relative h-8 w-full">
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
          </div>

          {/* ── MICROCICLOS ── */}
          <SectionLabel>Microciclos</SectionLabel>
          <div className="relative h-7 w-full">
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
          </div>

          {/* ── SEMANAS ── */}
          <div className="relative mt-1 h-5 w-full">
            {weekMarkers.map((w) => (
              <div
                key={w.weekNumber}
                className="absolute top-0 flex h-full items-center justify-center"
                style={{ left: `${w.offsetPct}%`, width: `${w.widthPct}%` }}
              >
                {currentWeekInSeason === w.weekNumber ? (
                  <span className="flex h-4 min-w-[14px] items-center justify-center rounded-full bg-[color:var(--color-text-strong)] px-0.5 text-[8px] font-bold text-[color:var(--color-surface)]">
                    {w.weekNumber}
                  </span>
                ) : (
                  <span className="text-[8px] leading-none text-[color:var(--color-text-faint)]">
                    {w.weekNumber}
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
                <span className="truncate border-l border-[color:var(--color-border)] pl-1 text-[9px] font-semibold uppercase tracking-widest text-[color:var(--color-text-faint)]">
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

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-2.5 mb-0.5 text-[9px] font-bold uppercase tracking-[0.1em] text-[color:var(--color-text-faint)]">
      {children}
    </p>
  );
}

function EmptyHint({ text }: { text: string }) {
  return (
    <span className="absolute inset-0 flex items-center justify-center px-2 text-[10px] italic text-[color:var(--color-text-faint)]">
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
  const weekStart = Math.floor(differenceInDays(parseISO(macro.start_date), seasonStart) / 7) + 1;
  const weekEnd = Math.max(
    weekStart,
    Math.round(differenceInDays(parseISO(macro.end_date), seasonStart) / 7),
  );

  return (
    <button
      type="button"
      onClick={() => selectMacro(macro.id)}
      className={`tv-bar-grow group absolute top-0 flex h-full min-w-[24px] cursor-pointer flex-col items-start justify-center overflow-hidden rounded-md px-2.5 text-left shadow-[var(--shadow-sm)] transition-shadow duration-150 hover:shadow-[var(--shadow-md)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]${isSelected ? ' ring-2 ring-[color:var(--color-surface)] ring-offset-1' : ''}`}
      style={{
        left: `calc(${offsetPct}% + 1px)`,
        width: `calc(${widthPct}% - 2px)`,
        backgroundColor: macroPaletteColor(macroIdx),
        animationDelay: `${delay}ms`,
      }}
      title={`${macro.name} · Sem ${weekStart}–${weekEnd}`}
      aria-pressed={isSelected}
    >
      <span className="w-full truncate text-[11px] font-semibold leading-tight text-white">
        {macro.name}
      </span>
      <span className="text-[9px] font-medium leading-tight text-white/70">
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

  return (
    <button
      type="button"
      onClick={() => selectMeso(macroId, meso.id)}
      className={`tv-bar-grow group absolute top-0 flex h-full min-w-[14px] cursor-pointer items-center justify-center overflow-hidden rounded-sm px-1.5 text-center text-[10px] font-semibold text-white shadow-[var(--shadow-sm)] transition-transform duration-150 hover:scale-y-[1.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]${isSelected ? ' ring-2 ring-[color:var(--color-surface)] ring-offset-1' : ''}`}
      style={{
        left: `calc(${offsetPct}% + 1px)`,
        width: `calc(${widthPct}% - 2px)`,
        backgroundColor: mesoPaletteColor(macroIdx, mesoIdx),
        animationDelay: `${delay}ms`,
      }}
      title={`${meso.name} · ${MESO_TYPE_LABEL[meso.type]}`}
      aria-pressed={isSelected}
    >
      <span className="truncate">{MESO_TYPE_LABEL[meso.type]}</span>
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
      className={`tv-bar-grow group absolute top-0 flex h-full min-w-[8px] cursor-pointer items-center justify-center overflow-hidden rounded-[2px] text-[9px] font-bold shadow-[var(--shadow-sm)] transition-transform duration-150 hover:scale-y-[1.12] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]`}
      style={{
        left: `calc(${offsetPct}% + 1px)`,
        width: `calc(${widthPct}% - 2px)`,
        backgroundColor: isSelected ? normalFg : normalBg,
        color: isSelected ? 'white' : normalFg,
        animationDelay: `${delay}ms`,
        ...(isSelected ? { boxShadow: `0 0 0 1.5px ${normalFg}` } : {}),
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
    clampPct((Math.max(1, differenceInDays(end, start)) / seasonDays) * 100),
  );
  return { offsetPct, widthPct };
}

function clampPct(p: number): number {
  if (Number.isNaN(p) || !Number.isFinite(p)) return 0;
  return Math.min(100, Math.max(0, p));
}

type WeekMarker = { weekNumber: number; offsetPct: number; widthPct: number };

function buildWeekMarkers(seasonDays: number, totalWeeks: number): WeekMarker[] {
  const markers: WeekMarker[] = [];
  const weekWidthPct = (7 / seasonDays) * 100;
  for (let w = 1; w <= totalWeeks; w++) {
    const offsetDays = (w - 1) * 7;
    if (offsetDays >= seasonDays) break;
    markers.push({
      weekNumber: w,
      offsetPct: clampPct((offsetDays / seasonDays) * 100),
      widthPct: Math.min(weekWidthPct, 100 - clampPct((offsetDays / seasonDays) * 100)),
    });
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
