// figma-frame: https://www.figma.com/design/YYxnM1ZL3VM9VXW3c0NPYj/TrainingView?node-id=18308-12948
// weekly-planner-view.tsx — Planificador Semanal / Mensual 1:1 Figma (Micro-Animaciones Premium + Drag & Drop Interactivo + Reordenación de Tarjetas entre Días)

'use client';

import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import { defaultSportColor, sportGlyphForCode } from '@/shared/sports-catalog';
import { Button, SportGlyph } from '@/shared/ui';
import {
  Bell,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  Columns3,
  Layers,
  Moon,
  Plus,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { WeeklyPlannerViewProps } from './weekly-planner-view-props';

const WEEKDAY_LABELS = ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'];
const WEEKDAY_SHORT = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

// ─── Sport color / glyph mapping ──────────────────────────────────────────────
// El mapa código→glifo NO se reescribe aquí: la fuente única es
// `shared/sports-catalog/sport-presentation.ts`, que ya normaliza códigos (es/en) y cubre
// el catálogo entero. Había tres copias de ese mismo objeto por la app y cada una se
// quedaba corta por su lado.
function getSportGlyph(sportId: string) {
  return sportGlyphForCode(sportId) ?? 'running';
}

function getSportColor(sportId: string): string {
  return defaultSportColor(sportId);
}

// ─── Sub-components ────────────────────────────────────────────────────────────

function TssLabel({ tss }: { tss?: number }) {
  if (!tss) return <span className="text-2xs font-medium text-[color:var(--color-label)]">—</span>;
  return (
    // Figma 18869:31629 — pill 10px semibold, sin animación de hover (es un dato, no un control).
    <span className="rounded-full bg-[color:var(--color-surface)] px-2 py-[3px] text-2xs font-semibold text-[color:var(--color-label)]">
      {tss} TSS
    </span>
  );
}

/**
 * Grip de arrastre — Figma 18869:31638-31646: rejilla 2×3 de cuadrados de 3px con
 * `rx=1.5` (9×15 en total). Sustituye a los `circle r=1` de 2px, que a tamaño real
 * eran casi invisibles. El color se hereda con `currentColor`.
 */
function GripDots({ className }: { className?: string }) {
  return (
    <svg
      width="9"
      height="15"
      viewBox="0 0 9 15"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <rect width="3" height="3" rx="1.5" />
      <rect x="6" width="3" height="3" rx="1.5" />
      <rect y="6" width="3" height="3" rx="1.5" />
      <rect x="6" y="6" width="3" height="3" rx="1.5" />
      <rect y="12" width="3" height="3" rx="1.5" />
      <rect x="6" y="12" width="3" height="3" rx="1.5" />
    </svg>
  );
}

function SessionCard({
  session,
  isSelected,
  onSelect,
  onDragStateChange,
}: {
  session: WeeklyPlannerViewProps['sessions'][number];
  isSelected: boolean;
  onSelect: () => void;
  /** Avisa al planificador de que esta tarjeta empieza (true) o termina (false) de arrastrarse. */
  onDragStateChange?: (
    dragging: boolean,
    session?: WeeklyPlannerViewProps['sessions'][number],
  ) => void;
}) {
  const sportColor = getSportColor(session.sportId ?? 'running');
  const [isDragging, setIsDragging] = useState(false);

  return (
    <div
      role="button"
      tabIndex={0}
      draggable={true}
      onDragStart={(e) => {
        e.dataTransfer.setData(
          'application/json',
          JSON.stringify({ type: 'move-session', session }),
        );
        e.dataTransfer.effectAllowed = 'move';
        // Fantasma de arrastre: la tarjeta ENTERA como imagen, en vez del recorte
        // translúcido y descuadrado que genera el navegador por su cuenta. El offset
        // (18,18) deja el puntero sobre el chip del deporte, que es de donde se agarra.
        e.dataTransfer.setDragImage(e.currentTarget, 18, 18);
        setIsDragging(true);
        onDragStateChange?.(true, session);
      }}
      onDragEnd={() => {
        setIsDragging(false);
        onDragStateChange?.(false);
      }}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') onSelect();
      }}
      className={cn(
        // Figma 18869:31632 — tarjeta compacta: 10px de radio, 9/8 de padding, chip de
        // deporte de 22px. Antes era 14px de radio con chip de 34px y sangría de 42px.
        'group flex w-full cursor-grab active:cursor-grabbing flex-col gap-1.5 rounded-[10px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-2 text-left transition-all duration-200 ease-out transform active:scale-[0.98]',
        isSelected
          ? 'border-[color:var(--color-text-strong)] shadow-md'
          : 'hover:border-[color:var(--color-label)] hover:shadow-xs',
        // Mientras se arrastra, el original se queda como "hueco" para que se vea de dónde
        // sale la tarjeta sin competir con el fantasma que sigue al cursor.
        isDragging && 'opacity-40 border-dashed shadow-none',
      )}
    >
      {/* Chip de deporte · (título + duración·TSS) · grip, en UNA fila centrada
          verticalmente. El grip estaba metido dentro de la fila del título, así que
          `self-center` lo centraba respecto a esa fila de 22px y no respecto a la tarjeta:
          quedaba pegado arriba. Ahora es hermano del bloque de texto y sí queda centrado. */}
      <div className="flex items-center gap-2">
        <span
          className="flex size-[22px] shrink-0 items-center justify-center rounded-[7px] text-white"
          style={{ backgroundColor: sportColor }}
        >
          <SportGlyph
            name={getSportGlyph(session.sportId ?? 'running') as never}
            size={14}
            className="text-white"
          />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="truncate text-sm font-extrabold leading-tight text-[color:var(--color-text-strong)]">
            {session.title}
          </span>
          {/* La segunda línea es el dato que más se consulta (duración y carga): sube a 12px
              semibold y al gris de texto, en vez de 10,5px medium en gris de etiqueta, que
              apenas se leía. */}
          <span className="truncate text-xs font-semibold leading-tight text-[color:var(--color-text-muted)]">
            {session.detail}
          </span>
        </div>
        <GripDots className="shrink-0 text-[color:var(--color-label)] transition-colors group-hover:text-[color:var(--color-text-strong)]" />
      </div>
    </div>
  );
}

function DayColumn({
  dayLabel,
  dayNumber,
  dayIndex,
  isToday,
  tss,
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
  tss?: number;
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
        <TssLabel tss={tss} />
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

// ─── MONTH GRID VIEW ─────────────────────────────────────────────────────────
function MonthPlannerGrid({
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
                    style={{ backgroundColor: getSportColor(s.sportId ?? 'running') }}
                  >
                    <SportGlyph
                      name={getSportGlyph(s.sportId ?? 'running') as never}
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

function LibraryPanel({
  libraryItems,
  selectedSportId,
  onSelectSport,
  sportsList,
  onClose,
  onCreateSession,
}: {
  libraryItems: WeeklyPlannerViewProps['libraryItems'];
  selectedSportId: string;
  onSelectSport: (id: string) => void;
  sportsList: { id: string; label: string; sportId: string }[];
  onClose?: () => void;
  onCreateSession?: WeeklyPlannerViewProps['onCreateSession'];
}) {
  const dict = useDict(PLANNING_DICTIONARIES);
  // ── La fila de deportes es UNA fila, siempre ────────────────────────────────
  //
  // El carril mide 300 px y en él caben cuatro tarjetas. El catálogo trae ocho deportes y
  // creciendo, así que pintarlos todos en una rejilla de cuatro columnas los partía en dos
  // filas y empujaba la lista de sesiones hacia abajo: la biblioteca dejaba de verse.
  //
  // Las flechas mueven la VENTANA, no la selección. Antes saltaban de deporte en deporte
  // —seleccionaban al pasar—, que es otra cosa: al pulsar «siguiente» te cambiaba la lista
  // de sesiones sin haber elegido nada. Ahora asoman los que no caben, y elegir sigue
  // siendo pulsar una tarjeta.
  const VISIBLE_SPORTS = 4;
  const total = sportsList.length;
  const [windowStart, setWindowStart] = useState(0);

  // La ventana es CIRCULAR: al pasar del último se vuelve al primero, en los dos sentidos.
  // Con tope, la flecha derecha se apagaba en el último tramo y el usuario tenía que
  // volver sobre sus pasos para ver los primeros; girando, cualquiera de las dos flechas
  // recorre el catálogo entero sin callejón sin salida.
  const start = total > 0 ? ((windowStart % total) + total) % total : 0;
  const visibleSports =
    total <= VISIBLE_SPORTS
      ? sportsList
      : Array.from(
          { length: VISIBLE_SPORTS },
          (_, i) => sportsList[(start + i) % total] as (typeof sportsList)[number],
        );
  // Con cuatro o menos caben todos: las flechas no tendrían nada que mover.
  const canPage = total > VISIBLE_SPORTS;

  const handlePrevSport = () => setWindowStart((s) => s - 1);
  const handleNextSport = () => setWindowStart((s) => s + 1);

  return (
    // La biblioteca es un carril de apoyo, no la pantalla: va comprimida, pero a media
    // altura entre la versión original (340 px, tarjetas de 84 y 66) y la muy apretada
    // (268 px, tarjetas de 44 y 42). Con estas medidas siguen entrando el doble de sesiones
    // que al principio sin que nada quede diminuto.
    <aside className="flex w-[300px] shrink-0 flex-col gap-2.5 overflow-hidden rounded-[18px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-3 shadow-sm transition-all duration-300">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Layers size={18} className="text-[color:var(--color-text-strong)]" />
          <span className="text-sm font-extrabold tracking-tight text-[color:var(--color-text-strong)]">
            Biblioteca Sesiones
          </span>
        </div>
        <Button
          variant="ghost"
          eventId="planning.session.create"
          onClick={onClose}
          className="flex size-[30px] items-center justify-center rounded-[9px] bg-[color:var(--color-surface-inset)] p-0 text-[color:var(--color-text-strong)] transition-colors hover:bg-[color:var(--color-border)]"
        >
          <X size={15} strokeWidth={2.25} />
        </Button>
      </div>

      {/* Filtro de deporte: tarjetas de 64 px con icono y etiqueta debajo (antes 84). */}
      <div className="flex w-full items-center gap-1">
        <Button
          variant="ghost"
          eventId="planning.session.create"
          onClick={handlePrevSport}
          disabled={!canPage}
          className="h-auto shrink-0 p-0.5 text-[color:var(--color-text-muted)] transition-transform hover:text-[color:var(--color-text-strong)] active:scale-90"
        >
          <ChevronLeft size={16} />
        </Button>

        <div className="grid flex-1 grid-cols-4 gap-1.5">
          {visibleSports.map((sport) => {
            const isActive =
              sport.id === selectedSportId ||
              (selectedSportId === '' && sport.sportId === 'swimming');
            const sportColor = getSportColor(sport.sportId);
            return (
              <Button
                key={sport.id}
                variant="ghost"
                eventId="planning.session.create"
                onClick={() => onSelectSport(sport.id)}
                // Marca la selección para lectores de pantalla y, con ella, el primitivo
                // `Button` desactiva su hover en el chip ya elegido.
                aria-pressed={isActive}
                style={isActive ? { backgroundColor: sportColor } : undefined}
                className={cn(
                  'flex h-[64px] w-full flex-col items-center justify-center gap-1.5 rounded-[13px] border-0 px-1 py-2 text-center transition-all duration-200 active:scale-95',
                  isActive
                    ? 'text-white shadow-xs'
                    : 'bg-[color:var(--color-surface-inset)] text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-border)]/50 hover:text-[color:var(--color-text-strong)]',
                )}
              >
                <SportGlyph
                  name={getSportGlyph(sport.sportId) as never}
                  size={21}
                  className={isActive ? 'text-white' : 'text-[color:var(--color-text-strong)]'}
                />
                <span
                  className={cn(
                    'w-full truncate text-center text-xs font-bold leading-none',
                    isActive ? 'text-white' : 'text-[color:var(--color-text-muted)]',
                  )}
                >
                  {sport.label}
                </span>
              </Button>
            );
          })}
        </div>

        <Button
          variant="ghost"
          eventId="planning.session.create"
          onClick={handleNextSport}
          disabled={!canPage}
          className="h-auto shrink-0 p-0.5 text-[color:var(--color-text-muted)] transition-transform hover:text-[color:var(--color-text-strong)] active:scale-90"
        >
          <ChevronRight size={16} />
        </Button>
      </div>

      {/* Divider */}
      <div className="h-px w-full bg-[color:var(--color-border)]/60" />

      {/* Listado: sin tope de alto propio — crece con la tarjeta del planificador y scrollea
          dentro. Con `max-h-[225px]` sólo cabían tres sesiones aunque sobrara sitio. */}
      <div className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto pr-0.5">
        {(libraryItems ?? []).length === 0 ? (
          <div className="flex flex-1 items-center justify-center px-3 py-6 text-center text-2xs text-[color:var(--color-text-muted)]">
            No hay sesiones en la biblioteca para este deporte.
          </div>
        ) : (
          (libraryItems ?? []).map((item) => (
            <div
              key={item.id}
              role="button"
              tabIndex={0}
              draggable={true}
              onDragStart={(e) => {
                e.dataTransfer.setData(
                  'application/json',
                  JSON.stringify({ type: 'library-item', item }),
                );
                e.dataTransfer.effectAllowed = 'copy';
              }}
              onClick={() => onCreateSession?.(item)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onCreateSession?.(item);
                }
              }}
              className="group flex h-[54px] shrink-0 cursor-grab items-center gap-2 rounded-[13px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 shadow-2xs transition-all duration-150 hover:border-[color:var(--color-label)] hover:shadow-xs active:cursor-grabbing active:scale-[0.99]"
            >
              <GripDots className="shrink-0 text-[color:var(--color-label)] transition-colors group-hover:text-[color:var(--color-text-strong)]" />

              <span className="flex size-[30px] shrink-0 items-center justify-center rounded-[9px] bg-[color:var(--color-surface-inset)]">
                <SportGlyph
                  name={getSportGlyph(item.sportId ?? 'swimming') as never}
                  size={17}
                  className="text-[color:var(--color-text-strong)]"
                />
              </span>

              {/* Título y detalle */}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold leading-tight text-[color:var(--color-text-strong)]">
                  {item.title}
                </p>
                <p className="truncate text-2xs font-medium leading-tight text-[color:var(--color-text-muted)]">
                  {item.detail}
                </p>
              </div>

              {/* Añadir al día */}
              <Button
                variant="ghost"
                eventId="planning.session.create"
                onClick={(e) => {
                  e.stopPropagation();
                  onCreateSession?.(item);
                }}
                className="flex size-[28px] shrink-0 items-center justify-center rounded-[8px] border border-transparent bg-[color:var(--color-surface-inset)] p-0 transition-colors hover:bg-[color:var(--color-border)]"
              >
                <Plus
                  size={15}
                  strokeWidth={2.25}
                  className="text-[color:var(--color-text-strong)]"
                />
              </Button>
            </div>
          ))
        )}
      </div>
    </aside>
  );
}

/**
 * Flecha circular de navegación de semana, a los lados del gráfico de días. Hover neutro
 * (nunca lima) y foco visible; se desactiva si no llega handler, para no ofrecer un control
 * que no lleva a ningún sitio.
 */
function WeekNavButton({
  direction,
  label,
  onClick,
}: {
  direction: 'prev' | 'next';
  label: string;
  onClick?: () => void;
}) {
  const Icon = direction === 'prev' ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      title={label}
      aria-label={label}
      className="flex size-[30px] shrink-0 items-center justify-center rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] shadow-2xs transition-colors duration-150 hover:bg-[color:var(--color-surface-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-40"
    >
      <Icon size={16} strokeWidth={2.25} />
    </button>
  );
}

// ─── HERO BAR: days bars chart ────────────────────────────────────────────────
function DayBarsChart({
  weekDays,
  sessions,
  todayIndex,
}: {
  weekDays?: { dayNumber: number; tss?: number }[];
  sessions?: WeeklyPlannerViewProps['sessions'];
  todayIndex: number;
}) {
  /* CÁLCULO DE LAS BARRAS — qué estaba mal y cómo se calcula ahora.
   *
   * Antes: `Math.min(Math.max(Math.round((tss / 120) * 38), 10), 42)`.
   *   1) La referencia era FIJA (120 TSS): cualquier día por encima de ~133 saturaba, así
   *      que un día de 120 y otro de 155 se dibujaban igual de altos. El gráfico dejaba de
   *      informar justo en las semanas cargadas.
   *   2) El suelo de 10px se aplicaba también con `tss = 0` si el día tenía alguna sesión
   *      → barra bien visible en un día SIN carga. De ahí el "a veces está lleno y no hay
   *      nada".
   *
   * Ahora la escala es RELATIVA al día de más carga de la semana: el pico llena la barra y
   * el resto se lee en proporción real. Y la altura sale de la carga (TSS), no de "tener
   * algo": sin TSS no hay barra, sólo la marca de día vacío.
   */
  const BAR_MAX_PX = 42; // tope dentro del contenedor de 44px
  const BAR_MIN_PX = 6; // día con carga muy baja: visible, pero claramente pequeño
  const BAR_EMPTY_PX = 3; // día sin carga (Figma 18869:31580)

  const perDay = WEEKDAY_SHORT.map((_, i) => {
    const daySessions = sessions?.filter((s) => s.dayIndex === i) ?? [];
    // La carga del día viene del ViewModel de la semana; si no la trae, se suma la de sus
    // sesiones. `?? ` y no `||`: un 0 real es un dato, no un "falta el dato".
    const fromSessions = daySessions.reduce((acc, s) => acc + (s.tss ?? 0), 0);
    const tss = weekDays?.[i]?.tss ?? fromSessions;
    return { tss, sessionCount: daySessions.length };
  });
  const weekMaxTss = perDay.reduce((max, day) => Math.max(max, day.tss), 0);

  return (
    <div className="flex flex-col items-center gap-1.5">
      {/* Bars */}
      <div className="flex items-end gap-2.5 h-[44px]">
        {WEEKDAY_SHORT.map((label, i) => {
          const { tss: dayTss, sessionCount } = perDay[i] ?? { tss: 0, sessionCount: 0 };
          const hasLoad = dayTss > 0 && weekMaxTss > 0;
          const hasContent = hasLoad || sessionCount > 0;
          const h = hasLoad
            ? Math.max(Math.round((dayTss / weekMaxTss) * BAR_MAX_PX), BAR_MIN_PX)
            : // Hay sesiones pero sin TSS calculado: se marca con el mínimo, no con 10px.
              sessionCount > 0
              ? BAR_MIN_PX
              : BAR_EMPTY_PX;
          const isToday = i === todayIndex;

          return (
            <div
              key={label}
              title={`${label}: ${dayTss} TSS`}
              className={cn(
                'w-[22px] rounded-[3px] transition-all duration-300 hover:scale-y-110 origin-bottom',
                // Figma 18869:31568-31592 — la barra de hoy es onyx, el resto gris
                // neutro; el día sin carga usa el gris más claro. El lima NO se usa
                // en este gráfico (solo en la columna del día y en la barra de fase).
                isToday
                  ? 'bg-[color:var(--color-text-strong)]'
                  : hasContent
                    ? 'bg-[color:var(--color-border)]'
                    : 'bg-[color:var(--color-border-soft)]',
              )}
              style={{
                height: `${h}px`,
              }}
            />
          );
        })}
      </div>
      {/* Labels */}
      <div className="flex gap-2.5">
        {WEEKDAY_SHORT.map((label, i) => (
          <span
            key={label}
            className={cn(
              // Figma 18869:31569-31593, con la letra un punto más grande de lo que marca
              // el diseño (12px en vez de 10,5) porque a tamaño real no se leía.
              'w-[22px] text-center text-xs font-semibold',
              i === todayIndex
                ? 'text-[color:var(--color-text-strong)]'
                : 'text-[color:var(--color-label)]',
            )}
          >
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}

// ─── Tirar una sesión (arrastrar fuera del calendario) ────────────────────────

type PlannerSession = WeeklyPlannerViewProps['sessions'][number];

/**
 * Marca de "zona de día" (columna de la semana o celda del mes). Soltar aquí MUEVE la
 * sesión; soltar en cualquier otro sitio de la ventana la tira. Se comprueba con
 * `elementFromPoint` + `closest`, que es exacto y no depende de dónde monte React sus
 * listeners ni de temporizadores.
 */
const DAY_ZONE_ATTR = 'data-planner-dayzone';

/** ¿Las coordenadas de pantalla caen dentro de una zona de día? */
function isPointOverDayZone(x: number, y: number): boolean {
  // La capa oscura va con `pointer-events-none`, así que `elementFromPoint` la ignora y ve
  // lo que hay debajo.
  const el = document.elementFromPoint(x, y);
  return Boolean(el?.closest(`[${DAY_ZONE_ATTR}]`));
}

/** Preferencia local "no volver a mostrar esta ventana" al tirar una sesión. */
const DISCARD_SKIP_CONFIRM_KEY = 'tv.planner.discardSession.skipConfirm';

function readSkipDiscardConfirm(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(DISCARD_SKIP_CONFIRM_KEY) === '1';
  } catch {
    // Safari en privado y navegadores con storage bloqueado: preguntar siempre es el
    // lado seguro de fallar cuando la acción borra datos.
    return false;
  }
}

function writeSkipDiscardConfirm(): void {
  try {
    window.localStorage.setItem(DISCARD_SKIP_CONFIRM_KEY, '1');
  } catch {
    // Sin persistencia se seguirá preguntando: es el comportamiento seguro.
  }
}

/** Confirmación de borrado: "¿tirar?" + casilla para no volver a preguntar. */
function DiscardSessionDialog({
  session,
  onCancel,
  onConfirm,
}: {
  session: PlannerSession;
  onCancel: () => void;
  onConfirm: (dontAskAgain: boolean) => void;
}) {
  const dict = useDict(PLANNING_DICTIONARIES);
  const [dontAskAgain, setDontAskAgain] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    // Foco en "No": la acción destructiva nunca es la que se dispara con Enter.
    cancelRef.current?.focus({ preventScroll: true });
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCancel]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        tabIndex={-1}
        aria-label={dict.calendar.discard_cancel}
        onClick={onCancel}
        className="absolute inset-0 cursor-default bg-[color:var(--color-text-strong)]/50"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="discard-session-title"
        className="relative w-full max-w-[400px] rounded-[16px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-lg"
      >
        <div className="flex items-start gap-3">
          <span className="flex size-[38px] shrink-0 items-center justify-center rounded-full bg-[color:var(--color-danger)]/10 text-[color:var(--color-danger)]">
            <Trash2 size={18} strokeWidth={2} />
          </span>
          <div className="min-w-0">
            <h2
              id="discard-session-title"
              className="text-sm font-extrabold text-[color:var(--color-text-strong)]"
            >
              {dict.calendar.discard_title}
            </h2>
            <p className="mt-1 text-xs font-medium text-[color:var(--color-text-muted)]">
              <span className="font-bold text-[color:var(--color-text-strong)]">
                {session.title}
              </span>{' '}
              {dict.calendar.discard_body}
            </p>
          </div>
        </div>

        <label className="mt-4 flex cursor-pointer select-none items-center gap-2 text-2xs font-semibold text-[color:var(--color-text-muted)]">
          <input
            type="checkbox"
            checked={dontAskAgain}
            onChange={(e) => setDontAskAgain(e.target.checked)}
            className="size-3.5 accent-[color:var(--color-primary)]"
          />
          {dict.calendar.discard_dont_ask}
        </label>

        <div className="mt-5 flex justify-end gap-2">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className="flex h-8 items-center rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 text-xs font-extrabold text-[color:var(--color-text-strong)] transition-colors duration-150 hover:bg-[color:var(--color-surface-muted)]"
          >
            {dict.calendar.discard_cancel}
          </button>
          <button
            type="button"
            onClick={() => onConfirm(dontAskAgain)}
            className="flex h-8 items-center gap-1.5 rounded-full bg-[color:var(--color-danger)] px-4 text-xs font-extrabold text-white transition-opacity duration-150 hover:opacity-90"
          >
            <Trash2 size={13} strokeWidth={2.25} />
            {dict.calendar.discard_confirm}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main View ─────────────────────────────────────────────────────────────────

export function WeeklyPlannerView({
  nextSession,
  load,
  sessions,
  todayIndex,
  selectedSessionId,
  onSelectSession,
  onCreateSession,
  onMoveSession,
  creating,
  weekDays,
  libraryItems,
  selectedLibrarySportId,
  onSelectLibrarySport,
  librarySportsList,
  onPrevPeriod,
  onNextPeriod,
  onDiscardSession,
  monthSessions,
  monthAnchorISO,
  onMoveSessionToDate,
}: WeeklyPlannerViewProps) {
  const dict = useDict(PLANNING_DICTIONARIES);
  const [plannerViewMode, setPlannerViewMode] = useState<'week' | 'month'>('week');
  // La Biblioteca de Sesiones arranca ABIERTA: es de donde se arrastran las sesiones a la
  // semana, así que el flujo principal del planificador no puede empezar detrás de un clic.
  const [libraryOpen, setLibraryOpen] = useState(true);

  // ── Tirar arrastrando fuera de los días ─────────────────────────────────────
  /** Sesión que se está arrastrando ahora mismo (null = no hay arrastre). */
  const [draggingSession, setDraggingSession] = useState<PlannerSession | null>(null);
  /** El puntero está fuera de cualquier columna de día → modo papelera. */
  const [outsideDay, setOutsideDay] = useState(false);
  /** Posición del puntero dentro de la rejilla, para clavar la papelera sobre la tarjeta. */
  const [dragPoint, setDragPoint] = useState<{ x: number; y: number } | null>(null);
  /** Sesión pendiente de confirmar el borrado. */
  const [pendingDiscard, setPendingDiscard] = useState<PlannerSession | null>(null);
  /** Rectángulo de la zona de días: es el hueco que se deja SIN oscurecer. */
  const daysAreaRef = useRef<HTMLDivElement>(null);
  const [holeRect, setHoleRect] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
  } | null>(null);

  const discardMode = Boolean(draggingSession) && outsideDay;

  // Se mide una sola vez al entrar en modo papelera: durante un arrastre la rejilla no se
  // mueve, y medir en cada `dragover` provocaría un re-render por cada píxel del ratón.
  useEffect(() => {
    if (!discardMode) {
      setHoleRect(null);
      return;
    }
    const rect = daysAreaRef.current?.getBoundingClientRect();
    setHoleRect(
      rect ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height } : null,
    );
  }, [discardMode]);

  const resetDragState = useCallback(() => {
    setDraggingSession(null);
    setOutsideDay(false);
    setDragPoint(null);
  }, []);

  const handleDragStateChange = useCallback(
    (dragging: boolean, session?: PlannerSession) => {
      if (dragging && session) {
        setDraggingSession(session);
        return;
      }
      resetDragState();
    },
    [resetDragState],
  );

  /** Soltada fuera de un día: confirmar, salvo que ya dijera "no volver a mostrar". */
  const requestDiscard = useCallback(
    (session: PlannerSession) => {
      resetDragState();
      if (readSkipDiscardConfirm()) {
        onDiscardSession?.(session.id);
        return;
      }
      setPendingDiscard(session);
    },
    [resetDragState, onDiscardSession],
  );

  /*
   * Mientras se arrastra una sesión, TODA la ventana es zona de papelera menos las zonas de
   * día. Los listeners van en `document` (no en el div de la rejilla) porque el arrastre se
   * sale del planificador: el efecto tiene que aparecer nada más dejar los días, esté el
   * puntero donde esté — sobre la cabecera, sobre el editor de abajo o sobre el hueco gris.
   *
   * `preventDefault` sólo se llama FUERA de un día: dentro, quien lo hace es la propia
   * columna, y así el navegador ya distingue mover de tirar.
   */
  useEffect(() => {
    if (!draggingSession) return;

    const onDocumentDragOver = (e: DragEvent) => {
      if (isPointOverDayZone(e.clientX, e.clientY)) {
        setOutsideDay(false);
        return;
      }
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
      setOutsideDay(true);
      setDragPoint({ x: e.clientX, y: e.clientY });
    };

    const onDocumentDrop = (e: DragEvent) => {
      // Si se suelta dentro de una zona de día, manda la columna: mover, nunca tirar.
      const target = e.target as Element | null;
      if (target?.closest(`[${DAY_ZONE_ATTR}]`)) return;
      if (isPointOverDayZone(e.clientX, e.clientY)) return;
      e.preventDefault();
      requestDiscard(draggingSession);
    };

    document.addEventListener('dragover', onDocumentDragOver);
    document.addEventListener('drop', onDocumentDrop);
    return () => {
      document.removeEventListener('dragover', onDocumentDragOver);
      document.removeEventListener('drop', onDocumentDrop);
    };
  }, [draggingSession, requestDiscard]);

  return (
    // Figma 18869:31539 — el planificador es UNA tarjeta blanca (radio 16, borde, 18 de
    // padding, 14 de separación interna) sobre el lienzo gris de la app. Antes se pintaba
    // a sangre con `-mx-4 -my-5` + fondo blanco, tapando el gris: por eso ni esta tarjeta
    // ni las de abajo se distinguían del fondo.
    <div className="flex flex-col gap-3.5 rounded-[16px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-[18px]">
      {/* ══════════════════════════════════════════════════════════════════
          HEADER — Figma SVG2 (Idéntica posición en Programación, Semana y Mes)
      ═══════════════════════════════════════════════════════════════════ */}
      {/* Rejilla de 3 columnas con laterales `minmax(0,1fr)`: el hueco sobrante se reparte
          EXACTO entre izquierda y derecha, así que la columna central cae en el eje de la
          tarjeta pase lo que pase con el título o el botón.
          `1fr` a secas NO vale: su mínimo implícito es `min-content`, y como el título mide
          más que "Nueva sesión", su columna se comía de más y empujaba las pestañas a la
          derecha. Tampoco vale `absolute left-1/2` sobre `justify-between`. */}
      <header className="grid grid-cols-1 items-center gap-3 py-2 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:gap-4">
        {/* Left */}
        <div className="flex min-w-0 items-center justify-center gap-4 md:justify-start">
          <h1 className="truncate text-xl font-extrabold text-[color:var(--color-text-strong)] tracking-tight">
            {plannerViewMode === 'month' ? 'Planificador mensual' : 'Planificador semanal'}
          </h1>
        </div>

        {/* Center: pestañas de vista (Semana | Mes).
            El selector de temporada NO va aquí: vive una sola vez en la sub-nav del
            top-nav (components/nav/top-nav.tsx), que es quien manda sobre la temporada
            activa. Tenerlo duplicado aquí era un segundo mando para el mismo estado. */}
        <div className="flex justify-center">
          <div
            className="inline-flex items-center gap-1 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-1 shadow-2xs"
            role="tablist"
            aria-label={dict.calendar.view_tabs_label}
          >
            <Button
              type="button"
              variant="ghost"
              eventId="planning.calendar.change_tab"
              onClick={() => setPlannerViewMode('week')}
              role="tab"
              aria-selected={plannerViewMode === 'week'}
              className={cn(
                'relative inline-flex items-center justify-center whitespace-nowrap font-[family-name:var(--font-body)] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-60 active:scale-[0.98] h-8 gap-1.5 rounded-md text-xs font-semibold py-1.5 px-3 transition-colors border select-none',
                plannerViewMode === 'week'
                  ? 'border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]'
                  : 'border-transparent text-[color:var(--color-text-faint)] hover:text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)]/50 bg-transparent',
              )}
            >
              <Columns3 size={14} strokeWidth={1.75} className="shrink-0" />
              Semana
            </Button>

            <Button
              type="button"
              variant="ghost"
              eventId="planning.calendar.change_tab"
              onClick={() => setPlannerViewMode('month')}
              role="tab"
              aria-selected={plannerViewMode === 'month'}
              className={cn(
                'relative inline-flex items-center justify-center whitespace-nowrap font-[family-name:var(--font-body)] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-60 active:scale-[0.98] h-8 gap-1.5 rounded-md text-xs font-semibold py-1.5 px-3 transition-colors border select-none',
                plannerViewMode === 'month'
                  ? 'border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]'
                  : 'border-transparent text-[color:var(--color-text-faint)] hover:text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)]/50 bg-transparent',
              )}
            >
              <CalendarCheck size={14} strokeWidth={1.75} className="shrink-0" />
              Mes
            </Button>
          </div>
        </div>

        {/* Right: Nueva sesión */}
        <div className="flex items-center justify-center gap-3 md:justify-end">
          <Button
            variant="primary"
            eventId="planning.session.create"
            onClick={() => onCreateSession?.()}
            disabled={!onCreateSession || creating}
            className="flex h-[36px] items-center justify-center gap-1.5 rounded-[8px] bg-[color:var(--color-primary)] px-4 text-[color:var(--color-on-primary)] transition-all hover:opacity-90 active:scale-95 disabled:opacity-50 shadow-xs"
          >
            <Plus size={15} strokeWidth={2} className="text-[color:var(--color-on-primary)]" />
            <span className="text-xs font-bold">{creating ? 'Creando…' : 'Nueva sesión'}</span>
          </Button>
        </div>
      </header>

      {/* ══════════════════════════════════════════════════════════════════
          HERO BAR (84px) — Figma 18869:31557. Va DENTRO de la tarjeta del
          planificador: sin fondo ni sombra propios (era blanco sobre blanco).
      ═══════════════════════════════════════════════════════════════════ */}
      {/* MISMA rejilla que el header, y por la misma razón: con `justify-between` el grupo
          central se centraba en el hueco que dejaban los laterales, no en el eje de la
          tarjeta — y como "próxima sesión" y las stats no miden lo mismo, el navegador de
          semana quedaba desplazado respecto a las pestañas Semana/Mes de arriba.
          Los laterales `minmax(0,1fr)` reparten el sobrante EXACTO a izquierda y derecha, así
          que la columna `auto` del centro cae en el mismo eje que las pestañas. El `px-6` es
          simétrico y no mueve ese eje. */}
      <div className="grid h-[84px] shrink-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-4 px-6 py-3">
        {/* LEFT: próxima sesión REAL — el chip lleva el icono y el color de su deporte.
            Si no hay ninguna pendiente no se inventa: se dice que no hay. */}
        <div className="flex min-w-0 items-center gap-3">
          {nextSession ? (
            <span
              className="flex size-[34px] shrink-0 items-center justify-center rounded-[11px] text-white"
              style={{ backgroundColor: getSportColor(nextSession.sportId ?? 'running') }}
            >
              <SportGlyph
                name={getSportGlyph(nextSession.sportId ?? 'running') as never}
                size={19}
                className="text-white"
              />
            </span>
          ) : (
            <span className="flex size-[34px] shrink-0 items-center justify-center rounded-[11px] bg-[color:var(--color-surface-inset)]">
              <Bell size={17} strokeWidth={1.75} className="text-[color:var(--color-label)]" />
            </span>
          )}
          <div className="flex flex-col">
            <span className="text-sm font-extrabold leading-tight text-[color:var(--color-text-strong)]">
              {nextSession?.title ?? dict.calendar.no_next_session}
            </span>
            <span className="text-2xs font-bold uppercase tracking-widest text-[color:var(--color-text-faint)]">
              PRÓXIMA SESIÓN
            </span>
            <span className="text-2xs text-[color:var(--color-text-muted)]">
              {nextSession?.meta ?? dict.calendar.no_next_session_hint}
            </span>
          </div>
        </div>

        {/* CENTER: flecha ← · gráfico de los 7 días · flecha →. Las flechas cambian de
            periodo de verdad: mueven el lunes visible en el container, y con él el filtro de
            sesiones, los números de día y el día de hoy. En la vista de MES saltan un mes
            entero, no una semana. */}
        <div className="flex items-center justify-center gap-3">
          <WeekNavButton
            direction="prev"
            label={plannerViewMode === 'month' ? dict.calendar.month_prev : dict.calendar.week_prev}
            onClick={onPrevPeriod ? () => onPrevPeriod(plannerViewMode) : undefined}
          />
          <DayBarsChart weekDays={weekDays} sessions={sessions} todayIndex={todayIndex} />
          <WeekNavButton
            direction="next"
            label={plannerViewMode === 'month' ? dict.calendar.month_next : dict.calendar.week_next}
            onClick={onNextPeriod ? () => onNextPeriod(plannerViewMode) : undefined}
          />
        </div>

        {/* RIGHT: Stats */}
        <div className="flex min-w-0 items-center justify-end gap-6">
          {/* Completadas */}
          <div className="flex items-center gap-2.5">
            <Clock
              size={18}
              strokeWidth={1.5}
              className="shrink-0 text-[color:var(--color-text-strong)]"
            />
            <div className="flex flex-col">
              {/* Sin literales de relleno: si el dato no está, no se pinta un número
                  bonito. Los minutos y el recuento salen de las sesiones de la semana. */}
              <span className="text-sm font-extrabold leading-tight text-[color:var(--color-text-strong)]">
                {load?.done ?? '—'}
              </span>
              <span className="text-2xs font-bold uppercase tracking-widest text-[color:var(--color-text-faint)]">
                {dict.calendar.week_completed}
              </span>
              <span className="text-2xs text-[color:var(--color-text-muted)]">
                {load?.completedCount ?? 0} / {load?.totalCount ?? 0} planificadas
              </span>
            </div>
          </div>

          {/* Carga semanal / TSS */}
          <div className="flex items-center gap-2.5">
            <Zap
              size={18}
              strokeWidth={1.5}
              className="shrink-0 text-[color:var(--color-text-strong)]"
            />
            <div className="flex flex-col">
              <span className="text-sm font-extrabold leading-tight text-[color:var(--color-text-strong)]">
                {load?.hint ?? '—'}
              </span>
              <span className="text-2xs font-bold uppercase tracking-widest text-[color:var(--color-text-faint)]">
                {dict.calendar.week_load}
              </span>
              <span className="text-2xs text-[color:var(--color-text-muted)]">
                {load?.hintSubLabel ?? ''}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── PHASE BAR ──────────────────────────────────────────────── */}
      <div className="flex shrink-0 items-center gap-3 px-2">
        {/* Progreso REAL de la semana: sesiones completadas sobre planificadas.
            Aquí había cuatro cápsulas de mesociclo, "FASE DE CARGA · SEMANA 3 DE 4",
            "420 / 450 Uds" y "al ritmo actual lo cierras el sábado" — todo escrito a mano.
            Nada de eso existe en el contrato: el mesociclo y la carga objetivo no llegan del
            backend, así que se quitan hasta que lleguen en vez de enseñar un dato falso. */}
        <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-[color:var(--color-surface-inset)]">
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-[color:var(--color-primary)] transition-all duration-500 ease-out"
            style={{ width: `${load?.percent ?? 0}%` }}
          />
        </div>
        <span className="shrink-0 text-2xs font-semibold text-[color:var(--color-text-strong)]">
          {load?.completedCount ?? 0} / {load?.totalCount ?? 0}
        </span>
        <span className="shrink-0 text-2xs font-bold uppercase tracking-wider text-[color:var(--color-text-faint)]">
          {dict.calendar.week_completed}
        </span>
      </div>

      {/* ── GRID (WEEKLY / MONTHLY) + LIBRARY ───────────────────────── */}
      {/* La altura de la rejilla vive AQUÍ (Figma 18869:31621 = 300px), no en el wrapper de
          la página: así la tarjeta del planificador mide lo que pide su contenido y ninguna
          columna queda recortada. */}
      {/* El modo papelera ya NO se detecta aquí: vive en `document` (ver el efecto de
          arriba) para que funcione en toda la ventana, no sólo dentro de la rejilla. */}
      <div className="flex min-h-[300px] flex-1 gap-3">
        {plannerViewMode !== 'month' ? (
          /* 7-day grid — `daysAreaRef` marca el hueco que el modo papelera deja sin
             oscurecer: la semana se sigue viendo con normalidad. */
          <div ref={daysAreaRef} className="flex min-w-0 flex-1 gap-2">
            {WEEKDAY_LABELS.map((dayLabel, i) => {
              const dayData = weekDays?.[i];
              const daySessions = sessions.filter((s) => s.dayIndex === i);
              return (
                <DayColumn
                  key={dayLabel}
                  dayLabel={dayLabel}
                  dayNumber={dayData?.dayNumber}
                  dayIndex={i}
                  isToday={i === todayIndex}
                  tss={dayData?.tss}
                  sessions={daySessions}
                  selectedSessionId={selectedSessionId}
                  onSelectSession={onSelectSession}
                  onCreateSession={onCreateSession}
                  onMoveSession={onMoveSession}
                  onDragOverDay={() => {
                    if (outsideDay) setOutsideDay(false);
                  }}
                  onDragStateChange={handleDragStateChange}
                />
              );
            })}
          </div>
        ) : (
          /* Full Month Grid (35 cells) — mismo hueco para el modo papelera. */
          <div ref={daysAreaRef} className="flex min-w-0 flex-1 flex-col overflow-hidden">
            <MonthPlannerGrid
              // El mes recibe las sesiones del MES, no las de la semana visible.
              sessions={monthSessions ?? sessions}
              monthAnchorISO={monthAnchorISO}
              todayIndex={todayIndex}
              onSelectSession={onSelectSession}
              onCreateSession={onCreateSession}
              onMoveSessionToDate={onMoveSessionToDate}
              onDragOverDay={() => {
                if (outsideDay) setOutsideDay(false);
              }}
              onDragStateChange={handleDragStateChange}
            />
          </div>
        )}

        {/* Library sidebar */}
        {libraryOpen ? (
          <LibraryPanel
            libraryItems={libraryItems ?? []}
            selectedSportId={selectedLibrarySportId ?? ''}
            onSelectSport={onSelectLibrarySport ?? (() => {})}
            sportsList={librarySportsList ?? []}
            onClose={() => setLibraryOpen(false)}
            onCreateSession={onCreateSession}
          />
        ) : (
          <Button
            variant="ghost"
            eventId="planning.session.create"
            onClick={() => setLibraryOpen(true)}
            title="Abrir Biblioteca de Sesiones"
            /* Figma 18879:31468 — rail colapsado: 28px de ancho, altura completa de la
               fila (igual que las columnas de día) e icono de 20px centrado. `h-auto p-0`
               anulan el `h-10 px-4` del size del Button, que dejaba el rail a 40px de
               alto arriba a la derecha en vez de centrado. */
            className="flex h-auto w-[28px] shrink-0 self-stretch flex-col items-center justify-center gap-0 rounded-[8px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-0 text-[color:var(--color-text-strong)] hover:border-[color:var(--color-label)] hover:bg-[color:var(--color-surface-inset)] transition-all duration-200 cursor-pointer shadow-2xs"
          >
            <Layers
              size={20}
              className="text-[color:var(--color-text-strong)] transition-transform hover:scale-110"
            />
          </Button>
        )}
      </div>

      {/* MODO PAPELERA — va en un portal a `document.body` con posición fija: al salir de
          los días se oscurece TODA la ventana (no sólo la rejilla) y la papelera queda
          clavada al puntero, encima de la tarjeta que arrastras. `pointer-events-none` es
          imprescindible por dos motivos: si la capa capturase el ratón mataría el propio
          `drop`, y `elementFromPoint` dejaría de ver las zonas de día que hay debajo. */}
      {discardMode && draggingSession && typeof document !== 'undefined'
        ? createPortal(
            <div className="pointer-events-none fixed inset-0 z-[60]">
              {/* El oscurecido se pinta como una sombra ENORME alrededor del rectángulo de
                  la semana: así queda un hueco limpio con los días a la vista y todo lo
                  demás en negro, que es donde se suelta para tirar. Un `div` oscuro con
                  otro encima no serviría: taparía los días o dejaría un borde sucio. */}
              {holeRect ? (
                <div
                  className="absolute rounded-[12px]"
                  style={{
                    left: holeRect.left,
                    top: holeRect.top,
                    width: holeRect.width,
                    height: holeRect.height,
                    boxShadow:
                      '0 0 0 9999px color-mix(in oklch, var(--color-text-strong) 62%, transparent)',
                  }}
                />
              ) : (
                <div className="absolute inset-0 bg-[color:var(--color-text-strong)]/60" />
              )}
              {dragPoint && (
                <span
                  className="absolute flex size-[46px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[color:var(--color-danger)] text-white shadow-lg ring-4 ring-white/25"
                  style={{ left: dragPoint.x, top: dragPoint.y }}
                >
                  <Trash2 size={22} strokeWidth={2.25} />
                </span>
              )}
              <div className="absolute inset-x-0 bottom-10 flex flex-col items-center gap-1 px-4 text-center">
                <span className="text-base font-extrabold text-white">
                  {dict.calendar.discard_hint}
                </span>
                <span className="max-w-[80vw] truncate text-sm font-semibold text-white/75">
                  {draggingSession.title}
                </span>
              </div>
            </div>,
            document.body,
          )
        : null}

      {pendingDiscard && (
        <DiscardSessionDialog
          session={pendingDiscard}
          onCancel={() => setPendingDiscard(null)}
          onConfirm={(dontAskAgain) => {
            if (dontAskAgain) writeSkipDiscardConfirm();
            onDiscardSession?.(pendingDiscard.id);
            setPendingDiscard(null);
          }}
        />
      )}
    </div>
  );
}
