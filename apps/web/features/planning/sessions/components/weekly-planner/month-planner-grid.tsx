import { cn } from '@/lib/utils/cn';
import { SportGlyph } from '@/shared/ui';
import { Plus } from 'lucide-react';
import type { WeeklyPlannerViewProps } from '../weekly-planner-view-props';
import { useSportColorResolver, useSportGlyphResolver } from './planner-atoms';

const WEEKDAY_LABELS = ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'];

export function MonthPlannerGrid({
  sessions,
  todayIndex,
  onSelectSession,
  onCreateSession,
  onMoveSessionToDate,
  monthAnchorISO,
  onDragOverDay,
  onDragStateChange,
}: {
  sessions: WeeklyPlannerViewProps['sessions'];
  todayIndex: number;
  onSelectSession?: (id: string) => void;
  onCreateSession?: (item?: never, dayIndex?: number, dateISO?: string) => void;
  onMoveSession?: (sessionId: string, targetDayIndex: number) => void;
  /** Mover a una fecha concreta: es lo que necesita el mes. */
  onMoveSessionToDate?: (sessionId: string, dateISO: string) => void;
  /** Lunes ISO de la semana visible; de ahí sale el mes que se pinta. */
  monthAnchorISO?: string;
  onDragOverDay?: () => void;
  onDragStateChange?: (
    dragging: boolean,
    session?: WeeklyPlannerViewProps['sessions'][number],
  ) => void;
}) {
  const resolveColor = useSportColorResolver();
  const resolveGlyph = useSportGlyphResolver();

  /* REJILLA DEL MES CON FECHAS REALES.
   *
   * Antes: 35 celdas donde `dayNum = (i % 31) + 1` y `dayIdx = i % 7`, y las sesiones se
   * filtraban por `s.dayIndex === dayIdx`. Es decir, se casaba por DÍA DE LA SEMANA: una
   * sesión del miércoles se pintaba en los cinco miércoles del mes, y al soltarla en una
   * celda se movía "a los miércoles", no a esa fecha. Además "hoy" solo podía caer en la
   * primera fila y los números de día no eran los del mes.
   *
   * Ahora cada celda tiene su fecha ISO: se arranca en el día 1 del mes del ancla, se
   * rellena hacia atrás hasta el lunes anterior y se cubren semanas completas (35 o 42
   * celdas, según el mes).
   */
  const anchor = monthAnchorISO ? new Date(`${monthAnchorISO}T00:00:00`) : new Date();
  const year = anchor.getFullYear();
  const month = anchor.getMonth();
  const firstOfMonth = new Date(year, month, 1);
  const leadingDays = (firstOfMonth.getDay() + 6) % 7; // 0 = lunes
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const totalCells = Math.ceil((leadingDays + daysInMonth) / 7) * 7;
  const toISO = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const todayISO = toISO(new Date());

  const days = Array.from({ length: totalCells }, (_, i) => {
    const date = new Date(year, month, 1 - leadingDays + i);
    const iso = toISO(date);
    return {
      cellIndex: i,
      iso,
      dayNum: date.getDate(),
      inMonth: date.getMonth() === month,
      isToday: iso === todayISO,
      // Cada sesión cae en UNA celda: la de su fecha.
      sessions: sessions.filter((s) => s.date === iso),
    };
  });

  return (
    <div className="flex h-full w-full flex-col gap-2.5 overflow-hidden rounded-[16px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-3.5 shadow-xs">
      {/* Day names header */}
      <div className="grid grid-cols-7 gap-2 pb-1.5 border-b border-[color:var(--color-border)] text-center">
        {WEEKDAY_LABELS.map((d) => (
          <span
            key={d}
            className="text-xs font-extrabold tracking-wider text-[color:var(--color-text-muted)]"
          >
            {d}
          </span>
        ))}
      </div>
      {/* 35 Cell Calendar Grid */}
      {/* Filas automáticas: un mes ocupa 5 o 6 semanas según dónde caiga el día 1. Con
          `grid-rows-5` fijo, la sexta semana se salía de la rejilla. */}
      <div className="grid flex-1 auto-rows-fr grid-cols-7 gap-2 overflow-y-auto pr-0.5">
        {days.map((cell) => (
          <div
            key={cell.cellIndex}
            onClick={() => onCreateSession?.(undefined, undefined, cell.iso)}
            // Igual que en la vista semanal: la celda es zona válida (soltar aquí mueve) y
            // corta el evento para que no lo recoja el modo papelera.
            data-planner-dayzone="true"
            onDragOver={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onDragOverDay?.();
            }}
            onDrop={(e) => {
              e.preventDefault();
              e.stopPropagation();
              const raw = e.dataTransfer.getData('application/json');
              if (raw) {
                try {
                  const payload = JSON.parse(raw);
                  if (payload.type === 'move-session' && payload.session?.id) {
                    // A LA FECHA de la celda, no a su día de la semana.
                    onMoveSessionToDate?.(payload.session.id, cell.iso);
                  } else if (payload.type === 'library-item' && payload.item) {
                    onCreateSession?.(payload.item, undefined, cell.iso);
                  } else {
                    onCreateSession?.(payload, undefined, cell.iso);
                  }
                } catch {
                  onCreateSession?.(undefined, undefined, cell.iso);
                }
              }
            }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ')
                onCreateSession?.(undefined, undefined, cell.iso);
            }}
            className={cn(
              'group relative flex flex-col gap-1.5 rounded-[12px] border p-2 text-left transition-all duration-200 cursor-pointer min-h-[72px]',
              cell.isToday
                ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)]/60 shadow-2xs'
                : 'border-[color:var(--color-border)] bg-[color:var(--color-surface-inset)] hover:border-[color:var(--color-label)] hover:bg-[color:var(--color-surface)]',
              // Los días de relleno (mes anterior/siguiente) se atenúan: siguen siendo
              // fechas válidas para soltar, pero no pertenecen al mes que se está viendo.
              !cell.inMonth && 'opacity-45',
            )}
          >
            <div className="flex items-center justify-between">
              <span
                className={cn(
                  'text-xs font-extrabold',
                  cell.isToday
                    ? 'flex size-[22px] items-center justify-center rounded-full bg-[color:var(--color-primary)] text-[color:var(--color-on-primary)] shadow-2xs'
                    : 'text-[color:var(--color-text-strong)]',
                )}
              >
                {cell.dayNum}
              </span>
              <Plus
                size={12}
                className="opacity-0 group-hover:opacity-100 text-[color:var(--color-text-muted)] transition-opacity"
              />
            </div>

            {/* Clear, Spacious Session Cards in Month Cells */}
            <div className="flex flex-col gap-1.5 overflow-hidden">
              {cell.sessions.map((s) => (
                <div
                  key={s.id}
                  draggable={true}
                  onDragStart={(e) => {
                    e.dataTransfer.setData(
                      'application/json',
                      JSON.stringify({ type: 'move-session', session: s }),
                    );
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setDragImage(e.currentTarget, 18, 18);
                    onDragStateChange?.(true, s);
                  }}
                  onDragEnd={() => onDragStateChange?.(false)}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectSession?.(s.id);
                  }}
                  className="group/item flex items-center gap-2 rounded-[8px] bg-[color:var(--color-surface)] border border-[color:var(--color-border)] p-1.5 transition-all duration-200 hover:border-[color:var(--color-label)] hover:shadow-xs cursor-grab active:cursor-grabbing"
                >
                  <span
                    className="flex size-[26px] shrink-0 items-center justify-center rounded-[7px] text-white shadow-2xs transition-transform group-hover/item:scale-110"
                    style={{
                      backgroundColor: resolveColor(s.sportId ?? 'running'),
                    }}
                  >
                    <SportGlyph
                      name={resolveGlyph(s.sportId ?? 'running') as never}
                      size={14}
                      className="text-white"
                    />
                  </span>
                  <div className="flex flex-col min-w-0 flex-1">
                    <span className="truncate text-xs font-bold leading-tight text-[color:var(--color-text-strong)] group-hover/item:text-[color:var(--color-olive)]">
                      {s.title}
                    </span>
                    {s.detail && (
                      <span className="truncate text-2xs font-medium text-[color:var(--color-text-muted)]">
                        {s.detail}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
