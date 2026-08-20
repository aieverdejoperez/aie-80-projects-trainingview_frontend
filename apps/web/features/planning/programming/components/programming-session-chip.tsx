'use client';
import { cn } from '@/lib/utils/cn';
import { SessionCard } from '@/shared/ui';
import { programmingChipToSessionCard } from './programming-view-props';
import type { ProgrammingDayChip, ProgrammingDayDetailVM } from './programming-view-props';

export function SessionChip({
  chip,
  onClick,
  onOpenSession,
  isActivitySelected,
}: {
  chip: ProgrammingDayChip;
  isSelected?: boolean;
  dayDetail?: ProgrammingDayDetailVM | null;
  onClick: (e: React.MouseEvent<HTMLElement>) => void;
  onOpenSession?: (sessionId: string) => void;
  onSelectActivity?: (activityId: string) => void;
  isActivitySelected?: boolean;
}) {
  return (
    <div data-event-id={chip.eventId} className="contents">
      <SessionCard
        // Sin título, el chip se queda con su código de deporte. Antes caía a un mapa de
        // nombres escrito a mano dentro del propio view —el que se ha retirado con la barra
        // de resumen—, que es la lista de deportes que el front no debe decidir.
        density="compact"
        session={programmingChipToSessionCard(chip, chip.title || chip.sport || '')}
        onClick={(e) => {
          onClick(e);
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
        className={cn(
          'cursor-grab active:cursor-grabbing hover:bg-[color:var(--color-surface-muted)]/70',
        )}
        style={
          isActivitySelected
            ? {
                boxShadow: `inset 0 0 0 1.5px color-mix(in srgb, ${chip.sportColor || 'var(--color-primary)'} 50%, transparent)`,
                backgroundColor: `color-mix(in srgb, ${chip.sportColor || 'var(--color-surface-muted)'} 6%, var(--color-surface))`,
              }
            : undefined
        }
      />
    </div>
  );
}

// ── Sidebar de detalle del día ───────────────────────────────────────────────────
