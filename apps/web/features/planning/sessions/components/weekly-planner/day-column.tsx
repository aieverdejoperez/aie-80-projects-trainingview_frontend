import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import { Button } from '@/shared/ui';
import { Moon, Plus } from 'lucide-react';
import { useState } from 'react';
import type { WeeklyPlannerViewProps } from '../weekly-planner-view-props';
import { LoadLabel } from './planner-atoms';
import { SessionCard } from './session-card';

export function DayColumn({
  dayLabel,
  dayNumber,
  dayIndex,
  isToday,
  load,
  sessions,
  selectedSessionId,
  onSelectSession,
  onCreateSession,
  onMoveSession,
  onDragOverDay,
  onDragStateChange,
}: {
  dayLabel: string;
  dayNumber?: number;
  dayIndex: number;
  isToday?: boolean;
  load?: number;
  /** Se llama mientras el puntero arrastra POR ENCIMA de este día. */
  onDragOverDay?: () => void;
  onDragStateChange?: (
    dragging: boolean,
    session?: WeeklyPlannerViewProps['sessions'][number],
  ) => void;
  sessions: WeeklyPlannerViewProps['sessions'];
  selectedSessionId?: string | null;
  onSelectSession?: (id: string) => void;
  onCreateSession?: (
    item?: WeeklyPlannerViewProps['libraryItems'] extends (infer U)[] ? U : never,
    dayIndex?: number,
  ) => void;
  onMoveSession?: (sessionId: string, targetDayIndex: number) => void;
}) {
  const dict = useDict(PLANNING_DICTIONARIES);
  const [isDragOver, setIsDragOver] = useState(false);
  // Un día sin sesiones ES un día de descanso, sea cual sea. Estaba clavado al jueves
  // (`dayIndex === 3`) porque es el día que descansa la maqueta de Figma: con datos reales
  // eso significaba que el resto de días vacíos no decían nada.
  const isRest = sessions.length === 0;

  return (
    <div
      className={cn(
        // Figma 18869:31652 — columna compacta: 12px de radio, 8px de padding y 9px de
        // separación interna (antes 18px/10px/10px, que inflaba toda la fila de días).
        'flex min-w-0 flex-1 flex-col gap-2 rounded-[12px] border p-2 transition-all duration-200 ease-out',
        isDragOver
          ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)] ring-2 ring-[color:var(--color-primary)]/50 scale-[1.01] shadow-md'
          : // Figma 18869:31623 (hoy) / 18869:31652 (resto): 1px lima + fondo lima
            // suave para hoy; el resto de días llevan fondo gris inset, no blanco
            // (las tarjetas de sesión son las que van en blanco encima).
            isToday
            ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)] shadow-2xs'
            : 'border-[color:var(--color-border)] bg-[color:var(--color-surface-inset)] hover:border-[color:var(--color-label)]',
      )}
      onDragOver={(e) => {
        e.preventDefault();
        // `stopPropagation` es lo que permite distinguir "dentro de un día" de "fuera":
        // el contenedor de la rejilla sólo recibe el dragover cuando el puntero NO está
        // sobre ninguna columna, y entonces activa el modo papelera.
        e.stopPropagation();
        onDragOverDay?.();
        if (!isDragOver) setIsDragOver(true);
      }}
      // Zona de día: soltar aquí MUEVE (ver DAY_ZONE_ATTR).
      data-planner-dayzone="true"
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        // SIN esto, el `drop` seguía burbujeando hasta el handler de "fuera de los días" y
        // soltar dentro de un día movía la sesión Y abría el diálogo de tirarla.
        e.stopPropagation();
        setIsDragOver(false);
        const raw = e.dataTransfer.getData('application/json');
        if (raw) {
          try {
            const payload = JSON.parse(raw);
            if (payload.type === 'move-session' && payload.session?.id) {
              onMoveSession?.(payload.session.id, dayIndex);
            } else if (payload.type === 'library-item' && payload.item) {
              onCreateSession?.(payload.item, dayIndex);
            } else {
              onCreateSession?.(payload, dayIndex);
            }
          } catch {
            onCreateSession?.(undefined, dayIndex);
          }
        } else {
          onCreateSession?.(undefined, dayIndex);
        }
      }}
    >
      {/* Cabecera del día — Figma 18869:31624 (hoy) / 18869:31653 (resto): la etiqueta
          va en gris salvo el día de hoy, y el número en Montserrat extrabold. */}
      <div className="flex items-center justify-between px-0.5">
        <div className="flex items-center gap-1.5">
          <span
            className={cn(
              'text-2xs font-bold uppercase tracking-wide',
              isToday ? 'text-[color:var(--color-text-strong)]' : 'text-[color:var(--color-label)]',
            )}
          >
            {dayLabel}
          </span>
          {isToday ? (
            <span className="flex size-[22px] items-center justify-center rounded-full bg-[color:var(--color-primary)] font-[family-name:var(--font-display)] text-2xs font-extrabold text-[color:var(--color-on-primary)]">
              {dayNumber ?? '—'}
            </span>
          ) : (
            <span className="font-[family-name:var(--font-display)] text-xs font-extrabold text-[color:var(--color-text-strong)]">
              {dayNumber ?? '—'}
            </span>
          )}
        </div>
        <LoadLabel load={load} />
      </div>

      {/* Lista de sesiones: scrollea DENTRO de la columna (`min-h-0` + `overflow-y-auto`).
          Sin esto, un día con varias sesiones desbordaba la columna y las últimas tarjetas
          quedaban cortadas sin forma de alcanzarlas. */}
      {sessions.length > 0 && (
        <div className="flex min-h-0 flex-col gap-1.5 overflow-y-auto">
          {sessions.map((s) => (
            <SessionCard
              key={s.id}
              session={s}
              isSelected={s.id === selectedSessionId}
              onSelect={() => onSelectSession?.(s.id)}
              onDragStateChange={onDragStateChange}
            />
          ))}
        </div>
      )}

      {/* Rest day card */}
      {isRest && (
        <div
          className={cn(
            // Figma 18869:31716 — tarjeta de descanso: borde discontinuo, 10px de radio
            // y 17px de padding vertical; antes era una caja sólida de 14px con py-5.
            // Fondo transparente en los dos estados: el descanso deja ver el gris de la
            // columna en vez de pintarse en blanco. Un día vacío no tiene que destacar por
            // encima de los días que sí tienen entrenamiento — las tarjetas blancas son
            // para las sesiones reales.
            'flex flex-col items-center justify-center gap-1.5 rounded-[10px] border border-dashed bg-transparent py-3 text-center',
            isToday ? 'border-[color:var(--color-primary)]' : 'border-[color:var(--color-border)]',
          )}
        >
          <Moon
            size={14}
            strokeWidth={1.75}
            className={
              isToday ? 'text-[color:var(--color-text-strong)]' : 'text-[color:var(--color-label)]'
            }
          />
          <span
            className={cn(
              'text-2xs font-semibold',
              isToday ? 'text-[color:var(--color-text-strong)]' : 'text-[color:var(--color-label)]',
            )}
          >
            {dict.calendar.rest}
          </span>
        </div>
      )}

      {/* Zona de soltar — Figma 18869:31649: ocupa el hueco restante de la columna
          (flex-1) en vez de una caja fija de 120px, con borde discontinuo de 1px igual
          en todos los días. El hover es neutro, nunca lima. */}
      <Button
        variant="ghost"
        eventId="planning.session.create"
        onClick={() => onCreateSession?.(undefined, dayIndex)}
        className={cn(
          'group/drop flex h-auto min-h-[56px] w-full flex-1 cursor-pointer flex-col items-center justify-center gap-1 rounded-[9px] border border-dashed px-2 py-2.5 text-2xs font-medium transition-all duration-200',
          isDragOver
            ? 'border-[color:var(--color-label)] bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] shadow-2xs'
            : 'border-[color:var(--color-border)] bg-transparent text-[color:var(--color-label)] hover:border-[color:var(--color-label)] hover:bg-[color:var(--color-surface)] hover:text-[color:var(--color-text-strong)]',
        )}
      >
        {/* En reposo dice "Soltar" (es la diana del arrastre); al pasar el ratón pasa a
            "Añadir actividad", que es lo que hace el clic: abrir la mini ventana de sesión
            con la fecha de ESE día. Se resuelve con `group-hover`, sin estado. */}
        <div className="flex items-center gap-1.5">
          <Plus size={14} strokeWidth={2} />
          <span className="group-hover/drop:hidden">{dict.calendar.drop_here}</span>
          <span className="hidden group-hover/drop:inline">{dict.calendar.add_activity}</span>
        </div>
      </Button>
    </div>
  );
}
