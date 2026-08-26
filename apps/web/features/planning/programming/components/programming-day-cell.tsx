'use client';
import { cn } from '@/lib/utils/cn';
import { SessionDayColumn } from '@/shared/ui';
import { useState } from 'react';
import type { ProgrammingDayCell, ProgrammingDayDetailVM } from './programming-view-props';

import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Copy, Plus, Trash2 } from 'lucide-react';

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
  onDeleteEvent,
  onDuplicateEvent,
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
  onDeleteEvent?: (eventId: string) => void;
  onDuplicateEvent?: (eventId: string) => void;
}) {
  const isMuted = !cell.inCurrentMonth;
  const isSelected = cell.isSelected;
  const [isDragOver, setIsDragOver] = useState(false);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    eventId?: string;
  } | null>(null);

  const chipsToRender = cell.chips;

  return (
    <>
      {/* Context Menu Dropdown */}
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

      <SessionDayColumn
        data-component-id="CMP-R011.C001-CAL-DayCell"
        data-selected={isSelected}
        className="group cursor-pointer"
        selected={isSelected}
        muted={isMuted}
        dropActive={isDragOver}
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
          const types = Array.from(e.dataTransfer.types);
          if (types.includes('application/json') || types.includes('text/plain')) {
            // We allow both, but since library item sets both and has 'copy', we must not force 'move' if it's a library item.
            // Since we can't inspect the data in dragOver, we just set the effect based on the presence of JSON type or fallback.
            // Wait, SessionChip sets ONLY text/plain. So if it ONLY has text/plain, it's a move.
            if (types.includes('application/json')) {
              e.dataTransfer.dropEffect = 'copy';
            } else {
              e.dataTransfer.dropEffect = 'move';
            }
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

          let processed = false;
          try {
            const jsonStr = e.dataTransfer.getData('application/json');
            if (jsonStr) {
              const data = JSON.parse(jsonStr);
              if (data.type === 'library-item' && data.item) {
                onCreateFromTemplate?.(data.item.id, cell.dateISO);
                processed = true;
                return;
              }
            }
          } catch (err) {
            // ignore
          }

          if (processed) return;

          const textData = e.dataTransfer.getData('text/plain');
          if (textData) {
            try {
              const data = JSON.parse(textData);
              if (data.type === 'library-item' && data.item) {
                onCreateFromTemplate?.(data.item.id, cell.dateISO);
                return;
              }
            } catch {
              // Not JSON, treat as eventId
              onMoveEvent?.(textData, cell.dateISO);
            }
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
    </>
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
