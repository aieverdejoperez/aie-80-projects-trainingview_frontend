'use client';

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

const LABEL_COL = 'w-[80px] shrink-0';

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

  const seasonSpan = useMemo(() => {
    const months = differenceInCalendarMonths(seasonEnd, seasonStart) + 1;
    const years = Math.floor(months / 12);
    const remMonths = months % 12;
    if (years === 0) return `${months} ${months === 1 ? 'mes' : 'meses'}`;
    if (remMonths === 0) return `${years} ${years === 1 ? 'año' : 'años'}`;
    return `${years} ${years === 1 ? 'año' : 'años'} ${remMonths} ${remMonths === 1 ? 'mes' : 'meses'}`;
  }, [seasonStart, seasonEnd]);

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

  return (
    <div className="tv-fade-up space-y-3">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <PanelDragHandle />
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[color:var(--color-primary-soft)] text-[color:var(--color-primary)]">
            <CalendarRange className="h-4 w-4" />
          </span>
          <h3 className="text-[13px] font-semibold text-[color:var(--color-text-strong)]">
            Línea temporal de la temporada
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-medium border border-[color:var(--color-border)] text-[color:var(--color-text-muted)]">
            {seasonSpan}
          </span>
          <span className="inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-medium bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)]">
            {format(seasonStart, 'd MMM yyyy', { locale: es })} →{' '}
            {format(seasonEnd, 'd MMM yyyy', { locale: es })}
          </span>
        </div>
      </header>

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
        <div className="flex items-center">
          <span
            className={`${LABEL_COL} pr-3 text-right text-[10px] font-semibold uppercase tracking-[0.06em] text-[color:var(--color-text-muted)]`}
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

function Row({
  label,
  height,
  children,
}: { label: string; height: number; children: React.ReactNode }) {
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

const SELECTED_RING = 'outline outline-2 outline-offset-2 outline-[color:var(--color-primary)]';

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
  );

  return (
    <button
      type="button"
      onClick={() => selectMacro(macro.id)}
      className={`tv-bar-grow group absolute top-0 flex h-full min-w-[24px] cursor-pointer items-center justify-center overflow-hidden rounded-md px-2 text-center text-[11px] font-semibold text-white shadow-[var(--shadow-sm)] transition-shadow duration-150 hover:shadow-[var(--shadow-md)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)] ${isSelected ? SELECTED_RING : ''}`}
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
    0.5,
  );

  return (
    <button
      type="button"
      onClick={() => selectMeso(macroId, meso.id)}
      className={`tv-bar-grow group absolute top-0 flex h-full min-w-[18px] cursor-pointer items-center justify-center overflow-hidden rounded-sm px-1.5 text-center text-[10px] font-semibold text-white shadow-[var(--shadow-sm)] transition-transform duration-150 hover:scale-y-[1.08] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)] ${isSelected ? SELECTED_RING : ''}`}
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
    0.3,
  );
  const sessionCount = micro.days.reduce((acc, d) => acc + d.sessions.length, 0);

  return (
    <button
      type="button"
      onClick={() => selectMicro(macroId, mesoId, isSelected ? null : micro.id)}
      className={`tv-bar-grow group absolute top-0 h-full min-w-[8px] cursor-pointer overflow-hidden rounded-[2px] shadow-[var(--shadow-sm)] transition-transform duration-150 hover:scale-y-[1.15] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)] ${isSelected ? SELECTED_RING : ''}`}
      style={{
        left: `${offsetPct}%`,
        width: `${widthPct}%`,
        backgroundColor: microPaletteColor(macroIdx, mesoIdx, microIdx),
        animationDelay: `${delay}ms`,
      }}
      title={`${micro.name} · ${MICRO_FOCUS_LABEL[micro.focus]}${sessionCount > 0 ? ` · ${sessionCount} sesiones` : ''}`}
      aria-label={`Microciclo ${micro.name}, ${MICRO_FOCUS_LABEL[micro.focus]}, ${sessionCount} sesiones`}
      aria-pressed={isSelected}
    />
  );
}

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

type MonthMarker = { label: string; offsetPct: number; isYearStart: boolean };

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
      markers.push({ label, offsetPct: clampPct((offsetDays / totalDays) * 100), isYearStart });
    }
    cursor.setMonth(cursor.getMonth() + 1);
    monthIdx += 1;
  }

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
