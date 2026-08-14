'use client';
import { SessionCard } from '@/shared/ui';
import { calendarChipToSessionCard } from './calendar-view-props';
import type { CalendarDayChip, CalendarDayDetailVM } from './calendar-view-props';

export function SessionChip({
  chip,
  onClick,
  onOpenSession,
}: {
  chip: CalendarDayChip;
  isSelected?: boolean;
  dayDetail?: CalendarDayDetailVM | null;
  onClick: (e: React.MouseEvent<HTMLElement>) => void;
  onOpenSession?: (sessionId: string) => void;
  onSelectActivity?: (activityId: string) => void;
}) {
  return (
    <SessionCard
      // Sin título, el chip se queda con su código de deporte. Antes caía a un mapa de
      // nombres escrito a mano dentro del propio view —el que se ha retirado con la barra
      // de resumen—, que es la lista de deportes que el front no debe decidir.
      density="compact"
      session={calendarChipToSessionCard(chip, chip.title || chip.sport || '')}
      onClick={(e) => {
        onClick(e);
        const targetId = chip.sessionId || chip.activityId || chip.eventId;
        if (targetId) {
          onOpenSession?.(targetId);
        }
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        e.preventDefault();
        const targetId = chip.sessionId || chip.activityId || chip.eventId;
        if (targetId) {
          onOpenSession?.(targetId);
        }
      }}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', chip.eventId);
        e.dataTransfer.effectAllowed = 'move';
      }}
      className="cursor-grab active:cursor-grabbing"
    />
  );
}

// ── Sidebar de detalle del día ───────────────────────────────────────────────────
