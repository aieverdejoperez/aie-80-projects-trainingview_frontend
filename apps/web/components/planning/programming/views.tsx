'use client';

// R011 Calendar — todas las vistas (Multi-week, Day, Week single, Month, Year, List)
// renderizadas a partir de la sesión filtrada del store. SessionCard maneja drag/select.

import { ActivityIcon } from '@/components/ui/sport-icon';
import { getWeekSummary } from '@/lib/data/calendar-mocks';
import { applyFilters, useCalendarStore } from '@/lib/data/calendar-store';
import type { ActivityType, CalendarSession } from '@/lib/data/calendar-types';
import {
  addDays,
  formatDistance,
  formatDuration,
  formatTotalsHours,
  getActivityMeta,
  isToday,
  isoDate,
  isoWeekNumber,
  longWeekday,
  monthName,
  parseISODate,
  shortWeekday,
  startOfMonth,
  startOfWeek,
} from '@/lib/data/calendar-utils';
import { cn } from '@/lib/utils/cn';
import { Plus } from 'lucide-react';
import { useMemo } from 'react';
import { SessionCard } from './session-card';

const SORT_ORDER: ActivityType[] = ['running', 'cycling', 'swimming', 'strength', 'brick'];

// 3 carriles horizontales del WeekRow — cada día se reparte verticalmente en
// estos bloques, alineados entre los 7 días de la semana.
//   Carril 0 — entrenamientos deportivos.
//   Carril 1 — recuperación + sesiones profesionales.
//   Carril 2 — nutrición / suplementación.
type Lane = 0 | 1 | 2;
const LANE_COUNT = 3;

function getLane(type: ActivityType): Lane {
  switch (type) {
    case 'running':
    case 'trail':
    case 'cycling':
    case 'cycling-road':
    case 'swimming':
    case 'strength':
    case 'brick':
    case 'mobility':
      return 0;
    case 'physio':
    case 'recovery':
    case 'psychology':
    case 'rest':
      return 1;
    case 'nutrition':
      return 2;
  }
}

function indexByDate(sessions: CalendarSession[]): Map<string, CalendarSession[]> {
  const map = new Map<string, CalendarSession[]>();
  for (const s of sessions) {
    const arr = map.get(s.date);
    if (arr) arr.push(s);
    else map.set(s.date, [s]);
  }
  return map;
}

// ============================================================
// MULTI-WEEK VIEW (default, replica Figma 3 semanas apiladas)
// ============================================================
interface MultiWeekViewProps {
  onCreate: (dateISO: string, lane?: Lane) => void;
}

export function MultiWeekView({ onCreate }: MultiWeekViewProps) {
  const currentDate = useCalendarStore((s) => s.currentDate);
  const weeksVisible = useCalendarStore((s) => s.weeksVisible);
  const sessions = useCalendarStore((s) => s.sessions);
  const filters = useCalendarStore((s) => s.filters);
  const display = useCalendarStore((s) => s.display);
  const moveSession = useCalendarStore((s) => s.moveSession);

  const filtered = useMemo(() => applyFilters(sessions, filters), [sessions, filters]);
  const sessionsByDate = useMemo(() => indexByDate(filtered), [filtered]);
  const startMonday = useMemo(() => startOfWeek(currentDate), [currentDate]);

  const weeks = useMemo(() => {
    return Array.from({ length: weeksVisible }, (_, i) => addDays(startMonday, i * 7));
  }, [weeksVisible, startMonday]);

  return (
    <div className="flex flex-col gap-5" data-component-id="CMP-R011.C001-CAL-MultiWeekView">
      {weeks.map((weekStart) => (
        <WeekRow
          key={weekStart.toISOString()}
          weekStart={weekStart}
          sessionsByDate={sessionsByDate}
          display={display}
          onMove={moveSession}
          onCreate={onCreate}
        />
      ))}
    </div>
  );
}

interface WeekRowProps {
  weekStart: Date;
  sessionsByDate: Map<string, CalendarSession[]>;
  display: 'stacked' | 'lanes';
  onMove: (id: string, dateISO: string) => void;
  onCreate: (dateISO: string, lane?: Lane) => void;
}

function WeekRow({ weekStart, sessionsByDate, display, onMove, onCreate }: WeekRowProps) {
  const days = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart],
  );
  const summary = useMemo(() => getWeekSummary(weekStart), [weekStart]);

  // Datos pre-calculados por día: header info + sesiones agrupadas por carril.
  const dayData = useMemo(() => {
    return days.map((day) => {
      const dateISO = isoDate(day);
      const dayItems = sessionsByDate.get(dateISO) ?? [];
      const lanes: CalendarSession[][] = [[], [], []];
      const sortedItems = [...dayItems].sort((a, b) => {
        const ai = SORT_ORDER.indexOf(a.type);
        const bi = SORT_ORDER.indexOf(b.type);
        return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
      });
      for (const s of sortedItems) lanes[getLane(s.type)]?.push(s);
      const dayLoad = dayItems.reduce((acc, s) => acc + (s.metrics.load?.cardiovascular ?? 0), 0);
      const dayDuration = dayItems.reduce((acc, s) => acc + (s.metrics.durationMin ?? 0), 0);
      return { day, dateISO, lanes, dayLoad, dayDuration };
    });
  }, [days, sessionsByDate]);

  return (
    <article
      className="overflow-hidden rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)]"
      data-component-id="CMP-R011.C001-CAL-WeekRow"
    >
      <header className="flex flex-wrap items-center gap-3 border-b border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-4 py-2.5">
        <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]">
          <span className="font-mono text-2xs font-semibold">W</span>
        </span>
        <span className="text-sm font-semibold text-[color:var(--color-text-strong)]">
          Semana {summary.weekNumber}
        </span>
        <span className="text-[color:var(--color-text-faint)]">·</span>
        <span className="text-xs text-[color:var(--color-text-muted)]">{summary.rangeLabel}</span>
        <div className="ml-auto flex items-center gap-5">
          <SummaryStat label="Duración" value={formatTotalsHours(summary.totals.durationMin)} />
          <SummaryStat label="Distancia" value={`${summary.totals.distanceKm} km`} />
          <SummaryStat label="Sesiones" value={String(summary.totals.sessions)} />
          <SummaryStat label="Carga" value={String(summary.totals.load.cardiovascular)} />
        </div>
      </header>

      {/* Fila 0 — cabeceras de día (LUN 27, Carga, barra intensidad) */}
      <div className="grid grid-cols-7 divide-x divide-[color:var(--color-border-soft)] border-b border-[color:var(--color-border-soft)]">
        {dayData.map((d) => (
          <DayHeader key={`${d.dateISO}-h`} {...d} />
        ))}
      </div>

      {/* Filas 1-3 — un carril por categoría. Cada carril es un grid-cols-7
          → todas las celdas de ese carril comparten altura (alineación
          horizontal simétrica entre los 7 días). */}
      {Array.from({ length: LANE_COUNT }, (_, laneIdx) => laneIdx as Lane).map((laneIdx) => (
        <div
          key={`lane-${laneIdx}`}
          className={cn(
            'group/lane grid grid-cols-7 divide-x divide-[color:var(--color-border-soft)]',
            laneIdx > 0 && 'border-t border-[color:var(--color-border-soft)]',
          )}
        >
          {dayData.map(({ day, dateISO, lanes }) => (
            <DayLaneCell
              key={`${dateISO}-l${laneIdx}`}
              day={day}
              dateISO={dateISO}
              lane={laneIdx}
              items={lanes[laneIdx]!}
              display={display}
              onMove={onMove}
              onCreate={onCreate}
            />
          ))}
        </div>
      ))}
    </article>
  );
}

function SummaryStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline gap-1.5">
      <span className="text-2xs uppercase tracking-widest text-[color:var(--color-text-faint)]">
        {label}
      </span>
      <span className="font-mono text-xs font-semibold text-[color:var(--color-text-strong)]">
        {value}
      </span>
    </div>
  );
}

interface DayHeaderProps {
  day: Date;
  dateISO: string;
  dayLoad: number;
  dayDuration: number;
}

function DayHeader({ day, dayLoad, dayDuration }: DayHeaderProps) {
  const today = isToday(day);
  const intensityPct = Math.min(100, (dayLoad / 250) * 100);

  return (
    <div
      className={cn(
        'flex flex-col gap-1 px-2 py-2',
        today && 'bg-[color:var(--color-primary-soft)]/40',
      )}
    >
      <div className="flex items-center justify-between gap-1">
        <div className="flex items-baseline gap-1.5">
          <span className="font-mono text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-faint)]">
            {shortWeekday(day)}
          </span>
          <span
            className={cn(
              'font-[family-name:var(--font-display)] text-md font-bold leading-none',
              today
                ? 'text-[color:var(--color-text-strong)]'
                : 'text-[color:var(--color-text-strong)]',
            )}
          >
            {day.getDate()}
          </span>
          {today && (
            <span className="rounded-sm bg-[color:var(--color-primary)] px-1 py-px font-mono text-3xs font-semibold uppercase tracking-wider text-[var(--color-on-primary)] tv-today-pulse">
              Hoy
            </span>
          )}
        </div>
        {dayLoad > 0 && (
          <span
            className="font-mono text-3xs font-semibold tabular-nums"
            style={{
              color:
                dayLoad > 200
                  ? 'var(--color-warn)'
                  : dayLoad > 100
                    ? 'var(--color-primary)'
                    : 'var(--color-text-faint)',
            }}
            title={`${dayLoad} Carga · ${formatDuration(dayDuration)}`}
          >
            {dayLoad}
          </span>
        )}
      </div>
      {/* Heatmap bar: load del día */}
      <div
        className="h-0.5 w-full overflow-hidden rounded-full bg-[color:var(--color-surface-inset)]"
        aria-hidden
      >
        {dayLoad > 0 && (
          <div
            className="h-full rounded-full"
            style={{
              width: `${intensityPct}%`,
              background:
                dayLoad > 200
                  ? 'var(--color-warn)'
                  : dayLoad > 100
                    ? 'linear-gradient(90deg, var(--color-primary), var(--color-accent))'
                    : 'var(--color-primary-light)',
            }}
          />
        )}
      </div>
    </div>
  );
}

interface DayLaneCellProps {
  day: Date;
  dateISO: string;
  lane: Lane;
  items: CalendarSession[];
  display: 'stacked' | 'lanes';
  onMove: (id: string, dateISO: string) => void;
  onCreate: (dateISO: string, lane?: Lane) => void;
}

function DayLaneCell({ day, dateISO, lane, items, display, onMove, onCreate }: DayLaneCellProps) {
  const today = isToday(day);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/x-session-id');
    if (id) onMove(id, dateISO);
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      className={cn(
        'flex flex-col gap-1 px-2 py-1.5 transition',
        today && 'bg-[color:var(--color-primary-soft)]/40',
      )}
      data-component-id="CMP-R011.C001-CAL-DayLaneCell"
      data-iso={dateISO}
      data-lane={lane}
    >
      {items.map((s, i) => (
        <div key={s.id} className="tv-card-stagger" style={{ ['--stagger' as string]: i }}>
          <SessionCard session={s} variant={display === 'lanes' ? 'pill' : 'detailed'} />
        </div>
      ))}
      {/* Affordance "ghost slot" — colapsado por defecto (h-0 + opacity-0).
          Se expande cuando el cursor entra en cualquier punto de la fila
          (`group-hover/lane`) o cuando el botón recibe foco vía teclado. */}
      <button
        type="button"
        onClick={() => onCreate(dateISO, lane)}
        className="mt-auto flex h-0 w-full items-center justify-center overflow-hidden rounded-md border border-dashed border-transparent text-[color:var(--color-text-faint)] opacity-0 transition-[height,opacity,margin,border-color,background-color] duration-200 ease-out group-hover/lane:mt-1 group-hover/lane:h-7 group-hover/lane:border-[color:var(--color-border)] group-hover/lane:opacity-100 hover:border-[color:var(--color-primary)] hover:bg-[color:var(--color-primary-soft)] hover:text-[color:var(--color-text-strong)] focus-visible:mt-1 focus-visible:h-7 focus-visible:border-[color:var(--color-primary)] focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-[color:var(--color-primary)]"
        aria-label={`Añadir sesión ${dateISO}`}
      >
        <Plus size={12} strokeWidth={2} />
      </button>
    </div>
  );
}

// ============================================================
// MONTH VIEW
// ============================================================
export function MonthView({ onCreate }: { onCreate: (dateISO: string) => void }) {
  const currentDate = useCalendarStore((s) => s.currentDate);
  const sessions = useCalendarStore((s) => s.sessions);
  const filters = useCalendarStore((s) => s.filters);
  const moveSession = useCalendarStore((s) => s.moveSession);
  const filtered = useMemo(() => applyFilters(sessions, filters), [sessions, filters]);
  const sessionsByDate = useMemo(() => indexByDate(filtered), [filtered]);

  const monthStart = startOfMonth(currentDate);
  // Forzamos 6 filas (estándar visual) — evita variación entre meses cortos/largos.
  const gridStart = startOfWeek(monthStart);
  const cells = useMemo(
    () => Array.from({ length: 42 }, (_, i) => addDays(gridStart, i)),
    [gridStart],
  );

  return (
    <article
      className="overflow-hidden rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)]"
      data-component-id="CMP-R011.C001-CAL-MonthView"
    >
      <div className="grid grid-cols-7 border-b border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]">
        {(['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'] as const).map((d) => (
          <div
            key={d}
            className="px-3 py-2 font-mono text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-faint)]"
          >
            {d}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 auto-rows-[140px]">
        {cells.map((day) => {
          const inMonth = day.getMonth() === currentDate.getMonth();
          const today = isToday(day);
          const dateISO = isoDate(day);
          const allItems = sessionsByDate.get(dateISO) ?? [];
          const items = allItems.slice(0, 4);
          const overflow = allItems.length - items.length;
          const handleDragOver = (e: React.DragEvent) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
          };
          const handleDrop = (e: React.DragEvent) => {
            e.preventDefault();
            const id = e.dataTransfer.getData('text/x-session-id');
            if (id) moveSession(id, dateISO);
          };
          return (
            <div
              key={dateISO}
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              className={cn(
                'flex flex-col gap-1 border-b border-l border-[color:var(--color-border-soft)] p-1.5',
                !inMonth && 'bg-[color:var(--color-surface-muted)]/60',
                today && 'bg-[color:var(--color-primary-soft)]/40',
              )}
            >
              <div className="mb-0.5 flex items-center justify-between">
                <span
                  className={cn(
                    'font-mono text-2xs font-semibold',
                    today
                      ? 'text-[color:var(--color-text-strong)]'
                      : inMonth
                        ? 'text-[color:var(--color-text-strong)]'
                        : 'text-[color:var(--color-text-faint)]',
                  )}
                >
                  {day.getDate()}
                </span>
                <button
                  type="button"
                  onClick={() => onCreate(dateISO)}
                  aria-label={`Añadir sesión ${dateISO}`}
                  className="flex h-4 w-4 items-center justify-center rounded text-[color:var(--color-text-faint)] opacity-0 transition hover:bg-[color:var(--color-primary-soft)] hover:text-[color:var(--color-text-strong)] hover:opacity-100 focus-visible:opacity-100"
                >
                  <Plus size={10} strokeWidth={2} />
                </button>
              </div>
              <div className="flex flex-col gap-0.5">
                {items.map((s) => (
                  <SessionCard key={s.id} session={s} variant="pill" />
                ))}
                {overflow > 0 && (
                  <span className="px-1 font-mono text-3xs text-[color:var(--color-text-faint)]">
                    +{overflow} más
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </article>
  );
}

// ============================================================
// DAY VIEW
// ============================================================
export function DayView({ onCreate }: { onCreate: (dateISO: string) => void }) {
  const currentDate = useCalendarStore((s) => s.currentDate);
  const sessions = useCalendarStore((s) => s.sessions);
  const filters = useCalendarStore((s) => s.filters);
  const filtered = useMemo(() => applyFilters(sessions, filters), [sessions, filters]);
  const dateISO = isoDate(currentDate);
  const items = useMemo(() => filtered.filter((s) => s.date === dateISO), [filtered, dateISO]);

  // Asignación determinista de horas para sesiones sin startTime — distribuye 6→18h en
  // pasos de ~2h por orden estable de la lista (priorizando sesiones reales sobre soporte).
  const slottedItems = useMemo(() => {
    const sorted = [...items].sort((a, b) => {
      const ai = SORT_ORDER.indexOf(a.type);
      const bi = SORT_ORDER.indexOf(b.type);
      return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
    });
    return sorted.map((s, i) => {
      if (s.startTime) return { session: s, hour: Number(s.startTime.split(':')[0]) };
      return { session: s, hour: 7 + i * 2 };
    });
  }, [items]);

  return (
    <article
      className="rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6"
      data-component-id="CMP-R011.C001-CAL-DayView"
    >
      <header className="mb-5 flex flex-wrap items-center gap-3 border-b border-[color:var(--color-border-soft)] pb-4">
        <span className="font-[family-name:var(--font-display)] text-3xl font-bold leading-none text-[color:var(--color-text-strong)]">
          {currentDate.getDate()}
        </span>
        <div className="flex flex-col gap-0.5">
          <span className="text-md font-semibold capitalize text-[color:var(--color-text-strong)]">
            {longWeekday(currentDate)}
          </span>
          <span className="text-xs text-[color:var(--color-text-muted)]">
            {monthName(currentDate)} {currentDate.getFullYear()}
          </span>
        </div>
        <div className="ml-auto flex items-center gap-5">
          <SummaryStat label="Sesiones" value={String(items.length)} />
          <SummaryStat
            label="Duración"
            value={formatTotalsHours(items.reduce((s, x) => s + (x.metrics.durationMin ?? 0), 0))}
          />
          <SummaryStat
            label="Carga"
            value={String(items.reduce((s, x) => s + (x.metrics.load?.cardiovascular ?? 0), 0))}
          />
        </div>
      </header>
      <div className="grid grid-cols-[80px_1fr] gap-y-2">
        {Array.from({ length: 17 }, (_, i) => i + 5).map((hour) => {
          const slotItems = slottedItems.filter((x) => x.hour === hour).map((x) => x.session);
          return (
            <div key={hour} className="contents">
              <div className="border-r border-[color:var(--color-border-soft)] pr-3 text-right font-mono text-2xs uppercase tracking-wider text-[color:var(--color-text-faint)]">
                {String(hour).padStart(2, '0')}:00
              </div>
              <div className="flex min-h-[44px] flex-col gap-1.5 pl-3">
                {slotItems.map((s) => (
                  <SessionCard key={s.id} session={s} variant="inline" />
                ))}
                {slotItems.length === 0 && (
                  <button
                    type="button"
                    onClick={() => onCreate(dateISO)}
                    className="flex h-9 items-center gap-2 rounded-md border border-dashed border-[color:var(--color-border-soft)] px-3 text-xs text-[color:var(--color-text-faint)] transition hover:border-[color:var(--color-primary)] hover:bg-[color:var(--color-primary-soft)] hover:text-[color:var(--color-text-strong)]"
                  >
                    <Plus size={11} strokeWidth={2} />
                    Añadir a las {String(hour).padStart(2, '0')}:00
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </article>
  );
}

// ============================================================
// YEAR VIEW
// ============================================================
export function YearView() {
  const currentDate = useCalendarStore((s) => s.currentDate);
  const sessions = useCalendarStore((s) => s.sessions);
  const filters = useCalendarStore((s) => s.filters);
  const filtered = useMemo(() => applyFilters(sessions, filters), [sessions, filters]);

  const year = currentDate.getFullYear();
  const months = useMemo(() => Array.from({ length: 12 }, (_, i) => new Date(year, i, 1)), [year]);
  const sessionsByDate = useMemo(() => indexByDate(filtered), [filtered]);

  return (
    <div
      className="grid grid-cols-3 gap-4 lg:grid-cols-4"
      data-component-id="CMP-R011.C001-CAL-YearView"
    >
      {months.map((m) => (
        <article
          key={m.toISOString()}
          className="rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4"
        >
          <header className="mb-3 flex items-center justify-between">
            <span className="font-[family-name:var(--font-display)] text-base font-bold capitalize text-[color:var(--color-text-strong)]">
              {monthName(m)}
            </span>
            <span className="font-mono text-2xs text-[color:var(--color-text-faint)]">{year}</span>
          </header>
          <div className="grid grid-cols-7 gap-0.5">
            {(['L', 'M', 'X', 'J', 'V', 'S', 'D'] as const).map((d) => (
              <div
                key={d}
                className="text-center font-mono text-3xs text-[color:var(--color-text-faint)]"
              >
                {d}
              </div>
            ))}
            {(() => {
              const start = startOfWeek(startOfMonth(m));
              return Array.from({ length: 35 }, (_, i) => {
                const day = addDays(start, i);
                const inMonth = day.getMonth() === m.getMonth();
                const dateISO = isoDate(day);
                const items = sessionsByDate.get(dateISO) ?? [];
                const intensity = Math.min(items.length, 4);
                const today = isToday(day);
                return (
                  <div
                    key={dateISO}
                    className={cn(
                      'flex h-6 items-center justify-center rounded text-3xs font-mono',
                      !inMonth && 'opacity-30',
                      today &&
                        'ring-1 ring-[color:var(--color-primary)] text-[color:var(--color-text-strong)] font-semibold',
                    )}
                    style={
                      inMonth && intensity > 0
                        ? {
                            background: `color-mix(in oklch, var(--color-primary) ${intensity * 18}%, transparent)`,
                            color: intensity >= 3 ? 'white' : 'var(--color-text-strong)',
                          }
                        : undefined
                    }
                    title={items.length ? `${items.length} sesiones` : undefined}
                  >
                    {inMonth ? day.getDate() : ''}
                  </div>
                );
              });
            })()}
          </div>
        </article>
      ))}
    </div>
  );
}

// ============================================================
// LIST VIEW
// ============================================================
export function ListView() {
  const currentDate = useCalendarStore((s) => s.currentDate);
  const weeksVisible = useCalendarStore((s) => s.weeksVisible);
  const sessions = useCalendarStore((s) => s.sessions);
  const filters = useCalendarStore((s) => s.filters);
  const selectSession = useCalendarStore((s) => s.selectSession);
  const filtered = useMemo(() => applyFilters(sessions, filters), [sessions, filters]);

  const start = useMemo(() => startOfWeek(currentDate), [currentDate]);
  const end = useMemo(() => addDays(start, 7 * weeksVisible - 1), [start, weeksVisible]);
  const items = useMemo(() => {
    return filtered
      .filter((s) => {
        const d = parseISODate(s.date);
        return d >= start && d <= end;
      })
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [filtered, start, end]);

  const grouped = useMemo(() => {
    const map = new Map<
      string,
      { weekNumber: number; year: number; sessions: CalendarSession[] }
    >();
    for (const s of items) {
      const dt = parseISODate(s.date);
      const w = isoWeekNumber(dt);
      const y = dt.getFullYear();
      const key = `${y}-W${w}`;
      const entry = map.get(key);
      if (entry) entry.sessions.push(s);
      else map.set(key, { weekNumber: w, year: y, sessions: [s] });
    }
    return Array.from(map.entries());
  }, [items]);

  return (
    <article
      className="overflow-hidden rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)]"
      data-component-id="CMP-R011.C001-CAL-ListView"
    >
      {grouped.map(([key, group]) => (
        <div key={key}>
          <div className="flex items-center justify-between border-b border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-4 py-2">
            <span className="font-mono text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-strong)]">
              Semana {group.weekNumber}
              <span className="ml-1.5 font-normal text-[color:var(--color-text-muted)]">
                {group.year}
              </span>
            </span>
            <span className="text-xs text-[color:var(--color-text-muted)]">
              {group.sessions.length} sesiones
            </span>
          </div>
          <ul className="divide-y divide-[color:var(--color-border-soft)]">
            {group.sessions.map((s) => {
              const meta = getActivityMeta(s.type);
              const date = parseISODate(s.date);
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => selectSession(s.id)}
                    className="flex w-full items-center gap-4 px-4 py-3 text-left transition hover:bg-[color:var(--color-surface-muted)] focus-visible:outline-2 focus-visible:outline-[color:var(--color-primary)]"
                  >
                    <div className="flex w-12 shrink-0 flex-col items-center">
                      <span className="font-mono text-2xs uppercase text-[color:var(--color-text-faint)]">
                        {shortWeekday(date)}
                      </span>
                      <span className="font-[family-name:var(--font-display)] text-lg font-bold text-[color:var(--color-text-strong)]">
                        {date.getDate()}
                      </span>
                    </div>
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md"
                      style={{ background: meta.surface, color: meta.color }}
                    >
                      <ActivityIcon
                        icon={meta.icon}
                        customSportIcon={meta.customSportIcon}
                        size={15}
                        strokeWidth={2}
                      />
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate text-base font-semibold text-[color:var(--color-text-strong)]">
                        {s.title}
                      </span>
                      <span className="truncate text-xs text-[color:var(--color-text-muted)]">
                        {meta.label}
                        {s.metrics.distanceKm ? ` · ${formatDistance(s.metrics.distanceKm)}` : ''}
                        {s.metrics.intensityZone ? ` · ${s.metrics.intensityZone}` : ''}
                        {s.location ? ` · ${s.location}` : ''}
                      </span>
                    </div>
                    {s.metrics.durationMin && (
                      <span className="shrink-0 font-mono text-xs font-medium text-[color:var(--color-text)]">
                        {formatDuration(s.metrics.durationMin)}
                      </span>
                    )}
                    {s.metrics.load?.cardiovascular && (
                      <span className="w-12 shrink-0 text-right font-mono text-xs text-[color:var(--color-text-muted)]">
                        {s.metrics.load?.cardiovascular} Carga
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      {grouped.length === 0 && (
        <output className="block px-6 py-12 text-center text-sm text-[color:var(--color-text-muted)]">
          No hay sesiones en este rango con los filtros activos.
        </output>
      )}
    </article>
  );
}
