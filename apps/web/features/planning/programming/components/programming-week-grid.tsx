import { cn } from '@/lib/utils/cn';
import { defaultSportColor, isNeutralSportColor } from '@/shared/sports-catalog';
import { Icon, SportGlyph } from '@/shared/ui';
import { useState } from 'react';
import type { ProgrammingDayCell, ProgrammingDayChip } from './programming-view-props';

function WeekDayColumn({
  cell,
  hours,
  hourHeight,
  onSelectDay,

  onOpenSession,
  onCreateFromTemplate,
  onMoveEvent,
  onResizeEvent,
  selectedActivityId,
}: {
  cell: ProgrammingDayCell;
  hours: number[];
  hourHeight: number;
  onSelectDay: (dateISO: string) => void;
  onOpenSession?: (sessionId: string) => void;
  onCreateFromTemplate?: (templateId: string, dateISO: string) => void;
  onMoveEvent?: (eventId: string, targetDateISO: string, targetTimeUtc?: string) => void;
  onResizeEvent?: (eventId: string, startAtUtc: string, durationMin: number) => void;
  selectedActivityId?: string | null;
}) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [dragTarget, setDragTarget] = useState<{
    topPos: number;
    timeLabel: string;
  } | null>(null);

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const effect = e.dataTransfer.effectAllowed;
    if (effect === 'copy' || effect === 'copyLink' || effect === 'copyMove') {
      e.dataTransfer.dropEffect = 'copy';
    } else if (effect === 'link' || effect === 'linkMove') {
      e.dataTransfer.dropEffect = 'link';
    } else if (effect === 'move') {
      e.dataTransfer.dropEffect = 'move';
    } else {
      const types = Array.from(e.dataTransfer.types);
      e.dataTransfer.dropEffect = types.includes('application/json') ? 'copy' : 'move';
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const offsetY = e.clientY - rect.top;
    const totalMinutes = Math.max(
      0,
      Math.min(23 * 60 + 45, Math.floor((offsetY / hourHeight) * 60)),
    );
    const snappedMinutes = Math.round(totalMinutes / 15) * 15;
    const hoursVal = Math.floor(snappedMinutes / 60);
    const minsVal = snappedMinutes % 60;
    const timeLabel = `${String(hoursVal).padStart(2, '0')}:${String(minsVal).padStart(2, '0')}`;
    const topPos = (snappedMinutes / 60) * hourHeight;
    setDragTarget({ topPos, timeLabel });
  };

  return (
    <div
      className={cn(
        'flex-1 relative border-r last:border-r-0 border-[color:var(--color-border-soft)] transition-colors p-0.5',
        cell.isToday
          ? 'bg-[color:var(--color-primary)]/[0.03]'
          : 'hover:bg-[color:var(--color-surface-muted)]/30',
        isDragOver &&
          'bg-[color:var(--color-surface-muted)]/80 border-[color:var(--color-primary)] border-dashed border-r-2',
      )}
      onClick={() => onSelectDay(cell.dateISO)}
      onDragOver={handleDragOver}
      onDragEnter={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
          setIsDragOver(false);
          setDragTarget(null);
        }
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOver(false);
        setDragTarget(null);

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
            const rect = e.currentTarget.getBoundingClientRect();
            const offsetY = e.clientY - rect.top;
            const totalMinutes = Math.max(
              0,
              Math.min(23 * 60 + 45, Math.floor((offsetY / hourHeight) * 60)),
            );
            const snappedMinutes = Math.round(totalMinutes / 15) * 15;
            const hoursVal = Math.floor(snappedMinutes / 60);
            const minsVal = snappedMinutes % 60;
            const timeString = `${String(hoursVal).padStart(2, '0')}:${String(minsVal).padStart(2, '0')}:00Z`;
            onMoveEvent?.(textData, cell.dateISO, timeString);
          }
        }
      }}
    >
      {/* Indicador de línea de hora mientras se arrastra una sesión sobre este día */}
      {isDragOver && dragTarget && (
        <div
          className="absolute left-0 right-0 z-30 pointer-events-none flex items-center"
          style={{
            top: `${dragTarget.topPos}px`,
            transform: 'translateY(-50%)',
          }}
        >
          <div className="h-[2px] w-full bg-[color:var(--color-primary)] shadow-[0_0_10px_rgba(202,255,0,0.9)]" />
          <span className="absolute right-1 bg-[color:var(--color-primary)] text-black text-3xs font-black px-1.5 py-0.5 rounded shadow-md select-none tracking-tight">
            {dragTarget.timeLabel}
          </span>
        </div>
      )}

      {/* Líneas horizontales de las horas y media horas (30 min) para cuadrícula fluida */}
      {hours.map((hour) => (
        <div
          key={hour}
          style={{ height: `${hourHeight}px` }}
          className="w-full border-b border-[color:var(--color-border-soft)] flex flex-col justify-between"
        >
          <div
            style={{ height: `${hourHeight / 2}px` }}
            className="w-full border-b border-dashed border-[color:var(--color-border-soft)]/40"
          />
          <div style={{ height: `${hourHeight / 2}px` }} className="w-full" />
        </div>
      ))}

      {/* Chips de sesión posicionados absolutamente */}
      {cell.chips.map((chip) => (
        <VerticalSessionChip
          key={chip.eventId}
          chip={chip}
          hourHeight={hourHeight}
          onOpenSession={onOpenSession}
          onSelectDay={() => onSelectDay(cell.dateISO)}
          onResizeEvent={onResizeEvent}
          isActivitySelected={
            selectedActivityId != null &&
            (selectedActivityId === chip.activityId || selectedActivityId === chip.eventId)
          }
        />
      ))}
    </div>
  );
}

function VerticalSessionChip({
  chip,
  hourHeight,
  onOpenSession,
  onSelectDay,
  onResizeEvent,
  isActivitySelected,
}: {
  chip: ProgrammingDayChip;
  hourHeight: number;
  onOpenSession?: (sessionId: string) => void;
  onSelectDay: () => void;
  onResizeEvent?: (eventId: string, startAtUtc: string, durationMin: number) => void;
  isActivitySelected?: boolean;
}) {
  const isCompleted = chip.status === 'finished';
  const isDraft = chip.status === 'planned';
  const isPlayable = chip.status === 'planned' && chip.sourceModule === 'TrainingSession';
  const hasValidColor = chip.sportColor && !isNeutralSportColor(chip.sportColor);
  const sportColor = hasValidColor ? chip.sportColor! : defaultSportColor(chip.sport);

  // Si no tiene startAtUtc válido, usamos las 09:00 UTC por defecto.
  const startD = chip.startAtUtc ? new Date(chip.startAtUtc) : new Date();
  if (!chip.startAtUtc) {
    startD.setUTCHours(9, 0, 0, 0);
  }
  const defaultDuration = chip.durationMin || 480;

  const [tempStartOffset, setTempStartOffset] = useState<number>(0);
  const [tempDurationOffset, setTempDurationOffset] = useState<number>(0);

  const startHour = startD.getUTCHours() + startD.getUTCMinutes() / 60;
  const baseTop = startHour * hourHeight;
  const baseHeight = Math.max(28, (defaultDuration / 60) * hourHeight);

  const top = baseTop + tempStartOffset;
  const height = Math.max(28, baseHeight + tempDurationOffset - tempStartOffset);

  const isResizing = tempStartOffset !== 0 || tempDurationOffset !== 0;
  const currentStartMins = Math.round(startHour * 60 + (tempStartOffset / hourHeight) * 60);
  const snappedStartMins = Math.max(0, Math.min(23 * 60, Math.round(currentStartMins / 15) * 15));
  const startH = Math.floor(snappedStartMins / 60);
  const startM = snappedStartMins % 60;
  const liveStartTime = `${String(startH).padStart(2, '0')}:${String(startM).padStart(2, '0')}`;

  const currentDurationMins = Math.max(
    15,
    Math.round(defaultDuration + ((tempDurationOffset - tempStartOffset) / hourHeight) * 60),
  );
  const currentEndMins = Math.min(24 * 60, snappedStartMins + currentDurationMins);
  const endH = Math.floor(currentEndMins / 60);
  const endM = currentEndMins % 60;
  const liveEndTime = `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`;

  const handlePointerDown = (e: React.PointerEvent, edge: 'top' | 'bottom') => {
    e.stopPropagation();
    e.preventDefault();
    const startY = e.clientY;
    const targetEl = e.currentTarget as HTMLElement;
    try {
      targetEl.setPointerCapture(e.pointerId);
    } catch {
      // fallback
    }

    let animationFrameId: number | null = null;

    const handleMove = (ev: PointerEvent) => {
      const deltaY = ev.clientY - startY;
      if (animationFrameId !== null) cancelAnimationFrame(animationFrameId);
      animationFrameId = requestAnimationFrame(() => {
        if (edge === 'bottom') {
          setTempDurationOffset(deltaY);
        } else {
          setTempStartOffset(deltaY);
        }
      });
    };

    const handleUp = (ev: PointerEvent) => {
      if (animationFrameId !== null) cancelAnimationFrame(animationFrameId);
      try {
        if (targetEl.hasPointerCapture(e.pointerId)) {
          targetEl.releasePointerCapture(e.pointerId);
        }
      } catch {
        // fallback
      }
      document.removeEventListener('pointermove', handleMove);
      document.removeEventListener('pointerup', handleUp);

      const deltaY = ev.clientY - startY;
      const deltaMins = Math.round((deltaY / hourHeight) * 60);

      setTempStartOffset(0);
      setTempDurationOffset(0);

      if (deltaMins !== 0 && onResizeEvent) {
        if (edge === 'bottom') {
          const newDuration = Math.max(15, defaultDuration + deltaMins);
          onResizeEvent(chip.eventId, startD.toISOString(), newDuration);
        } else {
          const newStartD = new Date(startD.getTime() + deltaMins * 60000);
          const newDuration = Math.max(15, defaultDuration - deltaMins);
          onResizeEvent(chip.eventId, newStartD.toISOString(), newDuration);
        }
      }
    };

    document.addEventListener('pointermove', handleMove);
    document.addEventListener('pointerup', handleUp);
  };

  // Computar estilos para los 3 estados (Realizada, Planificada, Programada)
  let chipStyleClass =
    'bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)] border-[1.5px] border-[color:var(--color-card-border)]';
  let chipInlineStyle: React.CSSProperties = {};

  if (chip.sport || chip.sportColor) {
    if (isCompleted) {
      // REALIZADA: Fondo blanco, borde sólido 2px del deporte, texto ónix (alineado con session-card.tsx)
      chipStyleClass =
        'bg-[color:var(--color-surface)] border-2 border-solid text-[color:var(--color-text-strong)] shadow-2xs hover:shadow-md';
      chipInlineStyle = { borderColor: sportColor };
    } else if (isDraft) {
      // PLANIFICADA: Fondo tinte suave, borde punteado 1.5px del deporte, texto/icono teñidos
      chipStyleClass = 'border-[1.5px] border-dashed shadow-2xs hover:shadow-md';
      chipInlineStyle = {
        backgroundColor: `color-mix(in oklch, ${sportColor} 12%, transparent)`,
        borderColor: sportColor,
        // El color va en el FONDO y el BORDE, nunca en la tinta: un icono del mismo
        // color que su fondo no se ve.
        color: 'var(--color-on-zone)',
      };
    } else {
      // PROGRAMADA: Fondo de superficie (sin color sólido del deporte), icono del color del deporte
      chipStyleClass =
        'bg-[color:var(--color-surface)] border border-[color:var(--color-border-soft)] text-[color:var(--color-text-strong)] shadow-2xs hover:shadow-md';
      chipInlineStyle = {};
    }
  }

  const isShort = height < 44;

  return (
    <button
      type="button"
      key={chip.eventId}
      onClick={(e) => {
        e.stopPropagation();
        onSelectDay?.();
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
      className={cn(
        'absolute left-1 right-1 rounded-lg px-2 py-1 flex flex-col items-start justify-start gap-1 transition-[shadow,border-color,background-color] duration-150 hover:-translate-y-[1px] focus:outline-none cursor-grab active:cursor-grabbing overflow-hidden',
        chipStyleClass,
      )}
      style={{
        top: `${top}px`,
        height: `${height}px`,
        zIndex: tempStartOffset || tempDurationOffset ? 40 : 10,
        ...chipInlineStyle,
        ...(isActivitySelected
          ? {
              boxShadow: `inset 0 0 0 1.5px color-mix(in srgb, ${chip.sportColor || 'var(--color-primary)'} 50%, transparent)`,
              backgroundColor: `color-mix(in srgb, ${chip.sportColor || 'var(--color-surface-muted)'} 6%, var(--color-surface))`,
            }
          : {}),
      }}
    >
      {/* Handle top */}
      <div
        className="absolute top-0 left-0 right-0 h-2 cursor-ns-resize z-20 hover:bg-black/10 transition-colors"
        onPointerDown={(e) => handlePointerDown(e, 'top')}
      />

      {/* Badge con horario en directo durante el ajuste de duración/hora */}
      {isResizing && (
        <div className="absolute top-1.5 right-1.5 z-30 bg-black/90 text-[color:var(--color-primary)] text-3xs font-black px-1.5 py-0.5 rounded shadow-md pointer-events-none select-none">
          {liveStartTime} – {liveEndTime} ({currentDurationMins}m)
        </div>
      )}

      <div className={cn('flex items-center gap-1.5 w-full min-w-0', isShort && 'h-full')}>
        {chip.sport ? (
          isCompleted ? (
            // Tile badge para REALIZADA (alineado con session-card.tsx: sportColor bg + icono blanco)
            <span
              className="inline-flex size-[24px] shrink-0 items-center justify-center rounded-md shadow-2xs"
              style={{ backgroundColor: sportColor }}
            >
              <SportGlyph name={chip.sport} size={14} className="text-white" />
            </span>
          ) : isDraft ? (
            // Icono teñido para PLANIFICADA
            <SportGlyph
              name={chip.sport}
              size={15}
              style={{ color: 'var(--color-on-zone)' }}
              className="shrink-0"
            />
          ) : (
            // Icono del color del deporte para PROGRAMADA
            <SportGlyph
              name={chip.sport}
              size={15}
              className="shrink-0"
              style={{ color: sportColor }}
            />
          )
        ) : (
          <Icon
            name="calendar"
            size={14}
            className="shrink-0 text-[color:var(--color-text-strong)]"
          />
        )}

        <div className="flex flex-col min-w-0 flex-1 text-left">
          <span
            className={cn(
              'text-xs font-extrabold truncate leading-tight w-full',
              'text-[color:var(--color-text-strong)]',
            )}
          >
            {chip.title || chip.primaryLabel}
          </span>
          {!isShort && (chip.primaryLabel || chip.secondaryLabel) && (
            <span className="text-2xs font-semibold truncate leading-tight w-full mt-0.5 text-[color:var(--color-text-muted)]">
              {chip.primaryLabel && chip.title ? chip.primaryLabel : chip.secondaryLabel}
            </span>
          )}
        </div>

        {isPlayable && (
          <button
            type="button"
            className="flex shrink-0 items-center justify-center p-1 rounded-full text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-primary)] transition-colors cursor-pointer -mr-1"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onOpenSession?.(chip.sessionId ?? chip.eventId);
            }}
            title="Programar sesión"
          >
            <Icon name="play" size={16} className="ml-[1px]" />
          </button>
        )}
      </div>

      {/* Handle bottom */}
      <div
        className="absolute bottom-0 left-0 right-0 h-2 cursor-ns-resize z-20 hover:bg-black/10 transition-colors"
        onPointerDown={(e) => handlePointerDown(e, 'bottom')}
      />
    </button>
  );
}

export function WeekTimeGridBody({
  week,
  hourHeight,
  onSelectDay,
  onOpenSession,
  onCreateFromTemplate,
  onMoveEvent,
  onResizeEvent,
  selectedActivityId,
}: {
  week?: ProgrammingDayCell[];
  hourHeight: number;
  onSelectDay: (dateISO: string) => void;
  onOpenSession?: (sessionId: string) => void;
  onCreateFromTemplate?: (templateId: string, dateISO: string) => void;
  onMoveEvent?: (eventId: string, targetDateISO: string) => void;
  onResizeEvent?: (eventId: string, startAtUtc: string, durationMin: number) => void;
  selectedActivityId?: string | null;
}) {
  const hours = Array.from({ length: 24 }, (_, i) => i); // 00:00 to 23:00

  // Calculate current time position for the "Ahora" line
  const now = new Date();
  const currentHour = now.getHours();
  const currentMinute = now.getMinutes();

  // Show "Ahora" line if we're within 00:00 and 23:00 (always true)
  const showNowLine = true;
  const nowTopPos = (currentHour + currentMinute / 60) * hourHeight;

  return (
    <div className="relative flex w-full" style={{ minHeight: `${24 * hourHeight}px` }}>
      {/* Columna de horas */}
      <div className="w-12 shrink-0 border-r border-[color:var(--color-border-soft)] relative z-10 bg-[color:var(--color-surface)]">
        {hours.map((hour) => (
          <div
            key={hour}
            style={{ height: `${hourHeight}px` }}
            className="w-full border-b border-[color:var(--color-border-soft)] flex items-center justify-center relative"
          >
            <span className="text-2xs font-bold text-[color:var(--color-text-muted)] select-none">
              {String(hour).padStart(2, '0')}:00
            </span>
          </div>
        ))}
        {showNowLine && (
          <div
            className="absolute left-0 w-full flex items-center justify-center pointer-events-none z-30"
            style={{ top: `${nowTopPos}px`, transform: 'translateY(-50%)' }}
          >
            <span className="bg-[color:var(--color-primary)] text-black text-3xs font-black px-1.5 py-0.5 rounded-full shadow-xs tracking-tight select-none">
              {'Ahora'}
            </span>
          </div>
        )}
      </div>

      {/* Grid de días */}
      <div className="flex flex-1 relative">
        {/* Línea horizontal de "Ahora" brillante */}
        {showNowLine && (
          <div
            className="absolute left-0 right-0 h-[2px] bg-[color:var(--color-primary)] shadow-[0_0_8px_rgba(202,255,0,0.6)] z-20 pointer-events-none"
            style={{ top: `${nowTopPos}px` }}
          />
        )}

        {week?.map((cell) => (
          <WeekDayColumn
            key={cell.dateISO}
            cell={cell}
            hours={hours}
            hourHeight={hourHeight}
            onSelectDay={onSelectDay}
            onOpenSession={onOpenSession}
            onCreateFromTemplate={onCreateFromTemplate}
            onMoveEvent={onMoveEvent}
            onResizeEvent={onResizeEvent}
            selectedActivityId={selectedActivityId}
          />
        ))}
      </div>
    </div>
  );
}
