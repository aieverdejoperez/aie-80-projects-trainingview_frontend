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
        'flex flex-col gap-1.5 min-h-[120px] transition-all duration-200 group bg-[color:var(--color-surface)] border rounded-[14px] p-3 shadow-xs',
        isSelected
          ? 'border-[color:var(--color-surface-inverse)] border-2 shadow-sm'
          : 'border-[color:var(--color-card-border)]/50',
        isMuted ? 'opacity-40 grayscale-[0.2]' : 'opacity-100',
        isDragOver &&
          'bg-[color:var(--color-surface-muted)]/80 border-[color:var(--color-surface-inverse)]/50 border-dashed shadow-sm',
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
      <div className="flex items-center mb-0.5 px-0.5 pt-0.5">
        <button
          type="button"
          onClick={() => onSelectDay(cell.dateISO)}
          className={cn(
            'flex size-7 items-center justify-center rounded-full text-sm font-black transition-all focus:outline-none',
            cell.isToday
              ? 'bg-[color:var(--color-primary)] text-[color:var(--color-text-strong)] shadow-xs'
              : isSelected
                ? 'bg-[color:var(--color-surface-inverse)] text-white shadow-2xs'
                : 'text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)]',
          )}
        >
          {cell.dayNumber}
        </button>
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
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelectDay(cell.dateISO);
            }}
            className="flex items-center justify-between gap-1.5 w-full rounded-full py-1 pl-1 pr-0.5 text-xs font-bold text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)] transition-colors group/overflow mt-0.5"
            title={`Ver las ${cell.chips.length + cell.overflowCount} sesiones del día`}
          >
            <span className="truncate">+ {cell.overflowCount} {cell.overflowCount === 1 ? 'sesión' : 'sesiones'}</span>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="shrink-0 transition-transform group-hover/overflow:translate-x-0.5">
              <rect width="24" height="24" rx="12" fill="var(--color-surface-inverse)"/>
              <path d="M10.308 15.314V13.662L11.904 12.458L10.308 11.282V9.616L13.738 12.458L10.308 15.314Z" fill="white"/>
            </svg>
          </button>
        )}
      </div>

      {/* Botón "+" para añadir sesión (Figma 17152:25441 - SVG vectorial exacto) */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onCreate(cell.dateISO);
        }}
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
  onClick,
  onOpenSession,
}: {
  chip: CalendarDayChip;
  isSelected?: boolean;
  dayDetail?: CalendarDayDetailVM | null;
  onClick: () => void;
  onOpenSession: (sessionId: string) => void;
}) {
  const isCompleted = chip.status === 'completed';
  const isDraft = chip.status === 'draft';
  const sportColor = chip.sport ? `var(--color-sport-${chip.sport})` : undefined;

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
      className="flex items-center gap-2.5 w-full text-left py-1 px-0.5 rounded-lg transition-colors hover:bg-[color:var(--color-surface-muted)]/70 focus:outline-none cursor-grab active:cursor-grabbing group/chip"
    >
      {chip.sport === null ? (
        <span
          aria-hidden
          className="inline-flex size-[30px] shrink-0 items-center justify-center rounded-[9px] bg-[color:var(--color-surface-muted)]"
        />
      ) : isCompleted ? (
        // REALIZADA (Figma 18609_31856: Tile blanco/gris + Borde SÓLIDO 1.5px del deporte + Icono Negro)
        <span
          aria-hidden
          className="inline-flex size-[30px] shrink-0 items-center justify-center rounded-[9px] bg-[color:var(--color-surface-muted)] border-[1.5px] text-black shadow-2xs"
          style={{ borderColor: sportColor }}
        >
          <SportGlyph name={chip.sport} size={18} className="text-black" />
        </span>
      ) : isDraft ? (
        // PLANIFICADA (Figma 18609_31856: Tile tinte suave + Borde PUNTEADO 1.5px del deporte + Icono teñido)
        <span
          aria-hidden
          className="inline-flex size-[30px] shrink-0 items-center justify-center rounded-[9px] border-[1.5px] border-dashed shadow-2xs"
          style={{
            backgroundColor: `color-mix(in oklch, ${sportColor} 12%, transparent)`,
            borderColor: sportColor,
            color: sportColor,
          }}
        >
          <SportGlyph name={chip.sport} size={18} style={{ color: sportColor }} />
        </span>
      ) : (
        // PROGRAMADA (Figma 18609_31856: Tile SÓLIDO del deporte + Icono Blanco)
        <span
          aria-hidden
          className="inline-flex size-[30px] shrink-0 items-center justify-center rounded-[9px] text-white shadow-2xs"
          style={{ backgroundColor: sportColor }}
        >
          <SportGlyph name={chip.sport} size={18} className="text-white" />
        </span>
      )}

      <div className="flex flex-col min-w-0 flex-1 gap-0">
        <span className="truncate text-xs font-bold text-[color:var(--color-text-strong)] leading-snug">
          {chip.primaryLabel}
        </span>
        {chip.secondaryLabel && (
          <span className="truncate text-2xs font-medium text-[color:var(--color-text-muted)] leading-snug">
            {chip.secondaryLabel}
          </span>
        )}
      </div>
    </button>
  );
}
