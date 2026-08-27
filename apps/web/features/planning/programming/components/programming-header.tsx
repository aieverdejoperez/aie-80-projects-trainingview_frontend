'use client';

import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils/cn';
import { useState } from 'react';
// figma-frame: /season/[seasonSlug]/programming
// programming-view.tsx — visual PURO de la pantalla programming (Figma node 17183-36319).
//
// Recibe ProgrammingViewProps y emite eventos; NO importa store ni api/ (guard B8). El diseño
// es de dos columnas: grid de MES (cabeceras L M X J V S D + celdas de día con chips de
// sesión) a la izquierda + sidebar de DETALLE del día a la derecha (sesiones, KPIs, zonas,
// estado de forma, resumen de semana). Copy por useDict, tokens var(--*), primitivas
// canónicas. Geometría/colores fieles al frame (sidebar 380px, grid 6×7, chip icono+texto).

import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { Button, Heading, Icon, TabBar } from '@/shared/ui';
import type {
  ProgrammingDayCell,
  ProgrammingDayChip,
  ProgrammingViewTab,
} from './programming-view-props';

export function ProgrammingFilter({
  onFilterChange,
}: { onFilterChange?: (filter: string) => void }) {
  const [filter, setFilter] = useState('Todos');
  const [isOpen, setIsOpen] = useState(false);
  const options = ['Todos', 'Programadas', 'Planificadas', 'Realizadas'];

  return (
    <div className="flex items-center gap-3">
      <Button
        eventId="planning.calendar.toggle_sport_filter"
        variant="ghost"
        size="sm"
        className="text-[color:var(--color-text-faint)] hover:text-[color:var(--color-text-strong)]"
      >
        <Icon name="filter" size={16} />
      </Button>

      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button
            eventId="planning.calendar.toggle_sport_filter"
            variant="primary"
            size="sm"
            className="rounded-md px-3 py-1.5 text-xs font-semibold bg-[color:var(--color-text-strong)] text-[color:var(--color-bg)] hover:bg-[color:var(--color-text-strong)]/90 flex items-center gap-1.5"
          >
            {filter}
            <Icon name={isOpen ? 'chevron-up' : 'chevron-down'} size={14} />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-40 p-1.5 flex flex-col gap-0.5 rounded-lg" align="end">
          {options.map((opt) => (
            <button
              key={opt}
              onClick={() => {
                setFilter(opt);
                onFilterChange?.(opt);
                setIsOpen(false);
              }}
              className={cn(
                'text-sm font-semibold px-3 py-2 rounded-md text-left transition-colors',
                filter === opt
                  ? 'bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)]'
                  : 'text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)]',
              )}
            >
              {opt}
            </button>
          ))}
        </PopoverContent>
      </Popover>
    </div>
  );
}

export function DayBarsChart({
  weekDays,
  onPrevPeriod,
  onNextPeriod,
}: {
  weekDays?: ProgrammingDayCell[];
  onPrevPeriod?: () => void;
  onNextPeriod?: () => void;
}) {
  const BAR_MAX_PX = 32;
  const BAR_MIN_PX = 6;
  const BAR_EMPTY_PX = 3;
  const WEEKDAY_SHORT = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

  const perDay = (weekDays ?? []).map((d) => {
    const load = d.chips.reduce(
      (acc: number, c: ProgrammingDayChip) => acc + (c.durationMin || 0),
      0,
    );
    return { load, count: d.chips.length, isToday: d.isToday };
  });

  const weekMaxLoad = perDay.reduce((max, d) => Math.max(max, d.load), 0);

  return (
    <div className="flex items-center gap-3 shrink-0">
      {onPrevPeriod && (
        <button
          type="button"
          onClick={onPrevPeriod}
          title="Semana anterior"
          className="flex size-[30px] shrink-0 items-center justify-center rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] shadow-2xs transition-colors hover:bg-[color:var(--color-surface-muted)] cursor-pointer"
        >
          <Icon name="chevron" size={15} className="rotate-180" />
        </button>
      )}

      <div className="flex flex-col items-center gap-1">
        {/* Bars */}
        <div className="flex items-end gap-2 h-[34px]">
          {WEEKDAY_SHORT.map((label, i) => {
            const dayData = perDay[i] ?? { load: 0, count: 0, isToday: false };
            const hasLoad = dayData.load > 0 && weekMaxLoad > 0;
            const h = hasLoad
              ? Math.max(Math.round((dayData.load / weekMaxLoad) * BAR_MAX_PX), BAR_MIN_PX)
              : dayData.count > 0
                ? BAR_MIN_PX
                : BAR_EMPTY_PX;

            return (
              <div
                key={label}
                title={`${label}: ${dayData.load}`}
                className={cn(
                  'w-[18px] rounded-[3px] transition-all duration-300 origin-bottom',
                  dayData.isToday
                    ? 'bg-[color:var(--color-text-strong)]'
                    : hasLoad
                      ? 'bg-[color:var(--color-border)]'
                      : 'bg-[color:var(--color-border-soft)]',
                )}
                style={{ height: `${h}px` }}
              />
            );
          })}
        </div>
        {/* Labels */}
        <div className="flex gap-2">
          {WEEKDAY_SHORT.map((label, i) => {
            const dayData = perDay[i];
            return (
              <span
                key={label}
                className={cn(
                  'w-[18px] text-center text-3xs font-semibold',
                  dayData?.isToday
                    ? 'text-[color:var(--color-text-strong)] font-bold'
                    : 'text-[color:var(--color-text-muted)]',
                )}
              >
                {label}
              </span>
            );
          })}
        </div>
      </div>

      {onNextPeriod && (
        <button
          type="button"
          onClick={onNextPeriod}
          title="Semana siguiente"
          className="flex size-[30px] shrink-0 items-center justify-center rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] shadow-2xs transition-colors hover:bg-[color:var(--color-surface-muted)] cursor-pointer"
        >
          <Icon name="chevron" size={15} />
        </button>
      )}
    </div>
  );
}

export function ProgrammingHeader({
  dateRangeLabel,
  activeTab,
  periodLabel,
  onPrevPeriod,
  onNextPeriod,
  onChangeTab,
  onFilterChange,
  rightExtra,
  isSyncing,
  currentWeekDays,
  daySelectorSlot,
}: {
  dateRangeLabel: string;
  activeTab: ProgrammingViewTab;
  periodLabel: string;
  onPrevPeriod: () => void;
  onNextPeriod: () => void;
  onChangeTab: (tab: ProgrammingViewTab) => void;
  onFilterChange?: (filter: string) => void;
  isSyncing?: boolean;
  rightExtra?: React.ReactNode;
  currentWeekDays?: ProgrammingDayCell[];
  daySelectorSlot?: React.ReactNode;
}) {
  const t = useDict(PLANNING_DICTIONARIES).calendar;
  const tabLabel: Record<ProgrammingViewTab, string> = {
    schedule: t.tab_schedule,
    week: t.tab_week,
    month: t.tab_month,
    day: 'Día', // t.tab_day si estuviera en el diccionario
  };

  const [showSuccess, setShowSuccess] = useState(false);
  const [prevIsSyncing, setPrevIsSyncing] = useState(isSyncing);

  if (isSyncing !== prevIsSyncing) {
    if (prevIsSyncing && !isSyncing) {
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 2000);
    }
    setPrevIsSyncing(isSyncing);
  }

  return (
    <header className="relative flex flex-wrap items-center gap-x-4 gap-y-3 py-2 md:grid md:grid-cols-[1fr_auto_1fr] md:items-center">
      {/* Left side: Date range */}
      <div className="flex items-center gap-4 w-full md:w-auto md:justify-start min-w-0">
        {/* Rango de fechas */}
        {activeTab === 'day' && daySelectorSlot ? (
          <>
            <Heading
              level={1}
              className="text-xl font-extrabold text-[color:var(--color-text-strong)] whitespace-nowrap hidden md:block"
              size="xl"
            >
              {dateRangeLabel}
            </Heading>
            <div className="block md:hidden w-full">{daySelectorSlot}</div>
          </>
        ) : (
          <Heading
            level={1}
            className="text-xl font-extrabold text-[color:var(--color-text-strong)] whitespace-nowrap"
            size="xl"
          >
            {dateRangeLabel}
          </Heading>
        )}
      </div>

      {/* Pestañas de vista y Navegación — en el flujo mediante Grid de 3 columnas (1fr - auto - 1fr) */}
      <div className="flex w-full items-center justify-center gap-4 md:w-auto md:justify-center z-10 min-w-0">
        {/* Control de navegación */}
        <div className="inline-flex items-center rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-1 shrink-0">
          <Button
            eventId="planning.calendar.prev_calendar"
            variant="ghost"
            size="sm"
            onClick={onPrevPeriod}
            className="size-8 rounded-md p-0 flex items-center justify-center text-[color:var(--color-text-faint)] hover:text-[color:var(--color-text-strong)]"
          >
            <Icon name="chevron" size={16} className="rotate-180" />
          </Button>
          <div className="px-3 py-1 text-xs font-semibold text-[color:var(--color-text-strong)] min-w-[100px] text-center uppercase">
            {periodLabel}
          </div>
          <Button
            eventId="planning.calendar.next_calendar"
            variant="ghost"
            size="sm"
            onClick={onNextPeriod}
            className="size-8 rounded-md p-0 flex items-center justify-center text-[color:var(--color-text-faint)] hover:text-[color:var(--color-text-strong)]"
          >
            <Icon name="chevron" size={16} />
          </Button>
        </div>

        <TabBar
          id="programming"
          ariaLabel={t.view_tabs_label}
          eventId="planning.calendar.tab.select"
          value={activeTab}
          onChange={onChangeTab}
          tabs={VIEW_TABS.map((tab) => ({ key: tab, label: tabLabel[tab] }))}
        />
      </div>

      {/* Right side action (filter, etc) */}
      <div className="flex flex-wrap items-center gap-2 w-full justify-center md:gap-3 md:w-auto md:justify-end min-w-0">
        <ProgrammingFilter onFilterChange={onFilterChange} />
        <div className="flex items-center justify-center w-[20px] h-[20px] mx-1 transition-opacity duration-300">
          {isSyncing && (
            <Icon
              name="loader"
              size={16}
              className="text-[color:var(--color-primary)] animate-spin"
            />
          )}
          {!isSyncing && showSuccess && (
            <Icon name="check-circle" size={16} className="text-[color:var(--color-success)]" />
          )}
        </div>
        {rightExtra}
      </div>
    </header>
  );
}

// ── Grid de mes ───────────────────────────────────────────────────────────────

export const VIEW_TABS: ProgrammingViewTab[] = ['month', 'week', 'day'];
