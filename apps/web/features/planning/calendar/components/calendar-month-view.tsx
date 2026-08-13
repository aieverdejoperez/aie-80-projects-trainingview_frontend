'use client';

import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import { defaultSportColor } from '@/shared/sports-catalog';
import { AutoSkeleton, Button, Icon, SportGlyph, Text, tabPanelProps } from '@/shared/ui';
import { useState } from 'react';
import { ActivityVisibilityControl } from './activity-visibility-control';
import { DayDetail } from './calendar-day-detail';
import { CalendarHeader } from './calendar-header';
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
    onCloseDayDetail,
    selectedActivityId,
    activityVisibility,
    activityVisibilityLoading,
    activityVisibilityChanging,
    activityVisibilityError,
    onChangeActivityVisibility,
    onSelectActivity,
  } = props;

  const t = useDict(PLANNING_DICTIONARIES).calendar;
  const tabLabel = {
    schedule: t.tab_schedule,
    week: t.tab_week,
    month: t.tab_month,
  };

  // El panel no tiene interruptor propio: existe cuando hay un día abierto. Antes era un
  // `useState(true)`, así que se abría solo al entrar y enseñaba una tarjeta vacía.
  const showSidebar = Boolean(dayDetail || dayLoading);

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

      {/* Layout Grid + Sidebar. Va dentro del panel de la pestaña «Mes»: la barra de
          `CalendarHeader` promete `aria-controls="calendar-panel-month"` y ese id sólo
          puede existir aquí, porque cambiar de pestaña cambia de ruta. */}
      <div {...tabPanelProps('calendar', activeTab)} className="flex flex-col gap-6">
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
                <AutoSkeleton variant="calendar" />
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
                        onSelectActivity={onSelectActivity}
                      />
                    )),
                  )}
                </div>
              )}
            </div>

            {/* Panel del día. Se abre AL PULSAR un día y se cierra desde su propia cabecera
              («Ocultar»), igual que en la vista de calendario. Antes tenía un interruptor
              propio —«Ver panel» / «Ocultar panel», con copy escrita a mano y el eventId
              de crear sesión— que decidía por su cuenta si el panel estaba: se abría solo
              al entrar, aunque no hubiera ningún día elegido, y enseñaba una tarjeta que
              sólo decía «selecciona un día». Dos mandos para lo mismo, y ninguno era el
              que el usuario había tocado. */}
            {showSidebar && (
              <div className="flex flex-col gap-4 w-full">
                <DayDetail
                  detail={dayDetail}
                  loading={dayLoading}
                  onOpenSession={onOpenSession}
                  onCloseDayDetail={onCloseDayDetail}
                />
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
                {/* Botón Añadir Sesión (Extra for month view) */}
                <Button
                  eventId="planning.calendar.create"
                  variant="primary"
                  size="lg"
                  className="w-full font-bold shadow-md bg-[color:var(--color-primary)] text-[color:var(--color-on-primary)] rounded-xl"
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
  const chipsToRender = cell.chips;
  const [isDragOver, setIsDragOver] = useState(false);

  return (
    <div
      data-selected={isSelected}
      className={cn(
        'flex flex-col gap-1.5 min-h-[120px] transition-colors duration-150 group bg-[color:var(--color-surface)] border-[1.5px] rounded-[14px] p-3',
        isSelected
          ? 'border-[color:var(--color-surface-inverse)]'
          : 'border-[color:var(--color-card-border)]',
        isMuted ? 'opacity-40 grayscale-[0.2]' : 'opacity-100',
        isDragOver &&
          'bg-[color:var(--color-surface-muted)]/80 border-[color:var(--color-surface-inverse)] border-dashed',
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
      <div className="flex items-center mb-1 px-0.5 pt-0.5">
        <button
          type="button"
          onClick={() => onSelectDay(cell.dateISO)}
          className={cn(
            'flex size-9 items-center justify-center text-lg font-black transition-all focus:outline-none',
            cell.isToday
              ? 'rounded-full bg-[color:var(--color-primary)] text-[color:var(--color-on-primary)] shadow-xs'
              : 'text-[color:var(--color-text-faint)] hover:text-[color:var(--color-text-strong)]',
          )}
        >
          {cell.dayNumber}
        </button>
      </div>

      <div className="flex flex-col gap-1.5 min-h-[90px]">
        {chipsToRender.map((chip) => (
          <SessionChip
            key={chip.eventId}
            chip={chip}
            isSelected={isSelected}
            dayDetail={dayDetail}
            onClick={(e) => {
              e.stopPropagation();
              if (!isSelected) onSelectDay(cell.dateISO);
              if (
                chip.sourceModule === 'TrainingSession' &&
                chip.eventType === 'ActivityScheduled'
              ) {
                onSelectActivity?.(chip.activityId ?? chip.eventId);
              }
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
            className="flex items-center justify-between gap-1.5 w-full rounded-full py-1 pl-1 pr-0.5 text-xs font-bold text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)] transition-colors group/overflow mt-0.5"
            title={`Ver las ${cell.chips.length + cell.overflowCount} sesiones del día`}
          >
            <span className="truncate">
              + {cell.overflowCount} {cell.overflowCount === 1 ? 'sesión' : 'sesiones'}
            </span>
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="shrink-0 transition-transform group-hover/overflow:translate-x-0.5"
            >
              <rect width="24" height="24" rx="12" fill="var(--color-surface-inverse)" />
              <path
                d="M10.308 15.314V13.662L11.904 12.458L10.308 11.282V9.616L13.738 12.458L10.308 15.314Z"
                fill="white"
              />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}

function SessionChip({
  chip,
  onClick,
  onOpenSession,
  onSelectActivity,
}: {
  chip: CalendarDayChip;
  isSelected?: boolean;
  dayDetail?: CalendarDayDetailVM | null;
  onClick: (e: React.MouseEvent) => void;
  onOpenSession?: (sessionId: string) => void;
  onSelectActivity?: (activityId: string) => void;
}) {
  const isCompleted = chip.status === 'finished';
  const isPlayable = chip.status === 'planned' && chip.sourceModule === 'TrainingSession';
  const isDraft = chip.status === 'planned';
  const sportColor = chip.sportColor || defaultSportColor(chip.sport);

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick(e);
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        onOpenSession?.(chip.sessionId ?? chip.eventId);
      }}
      draggable={true}
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', chip.eventId);
        e.dataTransfer.effectAllowed = 'move';
      }}
      className="flex items-center gap-3 w-full text-left py-1.5 px-1 rounded-xl transition-colors hover:bg-[color:var(--color-surface-muted)]/70 focus:outline-none cursor-grab active:cursor-grabbing group/chip"
    >
      {chip.sport === null && !chip.sportColor ? (
        <span
          aria-hidden
          className="inline-flex size-[36px] shrink-0 items-center justify-center rounded-[10px] bg-[color:var(--color-surface-muted)]"
        />
      ) : isCompleted ? (
        // REALIZADA (Figma 18609_31856: Tile blanco/gris + Borde SÓLIDO 1.5px del deporte + Icono Negro)
        <span
          aria-hidden
          className="inline-flex size-[36px] shrink-0 items-center justify-center rounded-[10px] bg-[color:var(--color-surface-muted)] border-[1.5px] text-black shadow-2xs"
          style={{ borderColor: sportColor }}
        >
          <SportGlyph name={chip.sport ?? undefined} size={22} className="text-black" />
        </span>
      ) : isDraft ? (
        // PLANIFICADA (Figma 18609_31856: Tile tinte suave + Borde PUNTEADO 1.5px del deporte + Icono teñido)
        <span
          aria-hidden
          className="inline-flex size-[36px] shrink-0 items-center justify-center rounded-[10px] border-[1.5px] border-dashed shadow-2xs"
          style={{
            backgroundColor: `color-mix(in oklch, ${sportColor} 12%, transparent)`,
            borderColor: sportColor,
            // El color va en el FONDO y el BORDE, nunca en la tinta: un icono del mismo
            // color que su fondo no se ve.
            color: 'var(--color-on-zone)',
          }}
        >
          <SportGlyph
            name={chip.sport ?? undefined}
            size={22}
            style={{ color: 'var(--color-on-zone)' }}
          />
        </span>
      ) : (
        // PROGRAMADA (Figma 18609_31856: Tile SÓLIDO del deporte + Icono Blanco)
        <span
          aria-hidden
          className="inline-flex size-[36px] shrink-0 items-center justify-center rounded-[10px] text-[color:var(--color-on-zone)] shadow-2xs"
          style={{ backgroundColor: sportColor }}
        >
          <SportGlyph
            name={chip.sport ?? undefined}
            size={22}
            className="text-[color:var(--color-on-zone)]"
          />
        </span>
      )}

      <div className="flex flex-col min-w-0 flex-1 gap-0.5">
        <span className="truncate text-sm font-bold text-[color:var(--color-text-strong)] leading-snug">
          {chip.primaryLabel}
        </span>
        {chip.secondaryLabel && (
          <span className="truncate text-xs font-semibold text-[color:var(--color-text-muted)] leading-snug">
            {chip.secondaryLabel}
          </span>
        )}
      </div>
      {isPlayable && (
        <button
          type="button"
          className="flex shrink-0 items-center justify-center ml-1 p-1 rounded-full text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-primary)] transition-colors cursor-pointer"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onOpenSession?.(chip.eventId);
          }}
          title="Programar sesión"
        >
          <Icon name="play" size={16} className="ml-[1px]" />
        </button>
      )}
    </button>
  );
}
