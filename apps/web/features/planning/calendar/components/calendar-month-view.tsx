'use client';

import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import { Button, Icon, SportGlyph, Text } from '@/shared/ui';
import { useState } from 'react';
import { CalendarHeader, DayDetail } from './calendar-view';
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
    apiSync,
    periodLabel,
    onPrevPeriod,
    onNextPeriod,
    onChangeTab,
    onSelectDay,
    onOpenSession,
    onExpandDay,
    onCreate,
    onMoveEvent,
  } = props;

  const t = useDict(PLANNING_DICTIONARIES).calendar;
  const tabLabel = {
    schedule: t.tab_schedule,
    week: t.tab_week,
    month: t.tab_month,
  };

  const [showSidebar, setShowSidebar] = useState(true);

  return (
    <div
      data-page-id="PAGE-R011.C001-Calendar-Month"
      className="-mx-4 -my-5 flex min-h-screen flex-col gap-6 bg-[color:var(--color-bg)] px-4 py-5 lg:-mx-6 lg:px-6"
    >
      {/* Header específico de Mes */}
      <CalendarHeader
        dateRangeLabel={props.dateRangeLabel}
        activeTab={activeTab}
        periodLabel={periodLabel}
        onPrevPeriod={onPrevPeriod}
        onNextPeriod={onNextPeriod}
        onChangeTab={onChangeTab}
      />

      {/* Layout Grid + Sidebar */}
      {apiSync === 'error' ? (
        <div className="rounded-[var(--radius-lg)] border border-dashed border-[color:var(--color-danger)] bg-[color:var(--color-danger-soft)]/40 px-6 py-16 text-center text-xs text-[color:var(--color-danger-strong)]">
          {t.sync_error}
        </div>
      ) : (
        <div
          className={cn(
            'grid grid-cols-1 gap-6 items-start w-full transition-all duration-300',
            showSidebar ? 'lg:grid-cols-[1fr_380px]' : 'lg:grid-cols-1',
          )}
        >
          {/* Month Grid */}
          <div className="flex flex-col w-full gap-4 relative">
            {!showSidebar && (
              <div className="absolute -top-12 right-0 hidden lg:block">
                <Button
                  eventId="planning.calendar.create"
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowSidebar(true)}
                  className="bg-[color:var(--color-surface)] shadow-sm text-[color:var(--color-text-muted)]"
                >
                  Ver panel
                </Button>
              </div>
            )}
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

            {apiSync === 'loading' ? (
              <div className="px-6 py-24 text-center text-xs text-[color:var(--color-text-muted)] bg-[color:var(--color-surface)] rounded-xl border border-[color:var(--color-card-border)]">
                {t.sync_loading}
              </div>
            ) : (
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
                      onOpenSession={onOpenSession}
                      onMoveEvent={onMoveEvent}
                    />
                  )),
                )}
              </div>
            )}
          </div>

          {/* Sidebar */}
          {showSidebar && (
            <div className="flex flex-col gap-4 w-full">
              <div className="hidden lg:flex justify-end -mb-2">
                <Button
                  eventId="planning.calendar.create"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowSidebar(false)}
                  className="h-8 px-2 text-xs text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text)]"
                >
                  Ocultar panel
                </Button>
              </div>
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
          )}
        </div>
      )}
    </div>
  );
}

function DayCell({
  cell,
  dayDetail,
  onSelectDay,
  onCreate,
  onOpenSession,
  onMoveEvent,
}: {
  cell: CalendarDayCell;
  dayDetail: CalendarDayDetailVM | null;
  onSelectDay: (dateISO: string) => void;
  onExpandDay: (dateISO: string) => void;
  onCreate: (dateISO?: string) => void;
  onOpenSession: (sessionId: string) => void;
  onMoveEvent?: (eventId: string, targetDateISO: string) => void;
}) {
  const isMuted = !cell.inCurrentMonth;
  const isSelected = cell.isSelected;
  const chipsToRender = cell.chips;
  const [isDragOver, setIsDragOver] = useState(false);

  return (
    <div
      data-selected={isSelected}
      className={cn(
        'flex flex-col gap-2 min-h-[140px] transition-all duration-200 bg-[color:var(--color-surface)] rounded-xl p-2 border shadow-sm',
        isSelected
          ? 'border-[color:var(--color-primary)] shadow-md ring-1 ring-[color:var(--color-primary)]'
          : 'border-transparent',
        isMuted ? 'opacity-40 grayscale-[0.2]' : 'opacity-100',
        isDragOver &&
          'bg-[color:var(--color-surface-muted)]/80 border-[color:var(--color-primary)]/50 border-dashed shadow-sm',
      )}
      onClick={() => onSelectDay(cell.dateISO)}
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
      }}
      onDragEnter={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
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
            onOpenSession={onOpenSession}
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
  onOpenSession,
}: {
  chip: CalendarDayChip;
  isSelected?: boolean;
  dayDetail?: CalendarDayDetailVM | null;
  onClick: () => void;
  onOpenSession: (sessionId: string) => void;
}) {
  const isSport = chip.sport !== null || !!chip.customIconSvg;

  if (isSport) {
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
        onDoubleClick={(e) => {
          e.stopPropagation();
          onOpenSession?.(chip.eventId);
        }}
        draggable={true}
        onDragStart={(e) => {
          e.dataTransfer.setData('text/plain', chip.eventId);
          e.dataTransfer.effectAllowed = 'move';
        }}
        className="w-full text-left px-2 py-1.5 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-sm flex items-start gap-2 transition-shadow hover:shadow-md focus:outline-none cursor-grab active:cursor-grabbing"
      >
        <div
          className="flex shrink-0 items-center justify-center p-1 rounded-md mt-0.5"
          style={{
            color: chip.sport ? `var(--color-sport-${chip.sport})` : 'var(--color-primary)',
          }}
        >
          <SportGlyph name={chip.sport || undefined} customIconSvg={chip.customIconSvg} size={16} />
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
      onDoubleClick={(e) => {
        e.stopPropagation();
        onOpenSession?.(chip.eventId);
      }}
      draggable={true}
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', chip.eventId);
        e.dataTransfer.effectAllowed = 'move';
      }}
      className="w-full text-left px-2 py-1.5 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] shadow-sm flex items-start gap-2 transition-shadow hover:shadow-md focus:outline-none cursor-grab active:cursor-grabbing"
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
