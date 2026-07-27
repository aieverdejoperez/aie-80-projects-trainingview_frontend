'use client';

import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils/cn';
import { useState } from 'react';
import { ActivityVisibilityControl } from './activity-visibility-control';
// figma-frame: /season/[seasonSlug]/calendar
// calendar-view.tsx — visual PURO de la pantalla calendar (Figma node 17183-36319).
//
// Recibe CalendarViewProps y emite eventos; NO importa store ni api/ (guard B8). El diseño
// es de dos columnas: grid de MES (cabeceras L M X J V S D + celdas de día con chips de
// sesión) a la izquierda + sidebar de DETALLE del día a la derecha (sesiones, KPIs, zonas,
// estado de forma, resumen de semana). Copy por useDict, tokens var(--*), primitivas
// canónicas. Geometría/colores fieles al frame (sidebar 380px, grid 6×7, chip icono+texto).

import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { Button, Card, Heading, Icon, Pill, SportGlyph, Text } from '@/shared/ui';
import { getChipStyle } from './calendar-view-props';
import type {
  CalendarDayCell,
  CalendarDayChip,
  CalendarDayDetailVM,
  CalendarDaySessionVM,
  CalendarLoadLevel,
  CalendarSeasonSummaryVM,
  CalendarViewProps,
  CalendarViewTab,
} from './calendar-view-props';

const LOAD_TONE: Record<CalendarLoadLevel, 'danger' | 'primary' | 'neutral'> = {
  alta: 'danger',
  media: 'primary',
  baja: 'neutral',
};

export function CalendarView(props: CalendarViewProps) {
  const {
    dateRangeLabel,
    activeTab,
    monthGrid,
    dayDetail,
    dayLoading,
    apiSync,
    apiEventCount,
    seasonSummary,
    onChangeTab,
    onSelectDay,
    onOpenSession,
    onExpandDay,
    onCreate,
    onFilterChange,
    onMoveEvent,
    onSelectActivity,
    selectedActivityId,
    activityVisibility,
    activityVisibilityLoading,
    activityVisibilityChanging,
    activityVisibilityError,
    onChangeActivityVisibility,
  } = props;

  const t = useDict(PLANNING_DICTIONARIES).calendar;

  return (
    <div
      data-page-id="PAGE-R011.C001-Calendar"
      data-figma-frame="17183-36319"
      className="-mx-4 -my-5 flex min-h-screen flex-col gap-6 bg-[color:var(--color-bg)] px-4 py-5 lg:-mx-6 lg:px-6"
    >
      <CalendarHeader
        dateRangeLabel={dateRangeLabel}
        activeTab={activeTab}
        periodLabel={props.periodLabel}
        onPrevPeriod={props.onPrevPeriod}
        onNextPeriod={props.onNextPeriod}
        onChangeTab={onChangeTab}
        onFilterChange={onFilterChange}
      />

      {apiSync === 'error' ? (
        <div className="rounded-[var(--radius-lg)] border border-dashed border-[color:var(--color-danger)] bg-[color:var(--color-danger-soft)]/40 px-6 py-16 text-center text-xs text-[color:var(--color-danger-strong)]">
          {t.sync_error}
        </div>
      ) : (
        <div className="flex flex-col gap-6 w-full">
          {/* Barra de Resumen de Temporada */}
          <SeasonSummaryBar seasonSummary={seasonSummary} />

          {/* Layout de dos columnas: MonthGrid a la izquierda, DayDetail a la derecha */}
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6 items-start w-full">
            {/* Columna izquierda: Grid de mes */}
            <div className="flex flex-col gap-6 w-full">
              {apiSync === 'loading' ? (
                <div className="px-6 py-24 text-center text-xs text-[color:var(--color-text-muted)] bg-[color:var(--color-surface)] rounded-xl border border-[color:var(--color-card-border)]">
                  {t.sync_loading}
                </div>
              ) : (
                <MonthGrid
                  grid={monthGrid}
                  dayDetail={dayDetail}
                  onSelectDay={onSelectDay}
                  onExpandDay={onExpandDay}
                  onCreate={onCreate}
                  onOpenSession={onOpenSession}
                  onMoveEvent={onMoveEvent}
                  onSelectActivity={onSelectActivity}
                />
              )}
            </div>

            {/* Columna derecha: Sidebar de detalle del día */}
            <div className="flex flex-col gap-4 w-full">
              <DayDetail detail={dayDetail} loading={dayLoading} onOpenSession={onOpenSession} />
              {selectedActivityId && onChangeActivityVisibility ? (
                <ActivityVisibilityControl
                  visibility={activityVisibility}
                  loading={activityVisibilityLoading ?? false}
                  changing={activityVisibilityChanging ?? false}
                  error={activityVisibilityError ?? false}
                  labels={{
                    inherit: t.visibility_inherit,
                    public: t.visibility_public,
                    private: t.visibility_private,
                    loading: t.visibility_loading,
                    saving: t.visibility_saving,
                    error: t.visibility_error,
                    label: t.visibility_activity_label,
                    origin: {
                      activity: t.visibility_origin_activity,
                      planification: t.visibility_origin_planification,
                      season: t.visibility_origin_season,
                      safe_default: t.visibility_origin_safe_default,
                    },
                    safeDefault: t.visibility_safe_default,
                  }}
                  onChange={onChangeActivityVisibility}
                />
              ) : null}
              <div className="text-right px-1">
                <ApiSyncHint apiSync={apiSync} apiEventCount={apiEventCount} />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Cabecera ────────────────────────────────────────────────────────────────────

export const VIEW_TABS: CalendarViewTab[] = ['schedule', 'week', 'month'];

export function CalendarHeader({
  dateRangeLabel,
  activeTab,
  periodLabel,
  onPrevPeriod,
  onNextPeriod,
  onChangeTab,
  onFilterChange,
}: {
  dateRangeLabel: string;
  activeTab: CalendarViewTab;
  periodLabel: string;
  onPrevPeriod: () => void;
  onNextPeriod: () => void;
  onChangeTab: (tab: CalendarViewTab) => void;
  onFilterChange?: (filter: string) => void;
}) {
  const t = useDict(PLANNING_DICTIONARIES).calendar;
  const tabLabel: Record<CalendarViewTab, string> = {
    schedule: t.tab_schedule,
    week: t.tab_week,
    month: t.tab_month,
  };

  return (
    <header className="relative flex flex-wrap items-center justify-between gap-4 py-2">
      {/* Left side: Navigation buttons + Date range */}
      <div className="flex items-center gap-4 w-full md:w-auto">
        {/* Control de navegación */}
        <div className="inline-flex items-center rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-1">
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

        {/* Rango de fechas */}
        <Heading
          level={1}
          className="text-xl font-extrabold text-[color:var(--color-text-strong)]"
          size="xl"
        >
          {dateRangeLabel}
        </Heading>
      </div>

      {/* Right side action (filter, etc). On desktop it balances the flex-between. */}
      <div className="flex w-full justify-center md:w-[120px] md:justify-end">
        <CalendarFilter onFilterChange={onFilterChange} />
      </div>
      {/* Center Tabs */}
      <div className="flex w-full justify-center md:absolute md:left-1/2 md:top-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:w-auto">
        <div
          className="inline-flex items-center gap-1 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-1"
          role="tablist"
          aria-label={t.view_tabs_label}
        >
          {VIEW_TABS.map((tab) => {
            const active = tab === activeTab;
            return (
              <Button
                key={tab}
                eventId="planning.calendar.change_tab"
                eventProps={{ tab }}
                variant="ghost"
                size="sm"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeTab(tab)}
                className={
                  active
                    ? 'gap-1.5 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)] font-semibold text-xs py-1.5 px-3'
                    : 'gap-1.5 rounded-md text-[color:var(--color-text-faint)] text-xs py-1.5 px-3 hover:text-[color:var(--color-text-strong)]'
                }
              >
                <Icon name={TAB_ICON[tab]} size={14} />
                {tabLabel[tab]}
              </Button>
            );
          })}
        </div>
      </div>
    </header>
  );
}

const TAB_ICON: Record<CalendarViewTab, string> = {
  schedule: 'sliders',
  week: 'columns',
  month: 'calendar-check',
};

// ── Resumen de temporada ─────────────────────────────────────────────────────────

function getSportName(sport: string | null): string {
  if (!sport) return '';
  const names: Record<string, string> = {
    running: 'Running',
    cycling: 'Ciclismo',
    swimming: 'Natación',
    strength: 'Fuerza',
    trail: 'Trail',
    triathlon: 'Triatlón',
    yoga: 'Yoga',
    climbing: 'Escalada',
  };
  return names[sport] || sport;
}

function SeasonSummaryBar({ seasonSummary }: { seasonSummary: CalendarSeasonSummaryVM }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr_auto] items-center gap-6 p-4 px-5 rounded-xl border border-[color:var(--color-card-border)] bg-[color:var(--color-surface)] shadow-sm w-full">
      {/* Column 1: Title (Left) */}
      <div className="flex flex-col gap-0.5 justify-center">
        <span className="text-base font-bold text-[color:var(--color-text-strong)] leading-tight">
          Resumen de temporada
        </span>
        <span className="text-2xs font-semibold text-slate-400">
          {seasonSummary.totalSessions > 0
            ? '4 semanas · bloque de carga'
            : 'Sin sesiones en este periodo'}
        </span>
      </div>

      {/* Column 2: Metrics (Center) */}
      <div className="flex items-center justify-between gap-6 xl:gap-12 max-w-2xl w-full lg:px-4">
        <div className="flex flex-col justify-center">
          <span className="text-3xs font-bold text-slate-400 uppercase tracking-wider leading-none">
            Volumen
          </span>
          <span className="text-lg font-extrabold text-[color:var(--color-text-strong)] mt-1.5 leading-none">
            {seasonSummary.volumeHours}h {seasonSummary.volumeMinutes}m
          </span>
        </div>
        <div className="flex flex-col justify-center">
          <span className="text-3xs font-bold text-slate-400 uppercase tracking-wider leading-none">
            Distancia
          </span>
          <span className="text-lg font-extrabold text-[color:var(--color-text-strong)] mt-1.5 leading-none">
            {seasonSummary.totalDistanceKm.toLocaleString('es-ES')} km
          </span>
        </div>
        <div className="flex flex-col justify-center">
          <span className="text-3xs font-bold text-slate-400 uppercase tracking-wider leading-none">
            Sesiones
          </span>
          <span className="text-lg font-extrabold text-[color:var(--color-text-strong)] mt-1.5 leading-none">
            {seasonSummary.totalSessions}
          </span>
        </div>
        <div className="flex flex-col justify-center">
          <span className="text-3xs font-bold text-slate-400 uppercase tracking-wider leading-none">
            Carga Media
          </span>
          <span className="text-lg font-extrabold text-[color:var(--color-text-strong)] mt-1.5 leading-none">
            {seasonSummary.averageLoad}
          </span>
        </div>
      </div>

      {/* Column 3: Sport Distribution (Right) */}
      <div className="flex flex-col justify-center gap-1.5">
        <span className="text-3xs font-bold text-slate-400 uppercase tracking-wider leading-none">
          Distribución por deporte
        </span>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-2xs font-semibold text-[color:var(--color-text-strong)]">
          {seasonSummary.sports.map(({ sport, percent }) => (
            <span key={sport} className="flex items-center gap-1.5">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: `var(--color-sport-${sport})` }}
              />
              <span className="capitalize">{getSportName(sport)}</span>
              <span className="text-slate-400 font-medium">{Math.round(percent)}%</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Grid de mes ───────────────────────────────────────────────────────────────

function MonthGrid({
  grid,
  dayDetail,
  onSelectDay,
  onExpandDay,
  onCreate,
  onOpenSession,
  onMoveEvent,
  onSelectActivity,
}: {
  grid: CalendarViewProps['monthGrid'];
  dayDetail: CalendarViewProps['dayDetail'];
  onSelectDay: (dateISO: string) => void;
  onExpandDay: (dateISO: string) => void;
  onCreate: (dateISO?: string) => void;
  onOpenSession: (sessionId: string) => void;
  onMoveEvent?: (eventId: string, targetDateISO: string) => void;
  onSelectActivity?: (activityId: string) => void;
}) {
  return (
    <div className="flex flex-col w-full gap-4">
      {/* Cabecera de días de la semana */}
      <div className="grid grid-cols-7 gap-4 px-1">
        {grid.weekdayLabels.map((label, i) => (
          <Text
            key={`${label}-${i}`}
            tone="faint"
            className="text-center text-xs font-bold uppercase tracking-wider text-[color:var(--color-text-faint)]"
          >
            {label}
          </Text>
        ))}
      </div>

      {/* Grid de días (6 semanas) */}
      <div className="grid grid-cols-7 gap-4">
        {grid.weeks.flatMap((week) =>
          week.map((cell) => (
            <DayCell
              key={cell.dateISO}
              cell={cell}
              dayDetail={dayDetail}
              onSelectDay={onSelectDay}
              onExpandDay={onExpandDay}
              onCreate={onCreate}
              onOpenSession={onOpenSession}
              onMoveEvent={onMoveEvent}
              onSelectActivity={onSelectActivity}
            />
          )),
        )}
      </div>
    </div>
  );
}

function DayCell({
  cell,
  dayDetail,
  onSelectDay,
  onExpandDay,
  onCreate,
  onOpenSession,
  onMoveEvent,
  onSelectActivity,
}: {
  cell: CalendarDayCell;
  dayDetail: CalendarDayDetailVM | null;
  onSelectDay: (dateISO: string) => void;
  onExpandDay: (dateISO: string) => void;
  onCreate: (dateISO?: string) => void;
  onOpenSession: (sessionId: string) => void;
  onMoveEvent?: (eventId: string, targetDateISO: string) => void;
  onSelectActivity?: (activityId: string) => void;
}) {
  const isMuted = !cell.inCurrentMonth;
  const isSelected = cell.isSelected;
  const [isDragOver, setIsDragOver] = useState(false);

  // We simply render the chips from cell.chips (or we could render dayDetail.sessions if we wanted more details,
  // but to match Figma, the chips look exactly the same whether selected or not).
  // In fact, the detailed info goes into the DayDetail sidebar.
  // So we just render cell.chips.
  const chipsToRender = cell.chips;

  return (
    <div
      data-component-id="CMP-R011.C001-CAL-DayCell"
      data-selected={isSelected}
      className={cn(
        'flex flex-col gap-1.5 min-h-[90px] transition-all duration-200 group bg-[color:var(--color-surface)] border rounded-[14px] p-3 shadow-xs',
        isSelected
          ? 'border-[color:var(--color-surface-inverse)] border-2 shadow-sm'
          : 'border-[color:var(--color-card-border)]/50',
        isMuted ? 'opacity-40 grayscale-[0.2]' : 'opacity-100',
        isDragOver &&
          'bg-[color:var(--color-surface-muted)]/80 border-[color:var(--color-surface-inverse)] border-dashed shadow-xs',
      )}
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
      }}
      onDragEnter={() => setIsDragOver(true)}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOver(false);
        const eventId = e.dataTransfer.getData('text/plain');
        if (eventId) {
          onMoveEvent?.(eventId, cell.dateISO);
        }
      }}
    >
      {/* Cabecera del día (Número) */}
      <div className="flex items-center mb-0.5 px-0.5 pt-0.5">
        <button
          type="button"
          onClick={() => onSelectDay(cell.dateISO)}
          className={cn(
            'flex size-7 items-center justify-center rounded-full text-sm font-black transition-all focus:outline-none',
            cell.isToday
              ? 'bg-[color:var(--color-primary)] text-[color:var(--color-text-strong)] shadow-xs'
              : isSelected
                ? 'bg-[color:var(--color-surface-muted)] border border-[color:var(--color-card-border)] text-[color:var(--color-text-strong)] shadow-2xs'
                : 'text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)]',
          )}
        >
          {cell.dayNumber}
        </button>
      </div>

      {/* Lista de chips de sesión */}
      <div className="flex flex-col gap-1.5 px-0.5">
        {chipsToRender.map((chip) => (
          <SessionChip
            key={chip.eventId}
            chip={chip}
            isSelected={isSelected}
            dayDetail={dayDetail}
            onClick={() => {
              onSelectDay(cell.dateISO);
              if (chip.sourceModule === 'TrainingSession' && chip.eventType === 'ActivityScheduled')
                onSelectActivity?.(chip.activityId ?? chip.eventId);
            }}
            onOpenSession={onOpenSession}
            onSelectActivity={onSelectActivity}
          />
        ))}
        {cell.overflowCount > 0 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelectDay(cell.dateISO);
            }}
            className="flex items-center justify-between gap-1.5 w-full rounded-full py-1 pl-2 pr-0.5 text-xs font-bold text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)] transition-colors group/overflow mt-0.5"
            title={`Ver las ${cell.chips.length + cell.overflowCount} sesiones del día`}
          >
            <span className="truncate">+ {cell.overflowCount} {cell.overflowCount === 1 ? 'sesión' : 'sesiones'}</span>
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-surface-inverse)] text-white shadow-xs transition-transform group-hover/overflow:translate-x-0.5">
              <svg width="6" height="10" viewBox="0 0 6 10" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M1 9L5 5L1 1" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </span>
          </button>
        )}
      </div>

      {/* Botón "+" para añadir sesión (Figma 17152:25441 - SVG vectorial exacto con gris más visible) */}
      <button
        type="button"
        onClick={() => onCreate(cell.dateISO)}
        className="mt-auto flex h-[29px] w-full items-center justify-center rounded-[7.5px] border-[1.5px] border-dashed border-[color:var(--color-border)] text-[color:var(--color-text-muted)] hover:border-[color:var(--color-surface-inverse)] hover:text-[color:var(--color-surface-inverse)] focus:outline-none transition-all duration-150"
      >
        <svg width="9" height="9" viewBox="0 0 8 8" fill="none" xmlns="http://www.w3.org/2000/svg" className="shrink-0">
          <path d="M3.365 7.215V4.185H0.335V3.03H3.365V0H4.535V3.03H7.565V4.185H4.535V7.215H3.365Z" fill="currentColor"/>
        </svg>
      </button>
    </div>
  );
}

function SessionChip({
  chip,
  isSelected,
  dayDetail,
  onClick,
  onOpenSession,
  onSelectActivity,
}: {
  chip: CalendarDayChip;
  isSelected?: boolean;
  dayDetail?: CalendarDayDetailVM | null;
  onClick: () => void;
  onOpenSession: (sessionId: string) => void;
  onSelectActivity?: (activityId: string) => void;
}) {
  const t = useDict(PLANNING_DICTIONARIES).calendar;
  const isSport = chip.sport !== null;
  const styles = getChipStyle(chip);

  if (isSport) {
    if (isSelected && dayDetail && dayDetail.zones.some((z) => z.minutes > 0)) {
      const isCompleted = chip.status === 'completed';
      const isDraft = chip.status === 'draft';
      const sportColor = `var(--color-sport-${chip.sport})`;

      return (
        <div
          className="w-full overflow-hidden rounded-xl border border-[color:var(--color-card-border)] bg-[color:var(--color-surface)] shadow-xs cursor-grab active:cursor-grabbing"
          draggable={true}
          onDragStart={(e) => {
            e.dataTransfer.setData('text/plain', chip.eventId);
            e.dataTransfer.effectAllowed = 'move';
          }}
        >
          {/* Header of the expanded chip */}
          <button
            type="button"
            onClick={onClick}
            onDoubleClick={(e) => {
              e.stopPropagation();
              onOpenSession?.(chip.eventId);
            }}
            className={cn(
              'w-full text-left px-2.5 py-2 flex items-center gap-2.5 focus:outline-none hover:opacity-90 transition-opacity',
              isCompleted
                ? 'bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] border-b border-2'
                : isDraft
                  ? 'border-b border-dashed'
                  : 'text-white',
            )}
            style={{
              backgroundColor: isDraft
                ? `color-mix(in oklch, ${sportColor} 10%, transparent)`
                : isCompleted
                  ? undefined
                  : sportColor,
              borderColor: isCompleted || isDraft ? sportColor : undefined,
              color: isCompleted
                ? 'var(--color-text-strong)'
                : isDraft
                  ? sportColor
                  : undefined,
            }}
          >
            {isCompleted ? (
              <div
                className="flex size-6 shrink-0 items-center justify-center rounded-md shadow-2xs"
                style={{ backgroundColor: sportColor }}
              >
                <SportGlyph name={chip.sport!} size={15} className="text-white" />
              </div>
            ) : (
              <SportGlyph
                name={chip.sport!}
                size={24}
                className={cn('shrink-0', !isDraft && 'text-white')}
                style={isDraft ? { color: sportColor } : undefined}
              />
            )}
            <span
              className={cn(
                'text-xs font-semibold leading-none truncate',
                isCompleted ? 'text-[color:var(--color-text-strong)]' : !isDraft ? 'text-white' : '',
              )}
              style={isDraft ? { color: sportColor } : undefined}
            >
              {chip.primaryLabel}
            </span>
          </button>

          {/* Zones Table (white body) */}
          <div className="flex flex-col gap-1 p-2 text-3xs text-[color:var(--color-text-strong)] bg-[color:var(--color-surface)]">
            {/* Header Row */}
            <div className="flex items-center justify-between font-bold text-[color:var(--color-text-faint)] px-1 uppercase tracking-wider mb-1">
              <span>{t.table_zone}</span>
              <span>{t.table_time}</span>
              <span>{t.table_distance}</span>
            </div>

            {/* Data Rows */}
            {dayDetail.zones.map((zone) => {
              if (zone.minutes === 0) return null;
              return (
                <div
                  key={zone.label}
                  className="flex items-center justify-between py-0.5 px-1 font-semibold"
                >
                  {/* Column 1: Zone badge */}
                  <span className="flex-1 flex items-center">
                    <span
                      className="inline-flex items-center justify-center px-1.5 py-0.5 rounded-xs font-bold text-slate-900 text-3xs leading-none"
                      style={{ backgroundColor: `var(${zone.colorVar})` }}
                    >
                      {zone.label}
                    </span>
                  </span>

                  {/* Column 2: Time */}
                  <span className="flex-1 text-left pl-2 font-medium">{zone.minutes}'</span>

                  {/* Column 3: Distance */}
                  <span className="flex-1 text-right font-medium text-[color:var(--color-text-muted)]">
                    {zone.distanceKm !== undefined && zone.distanceKm > 0
                      ? `${zone.distanceKm.toLocaleString('es-ES')} km`
                      : '—'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    return (
      <button
        type="button"
        onClick={onClick}
        onDoubleClick={(e) => {
          e.stopPropagation();
          onOpenSession?.(chip.eventId);
        }}
        draggable={true}
        onDragStart={(e) => {
          e.dataTransfer.setData('text/plain', chip.eventId);
          e.dataTransfer.effectAllowed = 'move';
        }}
        className={cn(styles.className, 'cursor-grab active:cursor-grabbing')}
        style={styles.style}
      >
        {styles.useTileBadge ? (
          <div
            className="flex size-6 shrink-0 items-center justify-center rounded-md shadow-2xs"
            style={{ backgroundColor: styles.tileBg }}
          >
            <SportGlyph name={chip.sport!} size={15} className="text-white" />
          </div>
        ) : (
          <SportGlyph
            name={chip.sport!}
            size={24}
            className={cn('shrink-0 mt-0.5 self-start', styles.iconClassName)}
            style={styles.iconStyle}
          />
        )}
        <div className="flex flex-col min-w-0 flex-1">
          <span
            className={cn('capitalize truncate font-semibold leading-tight', styles.titleClassName)}
            style={styles.titleStyle}
          >
            {chip.title || getSportName(chip.sport)}
          </span>
          <span
            className={cn('truncate leading-tight', styles.labelClassName)}
            style={styles.labelStyle}
          >
            {chip.primaryLabel}
          </span>
        </div>
      </button>
    );
  }

  const isAlim = chip.block === 'alimentacion';
  const isPsic =
    chip.title?.toLowerCase().includes('psic') || chip.title?.toLowerCase().includes('fisi');
  const isRec =
    chip.title?.toLowerCase().includes('recov') || chip.title?.toLowerCase().includes('desca');

  let iconName = 'calendar';
  if (isAlim) iconName = 'apple';
  else if (isPsic) iconName = 'brain';
  else if (isRec) iconName = 'heart';

  return (
    <button
      type="button"
      onClick={onClick}
      onDoubleClick={(e) => {
        e.stopPropagation();
        onOpenSession?.(chip.eventId);
      }}
      draggable={true}
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', chip.eventId);
        e.dataTransfer.effectAllowed = 'move';
      }}
      className="w-full text-left px-3 py-2.5 rounded-md border border-[color:var(--color-card-border)] bg-[color:var(--color-surface-muted)] shadow-sm text-[color:var(--color-text-strong)] flex items-center gap-2 transition-shadow hover:shadow-md focus:outline-none cursor-grab active:cursor-grabbing"
    >
      <Icon
        name={iconName}
        size={16}
        className="text-[color:var(--color-text-faint)] shrink-0 self-start mt-0.5"
      />
      <div className="flex flex-col min-w-0 flex-1">
        <span className="text-xs font-semibold leading-tight truncate">
          {chip.title || 'Evento'}
        </span>
        <span className="text-2xs text-[color:var(--color-text-faint)] leading-tight truncate">
          {chip.secondaryLabel || chip.primaryLabel}
        </span>
      </div>
    </button>
  );
}

// ── Sidebar de detalle del día ───────────────────────────────────────────────────

export function DayDetail({
  detail,
  loading,
  onOpenSession,
  onSelectActivity,
}: {
  detail: CalendarDayDetailVM | null;
  loading: boolean;
  onOpenSession: (sessionId: string) => void;
  onSelectActivity?: (activityId: string) => void;
}) {
  const t = useDict(PLANNING_DICTIONARIES).calendar;
  if (loading || !detail) {
    return (
      <Card padding="lg" radius="lg" className="border-[color:var(--color-card-border)]">
        <Text tone="muted" className="text-sm">
          {loading ? t.day_loading : t.day_empty}
        </Text>
      </Card>
    );
  }

  return (
    <>
      <Card
        padding="none"
        radius="lg"
        className="gap-0 border-[color:var(--color-card-border)] p-[18px]"
      >
        {/* Cabecera del día (Figma 18609-33134) */}
        <div className="flex items-start gap-3">
          <span className="inline-flex size-[48px] shrink-0 items-center justify-center rounded-full bg-[color:var(--color-primary)] text-xl font-black text-[color:var(--color-surface-inverse)] shadow-xs">
            {detail.header.dayNumber}
          </span>
          <div className="flex min-w-0 flex-col pt-0.5">
            <Text tone="faint" className="text-2xs font-extrabold uppercase tracking-widest text-[color:var(--color-text-faint)]">
              {detail.header.weekdayLabel}
            </Text>
            <Text className="text-base font-bold text-[color:var(--color-text-strong)]">
              {detail.header.longDateLabel}
            </Text>
          </div>
          <span
            className={cn(
              'ml-auto inline-flex items-center justify-center rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wider',
              detail.header.loadLevel === 'alta'
                ? 'bg-rose-50 text-rose-700'
                : detail.header.loadLevel === 'media'
                  ? 'bg-amber-50 text-amber-700'
                  : 'bg-emerald-50 text-emerald-700',
            )}
          >
            {t.load_prefix} {t[`load_${detail.header.loadLevel}`]}
          </span>
        </div>

        {/* SESIONES (Figma 18609-33134) */}
        <div className="mt-4 border-t border-[color:var(--color-border-soft)] pt-4">
          <Text tone="faint" className="text-2xs font-extrabold uppercase tracking-widest text-[color:var(--color-text-faint)] mb-2">
            {t.day_sessions}
          </Text>
          <div className="flex flex-col gap-1">
            {detail.sessions.length === 0 ? (
              <Text tone="muted" className="py-2 text-xs font-medium">
                {t.day_no_sessions}
              </Text>
            ) : (
              detail.sessions.map((s) => (
                <SessionRow key={s.sessionId} session={s} onOpen={onOpenSession} />
              ))
            )}
          </div>
        </div>

        {/* KPIs del día (6 Métricas en 2x3 - Figma 18609-33134) */}
        <div className="mt-4 grid grid-cols-3 gap-x-2 gap-y-4 border-t border-[color:var(--color-border-soft)] pt-4">
          {detail.kpis.map((kpi) => (
            <div key={kpi.label} className="flex flex-col gap-0.5">
              <Text className="text-base font-bold text-[color:var(--color-text-strong)]">
                {kpi.value}
              </Text>
              <Text tone="faint" className="text-3xs font-extrabold uppercase tracking-widest text-[color:var(--color-text-faint)]">
                {kpi.label}
              </Text>
            </div>
          ))}
        </div>

        {/* TIEMPO EN ZONAS (Figma 18609-33134) */}
        <div className="mt-4 border-t border-[color:var(--color-border-soft)] pt-4">
          <div className="flex items-center justify-between">
            <Text tone="faint" className="text-2xs font-extrabold uppercase tracking-widest text-[color:var(--color-text-faint)]">
              {t.day_zones}
            </Text>
            <Text className="text-xs font-bold text-[color:var(--color-text-strong)]">
              {detail.zonesTotalLabel}
            </Text>
          </div>
          <div className="mt-2 flex h-2 gap-1 overflow-hidden rounded-lg bg-[color:var(--color-surface-muted)]">
            {detail.zones.length > 0 ? (
              detail.zones.map((z) => (
                <span
                  key={z.label}
                  className="h-full rounded-xs"
                  style={{
                    width: `${z.percent}%`,
                    backgroundColor: `var(${z.colorVar})`,
                  }}
                  title={`${z.label} · ${z.minutes} min`}
                />
              ))
            ) : (
              <span className="h-full w-full bg-[color:var(--color-surface-muted)]" />
            )}
          </div>
          <div className="mt-1.5 flex justify-between px-0.5">
            {['Z1', 'Z2', 'Z3', 'Z4', 'Z5'].map((zLabel) => (
              <Text
                key={zLabel}
                tone="faint"
                className="text-3xs font-semibold text-[color:var(--color-text-faint)]"
              >
                {zLabel}
              </Text>
            ))}
          </div>
        </div>
      </Card>

      {/* ESTADO DE FORMA */}
      <Card padding="lg" radius="lg" className="gap-3 border-[color:var(--color-card-border)]">
        <div className="flex items-center justify-between">
          <Text tone="faint" className="text-2xs uppercase tracking-widest">
            {t.day_form}
          </Text>
          <Text tone="muted" className="text-2xs">
            {detail.form.statusLabel}
          </Text>
        </div>
        <div className="grid grid-cols-3 divide-x divide-[color:var(--color-border-soft)]">
          <FormStat value={detail.form.fitness} label={t.form_fitness} />
          <FormStat value={detail.form.fatigue} label={t.form_fatigue} className="pl-3" />
          <FormStat value={detail.form.freshness} label={t.form_freshness} className="pl-3" />
        </div>
      </Card>

      {/* RESUMEN · SEMANA N */}
      <div className="flex flex-col gap-3">
        <Text tone="faint" align="center" className="text-2xs uppercase tracking-widest">
          {detail.weekTitle}
        </Text>
        <div className="grid grid-cols-2 gap-3">
          {detail.weekStats.map((stat) => (
            <Card
              key={stat.label}
              padding="lg"
              radius="lg"
              className="items-center gap-1 border-[color:var(--color-card-border)]"
            >
              <Icon name={stat.icon} size={18} className="text-[color:var(--color-text-muted)]" />
              <Text tone="muted" className="text-2xs uppercase tracking-widest">
                {stat.label}
              </Text>
              <Text className="text-lg font-bold text-[color:var(--color-text-strong)]">
                {stat.value}
              </Text>
            </Card>
          ))}
        </div>
      </div>
    </>
  );
}

function SessionRow({
  session,
  onOpen,
}: {
  session: CalendarDaySessionVM;
  onOpen: (sessionId: string) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onOpen(session.sessionId)}
      className="flex items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-[color:var(--color-surface-muted)]/70 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[color:var(--color-primary)] w-full"
    >
      {session.sport === null ? (
        <span
          aria-hidden
          className="inline-flex size-[44px] shrink-0 items-center justify-center rounded-2xl bg-[color:var(--color-surface-muted)]"
        />
      ) : (
        <span
          aria-hidden
          className="inline-flex size-[44px] shrink-0 items-center justify-center rounded-2xl text-white shadow-2xs"
          style={{ backgroundColor: `var(--color-sport-${session.sport})` }}
        >
          <SportGlyph name={session.sport} size={22} className="text-white" />
        </span>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <Text className="truncate text-sm font-bold text-[color:var(--color-text-strong)]">
          {session.title}
        </Text>
        <Text tone="faint" className="truncate text-xs font-medium text-[color:var(--color-text-muted)]">
          {session.metaLabel}
        </Text>
        <div className="mt-1 flex h-1.5 w-full gap-0.5 overflow-hidden rounded-full bg-[color:var(--color-surface-muted)]">
          <span className="h-full w-1/3 bg-sky-500 rounded-full" />
          <span className="h-full w-1/2 bg-emerald-400 rounded-full" />
          <span className="h-full w-1/6 bg-amber-400 rounded-full" />
        </div>
      </div>
      <Text className="shrink-0 text-sm font-bold text-[color:var(--color-text-strong)] tabular-nums ml-auto pl-2">
        {session.timeLabel}
      </Text>
    </button>
  );
}

function FormStat({
  value,
  label,
  className,
}: {
  value: number;
  label: string;
  className?: string;
}) {
  return (
    <div className={['flex flex-col gap-0.5', className ?? ''].join(' ')}>
      <Text className="text-lg font-bold text-[color:var(--color-text-strong)]">{value}</Text>
      <Text tone="faint" className="text-2xs uppercase tracking-widest">
        {label}
      </Text>
    </div>
  );
}

function ApiSyncHint({
  apiSync,
  apiEventCount,
}: {
  apiSync: CalendarViewProps['apiSync'];
  apiEventCount: number;
}) {
  const t = useDict(PLANNING_DICTIONARIES).calendar;
  const label =
    apiSync === 'loading'
      ? t.hint_loading
      : apiSync === 'error'
        ? t.hint_error
        : `${t.hint_ok} · ${apiEventCount} ${t.events_other}`;
  return (
    <span
      className="font-mono text-3xs uppercase tracking-widest text-[color:var(--color-text-faint)]"
      title="Estado de los endpoints del calendario (MSW en dev)"
    >
      {label}
    </span>
  );
}

function CalendarFilter({ onFilterChange }: { onFilterChange?: (filter: string) => void }) {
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
