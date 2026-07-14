'use client';

import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import { Button, Icon, SportGlyph, Text } from '@/shared/ui';
import { DayDetail, VIEW_TABS } from './calendar-view';
import type {
  CalendarDayCell,
  CalendarDayChip,
  CalendarDayDetailVM,
  CalendarViewProps,
} from './calendar-view-props';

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

export function CalendarMonthView(props: CalendarViewProps) {
  const {
    activeTab,
    monthGrid,
    dayDetail,
    dayLoading,
    onChangeTab,
    onSelectDay,
    onOpenSession,
    onExpandDay,
    onCreate,
  } = props;

  const t = useDict(PLANNING_DICTIONARIES).calendar;
  const tabLabel = {
    schedule: t.tab_schedule,
    week: t.tab_week,
    month: t.tab_month,
  };

  return (
    <div
      data-page-id="PAGE-R011.C001-Calendar-Month"
      className="-mx-4 -my-5 flex min-h-screen flex-col gap-6 bg-[color:var(--color-bg)] px-4 py-5 lg:-mx-6 lg:px-6"
    >
      {/* Header específico de Mes */}
      <header className="flex flex-wrap items-center justify-between gap-4 py-2">
        <div className="flex items-center gap-4">
          <div
            className="inline-flex items-center gap-1 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-1"
            role="tablist"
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
                  className={cn(
                    'gap-1.5 rounded-md text-xs py-1.5 px-3',
                    active
                      ? 'border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)] font-semibold'
                      : 'text-[color:var(--color-text-faint)] hover:text-[color:var(--color-text-strong)]',
                  )}
                >
                  <Icon
                    name={
                      tab === 'schedule' ? 'sliders' : tab === 'week' ? 'square' : 'calendar-check'
                    }
                    size={14}
                  />
                  {tab === 'month' ? 'MAYO' : tabLabel[tab]}
                  {tab === 'month' && <Icon name="chevron-down" size={14} className="ml-1" />}
                </Button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button
            eventId="planning.calendar.toggle_sport_filter"
            variant="ghost"
            size="sm"
            className="text-[color:var(--color-text-faint)] hover:text-[color:var(--color-text-strong)]"
          >
            <Icon name="filter" size={16} />
          </Button>
          <Button
            eventId="planning.calendar.toggle_sport_filter"
            variant="primary"
            size="sm"
            className="rounded-full px-4 text-xs"
          >
            Filtro 3x
          </Button>
        </div>
      </header>

      {/* Layout Grid + Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6 items-start w-full">
        {/* Month Grid */}
        <div className="flex flex-col w-full gap-4">
          <div className="grid grid-cols-7 gap-4 px-1">
            {monthGrid.weekdayLabels.map((label, i) => (
              <Text
                key={`${label}-${i}`}
                tone="faint"
                className="text-center text-xs font-bold uppercase tracking-wider text-[color:var(--color-text-faint)]"
              >
                {label}
              </Text>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-4">
            {monthGrid.weeks.flatMap((week) =>
              week.map((cell) => (
                <DayCell
                  key={cell.dateISO}
                  cell={cell}
                  dayDetail={dayDetail}
                  onSelectDay={onSelectDay}
                  onExpandDay={onExpandDay}
                  onCreate={onCreate}
                />
              )),
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="flex flex-col gap-4 w-full">
          <DayDetail detail={dayDetail} loading={dayLoading} onOpenSession={onOpenSession} />
          {/* Botón Añadir Sesión (Extra for month view) */}
          <Button
            eventId="planning.calendar.create"
            variant="primary"
            size="lg"
            className="w-full font-bold shadow-md bg-[color:var(--color-primary)] text-slate-900 rounded-xl"
            onClick={() => onCreate()}
          >
            <Icon name="plus" size={16} className="mr-2" />
            AÑADIR SESIÓN
          </Button>
        </div>
      </div>
    </div>
  );
}

function DayCell({
  cell,
  dayDetail,
  onSelectDay,
  onCreate,
}: {
  cell: CalendarDayCell;
  dayDetail: CalendarDayDetailVM | null;
  onSelectDay: (dateISO: string) => void;
  onExpandDay: (dateISO: string) => void;
  onCreate: (dateISO?: string) => void;
}) {
  const isMuted = !cell.inCurrentMonth;
  const isSelected = cell.isSelected;
  const chipsToRender = cell.chips;

  return (
    <div
      data-selected={isSelected}
      className={cn(
        'flex flex-col gap-2 min-h-[140px] transition-all duration-200 bg-[color:var(--color-surface)] rounded-xl p-2 border border-transparent shadow-sm',
        isSelected
          ? 'border-[color:var(--color-primary)] shadow-md ring-1 ring-[color:var(--color-primary)]'
          : isMuted
            ? 'opacity-40 grayscale-[0.2]'
            : 'opacity-100',
      )}
      onClick={() => onSelectDay(cell.dateISO)}
    >
      <div className="flex items-center mb-1 px-1">
        <span
          className={cn(
            'text-sm font-bold',
            cell.isToday
              ? 'text-[color:var(--color-primary)]'
              : 'text-[color:var(--color-text-strong)]',
          )}
        >
          {cell.dayNumber}
        </span>
      </div>

      <div className="flex flex-col gap-1.5">
        {chipsToRender.map((chip) => (
          <SessionChip
            key={chip.eventId}
            chip={chip}
            isSelected={isSelected}
            dayDetail={dayDetail}
            onClick={() => onSelectDay(cell.dateISO)}
          />
        ))}
        {cell.overflowCount > 0 && (
          <div className="flex items-center justify-between text-[10px] text-[color:var(--color-text-faint)] mt-1 px-1">
            <span>+{cell.overflowCount} sesión</span>
            <Icon
              name="chevron-right"
              size={10}
              className="bg-black text-white rounded-full p-0.5"
            />
          </div>
        )}
      </div>
    </div>
  );
}

function SessionChip({
  chip,
  onClick,
}: {
  chip: CalendarDayChip;
  isSelected?: boolean;
  dayDetail?: CalendarDayDetailVM | null;
  onClick: () => void;
}) {
  const isSport = chip.sport !== null;

  if (isSport) {
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
        className="w-full text-left px-2 py-1.5 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-sm flex items-start gap-2 transition-shadow hover:shadow-md focus:outline-none"
      >
        <div
          className="flex shrink-0 items-center justify-center p-1 rounded-md mt-0.5"
          style={{ color: `var(--color-sport-${chip.sport})` }}
        >
          <SportGlyph name={chip.sport!} size={16} />
        </div>
        <div className="flex flex-col min-w-0 flex-1 py-0.5">
          <span className="text-[10px] font-bold leading-tight text-[color:var(--color-text-strong)] truncate">
            {chip.primaryLabel}
          </span>
          {chip.secondaryLabel && (
            <span className="text-[9px] font-medium text-[color:var(--color-text-faint)] leading-tight truncate mt-0.5">
              {chip.secondaryLabel}
            </span>
          )}
        </div>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className="w-full text-left px-2 py-1.5 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] shadow-sm flex items-start gap-2 transition-shadow hover:shadow-md focus:outline-none"
    >
      <Icon
        name="calendar"
        size={14}
        className="text-[color:var(--color-text-faint)] shrink-0 self-start mt-1"
      />
      <div className="flex flex-col min-w-0 flex-1">
        <span className="text-[10px] font-bold text-[color:var(--color-text-strong)] leading-tight truncate">
          {chip.title || 'Evento'}
        </span>
        <span className="text-[9px] font-medium text-[color:var(--color-text-faint)] leading-tight truncate">
          {chip.secondaryLabel || chip.primaryLabel}
        </span>
      </div>
    </button>
  );
}
