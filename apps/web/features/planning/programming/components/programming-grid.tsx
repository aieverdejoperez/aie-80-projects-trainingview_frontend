'use client';
import { cn } from '@/lib/utils/cn';
import { Text } from '@/shared/ui';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Copy, Moon, Plus, Trash2 } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import type { ProgrammingDayCell, ProgrammingViewProps } from './programming-view-props';

import { DayCell } from './programming-day-cell';
import { SessionChip } from './programming-session-chip';

const WEEKDAY_NAMES = ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'];

function WeekDayColumn({
  cell,
  dayIndex,
  dayDetail,
  onSelectDay,
  onCreate,
  onCreateFromTemplate,
  onOpenSession,
  onMoveEvent,
  onSelectActivity,
  selectedActivityId,
  onDeleteEvent,
  onDuplicateEvent,
}: {
  cell: ProgrammingDayCell;
  dayIndex: number;
  dayDetail: ProgrammingViewProps['dayDetail'];
  onSelectDay: (dateISO: string) => void;
  onCreate: (dateISO?: string) => void;
  onCreateFromTemplate?: (templateId: string, dateISO: string) => void;
  onOpenSession: (sessionId: string) => void;
  onMoveEvent?: (eventId: string, targetDateISO: string) => void;
  onSelectActivity?: (activityId: string | null) => void;
  selectedActivityId?: string | null;
  onDeleteEvent?: (eventId: string) => void;
  onDuplicateEvent?: (eventId: string) => void;
}) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    eventId?: string;
  } | null>(null);
  const isSelected = cell.isSelected;
  const isRest = cell.chips.length === 0;
  const dayTss = cell.chips.reduce((sum, c) => sum + (c.durationMin || 0), 0);

  return (
    <>
      <DropdownMenu.Root
        open={!!contextMenu}
        onOpenChange={(open) => !open && setContextMenu(null)}
      >
        <DropdownMenu.Trigger asChild>
          <div
            style={{
              position: 'fixed',
              left: contextMenu?.x || 0,
              top: contextMenu?.y || 0,
              width: 0,
              height: 0,
            }}
          />
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="start"
            sideOffset={4}
            className="tv-anim-popover z-50 min-w-[180px] overflow-hidden rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-1 shadow-[var(--shadow-lg)]"
          >
            {contextMenu?.eventId && (
              <>
                <DropdownMenu.Item
                  onSelect={() => {
                    if (contextMenu.eventId) onDuplicateEvent?.(contextMenu.eventId);
                  }}
                  className="flex cursor-pointer select-none items-center gap-2 rounded-sm px-2.5 py-1.5 text-xs outline-none transition text-[color:var(--color-text)] focus:bg-[color:var(--color-surface-muted)]"
                >
                  <Copy
                    size={13}
                    strokeWidth={2}
                    className="text-[color:var(--color-text-muted)]"
                  />
                  Duplicar
                </DropdownMenu.Item>
                <DropdownMenu.Separator className="my-1 h-px bg-[color:var(--color-border-soft)]" />
                <DropdownMenu.Item
                  onSelect={() => {
                    if (contextMenu.eventId) onDeleteEvent?.(contextMenu.eventId);
                  }}
                  className="flex cursor-pointer select-none items-center gap-2 rounded-sm px-2.5 py-1.5 text-xs outline-none transition text-[color:var(--color-danger)] focus:bg-[color-mix(in_oklch,var(--color-danger)_8%,transparent)]"
                >
                  <Trash2 size={13} strokeWidth={2} />
                  Eliminar
                </DropdownMenu.Item>
                <DropdownMenu.Separator className="my-1 h-px bg-[color:var(--color-border-soft)]" />
              </>
            )}
            <DropdownMenu.Item
              onSelect={() => onCreate(cell.dateISO)}
              className="flex cursor-pointer select-none items-center gap-2 rounded-sm px-2.5 py-1.5 text-xs outline-none transition text-[color:var(--color-text)] focus:bg-[color:var(--color-surface-muted)]"
            >
              <Plus size={13} strokeWidth={2} className="text-[color:var(--color-text-muted)]" />
              Crear sesión aquí
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
      <div
        onContextMenu={(e) => {
          e.preventDefault();
          e.stopPropagation();
          const chipEl = (e.target as HTMLElement).closest('[data-event-id]');
          const eventId = chipEl ? chipEl.getAttribute('data-event-id') : undefined;
          setContextMenu({
            x: e.clientX,
            y: e.clientY,
            eventId: eventId || undefined,
          });
        }}
        onClick={() => {
          onSelectDay(cell.dateISO);
          onSelectActivity?.(null);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (e.dataTransfer.types.includes('application/json')) {
            e.dataTransfer.dropEffect = 'copy';
          } else {
            e.dataTransfer.dropEffect = 'move';
          }
        }}
        onDragEnter={() => setIsDragOver(true)}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) {
            setIsDragOver(false);
          }
        }}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragOver(false);

          try {
            const jsonStr = e.dataTransfer.getData('application/json');
            if (jsonStr) {
              const data = JSON.parse(jsonStr);
              if (data.type === 'library-item' && data.item) {
                onCreateFromTemplate?.(data.item.id, cell.dateISO);
                return;
              }
            }
          } catch {}

          const eventId = e.dataTransfer.getData('text/plain');
          if (eventId) {
            onMoveEvent?.(eventId, cell.dateISO);
          }
        }}
        className={cn(
          'flex min-w-0 flex-1 flex-col gap-2 rounded-[12px] border p-2.5 transition-all duration-200 ease-out min-h-[580px] cursor-pointer',
          isDragOver
            ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)] ring-2 ring-[color:var(--color-primary)]/50 scale-[1.01] shadow-md'
            : isSelected
              ? 'border-[color:var(--color-text-strong)] bg-[color:var(--color-surface)] shadow-sm ring-1 ring-[color:var(--color-text-strong)]'
              : cell.isToday
                ? 'border-[color:var(--color-primary)] bg-[color:var(--color-surface)] shadow-2xs'
                : 'border-[color:var(--color-border)] bg-[color:var(--color-surface-inset)] hover:border-[color:var(--color-label)]',
        )}
      >
        {/* Cabecera del día */}
        <div className="flex items-center justify-between px-0.5 mb-1">
          <div className="flex items-center gap-1.5">
            <span
              className={cn(
                'text-2xs font-bold uppercase tracking-wide',
                cell.isToday
                  ? 'text-[color:var(--color-text-strong)]'
                  : 'text-[color:var(--color-label)]',
              )}
            >
              {WEEKDAY_NAMES[dayIndex]}
            </span>
            {cell.isToday ? (
              <span className="flex size-[22px] items-center justify-center rounded-full bg-[color:var(--color-primary)] font-[family-name:var(--font-display)] text-2xs font-extrabold text-[color:var(--color-on-primary)]">
                {cell.dayNumber}
              </span>
            ) : (
              <span className="font-[family-name:var(--font-display)] text-xs font-extrabold text-[color:var(--color-text-strong)]">
                {cell.dayNumber}
              </span>
            )}
          </div>
          {dayTss > 0 ? (
            <span className="rounded-full bg-[color:var(--color-surface)] px-2 py-[3px] text-2xs font-semibold text-[color:var(--color-label)]">
              {dayTss} TSS
            </span>
          ) : (
            <span className="text-2xs font-medium text-[color:var(--color-label)]">—</span>
          )}
        </div>

        {/* Lista de sesiones */}
        {cell.chips.length > 0 && (
          <div className="flex min-h-0 flex-col gap-1.5 overflow-y-auto">
            {cell.chips.map((chip) => (
              <SessionChip
                key={chip.eventId}
                chip={chip}
                isSelected={isSelected}
                isActivitySelected={
                  selectedActivityId != null &&
                  (selectedActivityId === chip.activityId || selectedActivityId === chip.eventId)
                }
                dayDetail={dayDetail}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectDay(cell.dateISO);
                  onSelectActivity?.(chip.activityId ?? chip.eventId);
                }}
                onOpenSession={onOpenSession}
                onSelectActivity={onSelectActivity}
              />
            ))}
          </div>
        )}

        {/* Rest day card */}
        {isRest && (
          <div
            className={cn(
              'flex flex-col items-center justify-center gap-1.5 rounded-[10px] border border-dashed bg-transparent py-4 text-center my-1',
              cell.isToday
                ? 'border-[color:var(--color-primary)]'
                : 'border-[color:var(--color-border)]',
            )}
          >
            <Moon
              size={14}
              strokeWidth={1.75}
              className={
                cell.isToday
                  ? 'text-[color:var(--color-text-strong)]'
                  : 'text-[color:var(--color-label)]'
              }
            />
            <span
              className={cn(
                'text-2xs font-semibold',
                cell.isToday
                  ? 'text-[color:var(--color-text-strong)]'
                  : 'text-[color:var(--color-label)]',
              )}
            >
              Descanso
            </span>
          </div>
        )}

        {/* Zona de soltar */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onCreate(cell.dateISO);
            onSelectActivity?.(null);
          }}
          className={cn(
            'group/drop mt-auto flex h-auto min-h-[56px] w-full flex-1 cursor-pointer flex-col items-center justify-center gap-1 rounded-[9px] border border-dashed px-2 py-2.5 text-2xs font-medium transition-all duration-200',
            isDragOver
              ? 'border-[color:var(--color-label)] bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] shadow-2xs'
              : 'border-[color:var(--color-border)] bg-transparent text-[color:var(--color-label)] hover:border-[color:var(--color-label)] hover:bg-[color:var(--color-surface)] hover:text-[color:var(--color-text-strong)]',
          )}
        >
          <div className="flex items-center gap-1.5">
            <Plus size={14} strokeWidth={2} />
            <span className="group-hover/drop:hidden">+ Soltar</span>
            <span className="hidden group-hover/drop:inline">+ Añadir actividad</span>
          </div>
        </button>
      </div>
    </>
  );
}

function DayTimeline({
  cell,
  dayDetail,
  onSelectDay,
  onCreate,
  onCreateFromTemplate,
  onOpenSession,
  onMoveEvent,
  onSelectActivity,
  selectedActivityId,
  onDeleteEvent,
  onDuplicateEvent,
}: {
  cell: ProgrammingDayCell;
  dayDetail: ProgrammingViewProps['dayDetail'];
  onSelectDay: (dateISO: string) => void;
  onCreate: (dateISO?: string) => void;
  onCreateFromTemplate?: (templateId: string, dateISO: string) => void;
  onOpenSession: (sessionId: string) => void;
  onMoveEvent?: (eventId: string, targetDateISO: string) => void;
  onSelectActivity?: (activityId: string | null) => void;
  selectedActivityId?: string | null;
  onDeleteEvent?: (eventId: string) => void;
  onDuplicateEvent?: (eventId: string) => void;
}) {
  const HOUR_HEIGHT = 60; // px per hour
  const hours = Array.from({ length: 24 });
  const [isDragOver, setIsDragOver] = useState(false);

  return (
    <div className="flex flex-col w-full h-full border border-[color:var(--color-border)] rounded-[12px] bg-[color:var(--color-surface)] overflow-y-auto">
      <div
        className={cn(
          'relative min-w-[600px] flex-1',
          isDragOver &&
            'bg-[color:var(--color-primary-soft)] ring-2 ring-[color:var(--color-primary)]/50',
        )}
        style={{ height: `${24 * HOUR_HEIGHT}px` }}
        onDragOver={(e) => {
          e.preventDefault();
          if (e.dataTransfer.types.includes('application/json')) {
            e.dataTransfer.dropEffect = 'copy';
          } else {
            e.dataTransfer.dropEffect = 'move';
          }
        }}
        onDragEnter={() => setIsDragOver(true)}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) {
            setIsDragOver(false);
          }
        }}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragOver(false);

          try {
            const jsonStr = e.dataTransfer.getData('application/json');
            if (jsonStr) {
              const data = JSON.parse(jsonStr);
              if (data.type === 'library-item' && data.item) {
                onCreateFromTemplate?.(data.item.id, cell.dateISO);
                return;
              }
            }
          } catch {}

          const eventId = e.dataTransfer.getData('text/plain');
          if (eventId) {
            onMoveEvent?.(eventId, cell.dateISO);
          }
        }}
        onClick={() => {
          onSelectDay(cell.dateISO);
          onSelectActivity?.(null);
        }}
      >
        {/* Lóneas de horas y etiquetas */}
        {hours.map((_, i) => (
          <div
            key={`hour-${i}`}
            className="absolute w-full border-b border-[color:var(--color-border-soft)] flex items-start"
            style={{ top: `${i * HOUR_HEIGHT}px`, height: `${HOUR_HEIGHT}px` }}
          >
            <div className="w-[60px] text-right pr-4 text-xs font-semibold text-[color:var(--color-text-muted)] -mt-2">
              {i.toString().padStart(2, '0')}:00
            </div>
            <div
              className="flex-1 h-full cursor-pointer hover:bg-[color:var(--color-surface-muted)]/50 transition-colors"
              onClick={(e) => {
                e.stopPropagation();
                // Opcionalmente se podría usar la Y para inicializar una hora
                onCreate(cell.dateISO);
              }}
            />
          </div>
        ))}

        {/* Eventos / Chips */}
        {cell.chips.map((chip, idx) => {
          const startDate = new Date(chip.startAtUtc);
          const localHour = startDate.getHours();
          const localMin = startDate.getMinutes();
          // Top position calculated by hour and minutes
          const topPx = localHour * HOUR_HEIGHT + (localMin / 60) * HOUR_HEIGHT;
          // Height calculated by duration, min 30px so it's clickable
          const duration = chip.durationMin || 60;
          const heightPx = Math.max((duration / 60) * HOUR_HEIGHT, 30);

          return (
            <div
              key={chip.eventId || idx}
              className="absolute left-[70px] right-[20px] p-0.5"
              style={{
                top: `${topPx}px`,
                height: `${heightPx}px`,
              }}
            >
              <div className="h-full shadow-sm hover:shadow-md transition-shadow [&>div]:h-full [&>div>div]:h-full">
                <SessionChip
                  chip={chip}
                  isSelected={cell.isSelected}
                  isActivitySelected={
                    selectedActivityId != null &&
                    (selectedActivityId === chip.activityId || selectedActivityId === chip.eventId)
                  }
                  dayDetail={dayDetail}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectDay(cell.dateISO);
                    onSelectActivity?.(chip.activityId ?? chip.eventId);
                  }}
                  onOpenSession={onOpenSession}
                  onSelectActivity={onSelectActivity}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const WEEKDAY_SHORT = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

function DaySelector({
  week,
  selectedDate,
  onSelectDay,
}: {
  week: { days: ProgrammingDayCell[] };
  selectedDate: string;
  onSelectDay: (dateISO: string) => void;
}) {
  return (
    <div className="flex items-center justify-center gap-2 mb-4">
      {week.days.map((cell, index) => {
        const isSelected = cell.dateISO === selectedDate;
        return (
          <button
            key={cell.dateISO}
            type="button"
            onClick={() => onSelectDay(cell.dateISO)}
            className={cn(
              'flex flex-col items-center justify-center p-2 rounded-full gap-2 transition-all min-w-[64px]',
              isSelected
                ? 'bg-[color:var(--color-border-strong)] text-[color:var(--color-text-strong)] border-[1.5px] border-[color:var(--color-text-muted)]'
                : 'bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-border-soft)]',
            )}
          >
            <span className="text-xs font-semibold">{WEEKDAY_SHORT[index]}</span>
            <div
              className={cn(
                'flex items-center justify-center w-10 h-10 rounded-full',
                isSelected
                  ? 'bg-[color:var(--color-surface)] shadow-sm text-[color:var(--color-text-strong)]'
                  : 'bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)]',
              )}
            >
              <span className="text-sm font-bold font-[family-name:var(--font-display)]">
                {cell.dayNumber}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}

export function MonthGrid({
  grid,
  dayDetail,
  onSelectDay,
  onExpandDay,
  onCreate,
  onCreateFromTemplate,
  onOpenSession,
  onMoveEvent,
  onSelectActivity,
  renderInlineDetail,
  selectedActivityId,
  activeView = 'month',
  onPrevPeriod,
  onNextPeriod,
  onDeleteEvent,
  onDuplicateEvent,
}: {
  grid: ProgrammingViewProps['monthGrid'];
  dayDetail: ProgrammingViewProps['dayDetail'];
  onSelectDay: (dateISO: string) => void;
  onExpandDay: (dateISO: string) => void;
  onCreate: (dateISO?: string) => void;
  onCreateFromTemplate?: (templateId: string, dateISO: string) => void;
  onOpenSession: (sessionId: string) => void;
  onMoveEvent?: (eventId: string, targetDateISO: string) => void;
  onSelectActivity?: (activityId: string | null) => void;
  renderInlineDetail?: () => ReactNode;
  selectedActivityId?: string | null;
  activeView?: 'month' | 'week' | 'schedule' | 'day';
  onPrevPeriod?: () => void;
  onNextPeriod?: () => void;
  onDeleteEvent?: (eventId: string) => void;
  onDuplicateEvent?: (eventId: string) => void;
}) {
  const isWeek = activeView === 'week';

  const isDay = activeView === 'day';

  if (isDay) {
    const currentWeek =
      grid.weeks.find((w) => w.days.some((d) => d.isSelected)) ||
      grid.weeks.find((w) => w.days.some((d) => d.isToday)) ||
      grid.weeks[0];
    const currentDay =
      currentWeek?.days.find((d) => d.isSelected) ||
      currentWeek?.days.find((d) => d.isToday) ||
      currentWeek?.days[0];

    if (!currentDay || !currentWeek) return null;

    return (
      <div className="flex flex-col w-full h-[800px] gap-2">
        <DaySelector
          week={currentWeek}
          selectedDate={currentDay.dateISO}
          onSelectDay={onSelectDay}
        />
        <DayTimeline
          cell={currentDay}
          dayDetail={dayDetail}
          onSelectDay={onSelectDay}
          onCreate={onCreate}
          onCreateFromTemplate={onCreateFromTemplate}
          onOpenSession={onOpenSession}
          onMoveEvent={onMoveEvent}
          onSelectActivity={onSelectActivity}
          selectedActivityId={selectedActivityId}
          onDeleteEvent={onDeleteEvent}
          onDuplicateEvent={onDuplicateEvent}
        />
      </div>
    );
  }

  if (isWeek) {
    const currentWeek =
      grid.weeks.find((w) => w.days.some((d) => d.isSelected)) ||
      grid.weeks.find((w) => w.days.some((d) => d.isToday)) ||
      grid.weeks[0];

    return (
      <div className="flex flex-col w-full gap-6">
        <div className="grid grid-cols-7 gap-3">
          {currentWeek?.days.map((cell, dayIndex) => (
            <div key={cell.dateISO} className="min-w-0 h-full flex flex-col">
              <WeekDayColumn
                cell={cell}
                dayIndex={dayIndex}
                dayDetail={dayDetail}
                onSelectDay={onSelectDay}
                onCreate={onCreate}
                onCreateFromTemplate={onCreateFromTemplate}
                onOpenSession={onOpenSession}
                onMoveEvent={onMoveEvent}
                onSelectActivity={onSelectActivity}
                selectedActivityId={selectedActivityId}
                onDeleteEvent={onDeleteEvent}
                onDuplicateEvent={onDuplicateEvent}
              />
            </div>
          ))}
        </div>

        {renderInlineDetail && currentWeek?.days.some((cell) => cell.isSelected) && (
          <div className="w-full my-2">{renderInlineDetail()}</div>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col w-full gap-4">
      {/* Cabecera de días (L M X J V S D) */}
      <div className="grid grid-cols-[14px_repeat(7,minmax(0,1fr))] gap-4 mb-2 items-center">
        <div /> {/* Hueco para la barra de macro/mesociclo */}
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

      {/* Grid de días (6 semanas en mes) */}
      <div className="grid grid-cols-[14px_repeat(7,minmax(0,1fr))] gap-4">
        {grid.weeks.flatMap((week, weekIndex) => {
          const cells: ReactNode[] = [];

          // Indicador de Macrociclo
          if (week.macro) {
            cells.push(
              <div
                key={`macro-indicator-${weekIndex}`}
                style={{
                  gridColumn: 1,
                  gridRow: `${weekIndex + 1} / span ${week.macro.span}`,
                  backgroundColor: week.macro.color,
                }}
                className="w-[6px] h-full rounded-full shadow-sm justify-self-start"
                title={`Macrociclo: ${week.macro.name}`}
              />,
            );
          }

          // Indicador de Mesociclo
          if (week.meso) {
            cells.push(
              <div
                key={`meso-indicator-${weekIndex}`}
                style={{
                  gridColumn: 1,
                  gridRow: `${weekIndex + 1} / span ${week.meso.span}`,
                  backgroundColor: week.meso.color,
                }}
                className="w-[5px] h-full rounded-full shadow-sm opacity-70 justify-self-end"
                title={`Mesociclo: ${week.meso.name}${week.microName ? ` · Microciclo: ${week.microName}` : ''}`}
              />,
            );
          }

          cells.push(
            ...week.days.map((cell, dayIndex) => (
              <div
                key={cell.dateISO}
                style={{ gridColumn: dayIndex + 2 }} // Columnas 2 a 8 (1 es para los ciclos)
                className="min-w-0 h-full flex flex-col"
              >
                <DayCell
                  cell={cell}
                  dayDetail={dayDetail}
                  onSelectDay={onSelectDay}
                  onExpandDay={onExpandDay}
                  onCreate={onCreate}
                  onCreateFromTemplate={onCreateFromTemplate}
                  onOpenSession={onOpenSession}
                  onMoveEvent={onMoveEvent}
                  onSelectActivity={onSelectActivity}
                  selectedActivityId={selectedActivityId}
                  onDeleteEvent={onDeleteEvent}
                  onDuplicateEvent={onDuplicateEvent}
                />
              </div>
            )),
          );

          const hasSelected = week.days.some((cell) => cell.isSelected);
          if (hasSelected && renderInlineDetail) {
            cells.push(
              <div key={`inline-detail-${weekIndex}`} className="col-span-full my-2">
                {renderInlineDetail()}
              </div>,
            );
          }

          return cells;
        })}
      </div>
    </div>
  );
}

export { MonthGrid as ProgrammingGrid };
