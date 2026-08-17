'use client';
import { cn } from '@/lib/utils/cn';
import { SessionDayColumn } from '@/shared/ui';
import { useState } from 'react';
import type { ProgrammingDayCell, ProgrammingDayDetailVM } from './programming-view-props';

import { SessionChip } from './programming-session-chip';

export function DayCell({
  cell,
  dayDetail,
  onSelectDay,
  onExpandDay,
  onCreate,
  onCreateFromTemplate,
  onOpenSession,
  onMoveEvent,
  onSelectActivity,
  selectedActivityId,
}: {
  cell: ProgrammingDayCell;
  dayDetail: ProgrammingDayDetailVM | null;
  onSelectDay: (dateISO: string) => void;
  onExpandDay: (dateISO: string) => void;
  onCreate: (dateISO?: string) => void;
  onCreateFromTemplate?: (templateId: string, dateISO: string) => void;
  onOpenSession: (sessionId: string) => void;
  onMoveEvent?: (eventId: string, targetDateISO: string) => void;
  onSelectActivity?: (activityId: string | null) => void;
  selectedActivityId?: string | null;
}) {
  const isMuted = !cell.inCurrentMonth;
  const isSelected = cell.isSelected;
  const [isDragOver, setIsDragOver] = useState(false);

  const chipsToRender = cell.chips;

  return (
    <SessionDayColumn
      data-component-id="CMP-R011.C001-CAL-DayCell"
      data-selected={isSelected}
      className="group cursor-pointer"
      selected={isSelected}
      muted={isMuted}
      dropActive={isDragOver}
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
        } catch (err) {
          // ignore
        }

        const eventId = e.dataTransfer.getData('text/plain');
        if (eventId) {
          onMoveEvent?.(eventId, cell.dateISO);
        }
      }}
      header={
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelectDay(cell.dateISO);
            onSelectActivity?.(null);
          }}
          className={cn(
            'flex size-7 items-center justify-center text-sm font-extrabold transition-all focus:outline-none',
            cell.isToday
              ? 'rounded-full bg-[color:var(--color-primary)] text-[color:var(--color-on-primary)] shadow-xs'
              : 'text-[color:var(--color-text-faint)] hover:text-[color:var(--color-text-strong)]',
          )}
        >
          {cell.dayNumber}
        </button>
      }
      footer={
        /* Botón "+" para añadir sesión (Figma 17152:25441 - SVG vectorial exacto con gris más visible) */
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onCreate(cell.dateISO);
            onSelectActivity?.(null);
          }}
          className="mt-auto flex h-[29px] w-full items-center justify-center rounded-[7.5px] border-[1.5px] border-dashed border-[color:var(--color-border)] text-[color:var(--color-text-muted)] hover:border-[color:var(--color-surface-inverse)] hover:text-[color:var(--color-surface-inverse)] focus:outline-none transition-all duration-150"
        >
          <svg
            width="9"
            height="9"
            viewBox="0 0 8 8"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="shrink-0"
          >
            <path
              d="M3.365 7.215V4.185H0.335V3.03H3.365V0H4.535V3.03H7.565V4.185H4.535V7.215H3.365Z"
              fill="currentColor"
            />
          </svg>
        </button>
      }
    >
      {chipsToRender.map((chip) => (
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
            onSelectActivity?.(null);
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
    </SessionDayColumn>
  );
}

/**
 * La cajita de sesión del programmingio = la cajita COMPARTIDA (`shared/ui`) más el arrastre.
 *
 * El drag-and-drop se queda aquí y no baja al componente compartido a propósito: mover una
 * sesión de día es una operación de la REJILLA del programmingio —hay un origen y un destino, y
 * el destino es la celda—, no algo que una cajita sepa hacer por sí sola. La ficha del
 * atleta enseña las mismas cajitas y ahí no se arrastra nada.
 */
