'use client';

import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useCalendarStore } from '@/lib/data/calendar-store';
import type { CalendarView, DisplayMode } from '@/lib/data/calendar-types';
import {
  ALL_ACTIVITY_TYPES,
  addDays,
  endOfMonth,
  formatRange,
  getActivityMeta,
  startOfMonth,
  startOfWeek,
} from '@/lib/data/calendar-utils';
import { cn } from '@/lib/utils/cn';
import { ChevronLeft, ChevronRight, Filter, LayoutGrid, Rows3 } from 'lucide-react';
import { useMemo } from 'react';

const VIEWS: ReadonlyArray<{ id: CalendarView; label: string }> = [
  { id: 'day', label: 'Día' },
  { id: 'week', label: 'Semana' },
  { id: 'month', label: 'Mes' },
  { id: 'year', label: 'Año' },
  { id: 'list', label: 'Lista' },
];

const DISPLAYS: ReadonlyArray<{ id: DisplayMode; label: string; Icon: typeof Rows3 }> = [
  { id: 'stacked', label: 'Apilado', Icon: Rows3 },
  { id: 'lanes', label: 'Carriles', Icon: LayoutGrid },
];

const STATUS_LABELS: Record<string, string> = {
  planned: 'Planificadas',
  completed: 'Completadas',
  missed: 'Perdidas',
  live: 'En vivo',
};

const SOURCE_LABELS: Record<string, string> = {
  siku: 'SIKU',
  coach: 'Coach',
  manual: 'Manual',
  plan: 'Plan',
};

export function CalendarToolbar() {
  const view = useCalendarStore((s) => s.view);
  const display = useCalendarStore((s) => s.display);
  const weeksVisible = useCalendarStore((s) => s.weeksVisible);
  const currentDate = useCalendarStore((s) => s.currentDate);
  const filters = useCalendarStore((s) => s.filters);
  const setView = useCalendarStore((s) => s.setView);
  const setDisplay = useCalendarStore((s) => s.setDisplay);
  const goPrev = useCalendarStore((s) => s.goPrev);
  const goNext = useCalendarStore((s) => s.goNext);
  const goToday = useCalendarStore((s) => s.goToday);
  const toggleSport = useCalendarStore((s) => s.toggleSportFilter);
  const toggleStatus = useCalendarStore((s) => s.toggleStatusFilter);
  const toggleSource = useCalendarStore((s) => s.toggleSourceFilter);
  const resetFilters = useCalendarStore((s) => s.resetFilters);

  const rangeLabel = useMemo(() => {
    if (view === 'day') {
      return currentDate.toLocaleDateString('es-ES', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
    }
    if (view === 'week') {
      const start = startOfWeek(currentDate);
      const end = addDays(start, 7 * weeksVisible - 1);
      return formatRange(start, end);
    }
    if (view === 'month') {
      return formatRange(startOfMonth(currentDate), endOfMonth(currentDate));
    }
    if (view === 'year') {
      return String(currentDate.getFullYear());
    }
    return formatRange(startOfWeek(currentDate), addDays(startOfWeek(currentDate), 27));
  }, [view, weeksVisible, currentDate]);

  const filterCount = filters.sports.length + filters.statuses.length + filters.sources.length;

  return (
    <div
      className="sticky top-0 z-20 -mx-12 px-12"
      data-component-id="CMP-R011.C001-CAL-ToolbarSticky"
    >
      <div
        className="flex flex-wrap items-center gap-3 rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)]/95 px-3 py-2 shadow-[var(--shadow-sm)] backdrop-blur-md"
        data-component-id="CMP-R011.C001-CAL-Toolbar"
      >
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={goToday}
            className="rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-3 py-1.5 text-[12.5px] font-medium text-[color:var(--color-text)] transition hover:border-[color:var(--color-border)] hover:bg-[color:var(--color-surface-muted)] focus-visible:outline-2 focus-visible:outline-[color:var(--color-primary)]"
          >
            Hoy
          </button>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Periodo anterior"
            className="flex h-8 w-8 items-center justify-center rounded-md text-[color:var(--color-text-muted)] transition hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text)] focus-visible:outline-2 focus-visible:outline-[color:var(--color-primary)]"
          >
            <ChevronLeft size={16} strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Periodo siguiente"
            className="flex h-8 w-8 items-center justify-center rounded-md text-[color:var(--color-text-muted)] transition hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text)] focus-visible:outline-2 focus-visible:outline-[color:var(--color-primary)]"
          >
            <ChevronRight size={16} strokeWidth={1.75} />
          </button>
        </div>

        <span className="font-mono text-[12.5px] font-medium capitalize tracking-tight text-[color:var(--color-text-strong)]">
          {rangeLabel}
        </span>

        <div className="ml-auto flex items-center gap-3">
          <div
            role="tablist"
            aria-label="Vista del calendario"
            className="flex items-center gap-0.5 rounded-md bg-[color:var(--color-surface-muted)] p-0.5"
          >
            {VIEWS.map((v) => (
              <button
                key={v.id}
                type="button"
                role="tab"
                aria-selected={view === v.id}
                onClick={() => setView(v.id)}
                className={cn(
                  'h-7 rounded-[5px] px-3 text-[12px] font-medium transition outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]',
                  view === v.id
                    ? 'bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] shadow-[var(--shadow-sm)]'
                    : 'text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text)]',
                )}
              >
                {v.label}
              </button>
            ))}
          </div>

          <div
            role="tablist"
            aria-label="Modo de visualización"
            className="flex items-center gap-0.5 rounded-md bg-[color:var(--color-surface-muted)] p-0.5"
          >
            {DISPLAYS.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={display === id}
                aria-label={label}
                title={label}
                onClick={() => setDisplay(id)}
                className={cn(
                  'flex h-7 items-center gap-1.5 rounded-[5px] px-2.5 text-[11.5px] font-medium transition outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]',
                  display === id
                    ? 'bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] shadow-[var(--shadow-sm)]'
                    : 'text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text)]',
                )}
              >
                <Icon size={12} strokeWidth={2} />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                className={cn(
                  'flex h-8 items-center gap-2 rounded-md border px-3 text-[12.5px] font-medium transition outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]',
                  filterCount > 0
                    ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)] text-[color:var(--color-primary)]'
                    : 'border-[color:var(--color-border-soft)] text-[color:var(--color-text)] hover:border-[color:var(--color-border)] hover:bg-[color:var(--color-surface-muted)]',
                )}
              >
                <Filter size={13} strokeWidth={1.75} />
                Filtros
                {filterCount > 0 && (
                  <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[color:var(--color-primary)] px-1 font-mono text-[9.5px] font-semibold text-white">
                    {filterCount}
                  </span>
                )}
              </button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-[320px]">
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[color:var(--color-text-faint)]">
                  Tipos de actividad
                </span>
                {filterCount > 0 && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="text-[11px] font-medium text-[color:var(--color-primary)] hover:underline"
                  >
                    Limpiar
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {ALL_ACTIVITY_TYPES.map((type) => {
                  const m = getActivityMeta(type);
                  const Icon = m.icon;
                  const active = filters.sports.includes(type);
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => toggleSport(type)}
                      className={cn(
                        'flex items-center gap-2 rounded-md border px-2 py-1.5 text-left text-[12px] transition outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]',
                        active
                          ? 'border-transparent text-[color:var(--color-text-strong)]'
                          : 'border-[color:var(--color-border-soft)] text-[color:var(--color-text)] hover:bg-[color:var(--color-surface-muted)]',
                      )}
                      style={active ? { background: m.surface, color: m.color } : undefined}
                      aria-pressed={active}
                    >
                      <Icon size={12} strokeWidth={2} />
                      <span className="truncate">{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </PopoverContent>
          </Popover>
        </div>
      </div>

      {filterCount > 0 && (
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)]/95 px-3 py-2 backdrop-blur-md">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[color:var(--color-text-faint)]">
            Filtros activos
          </span>
          {filters.sports.map((type) => {
            const m = getActivityMeta(type);
            const Icon = m.icon;
            return (
              <button
                key={`sport-${type}`}
                type="button"
                onClick={() => toggleSport(type)}
                className="flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium transition outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]"
                style={{ background: m.surface, color: m.color }}
                aria-label={`Quitar filtro ${m.label}`}
              >
                <Icon size={10} strokeWidth={2} />
                {m.label}
                <span className="ml-1 text-[12px] leading-none opacity-60">×</span>
              </button>
            );
          })}
          {filters.statuses.map((s) => (
            <button
              key={`status-${s}`}
              type="button"
              onClick={() => toggleStatus(s)}
              className="flex items-center gap-1 rounded-full bg-[color:var(--color-surface-muted)] px-2 py-0.5 text-[11px] font-medium text-[color:var(--color-text)] transition outline-none hover:bg-[color:var(--color-surface-inset)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]"
            >
              {STATUS_LABELS[s]}
              <span className="ml-1 text-[12px] leading-none opacity-60">×</span>
            </button>
          ))}
          {filters.sources.map((src) => (
            <button
              key={`source-${src}`}
              type="button"
              onClick={() => toggleSource(src)}
              className="flex items-center gap-1 rounded-full bg-[color:var(--color-surface-muted)] px-2 py-0.5 text-[11px] font-medium text-[color:var(--color-text)] transition outline-none hover:bg-[color:var(--color-surface-inset)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]"
            >
              {SOURCE_LABELS[src]}
              <span className="ml-1 text-[12px] leading-none opacity-60">×</span>
            </button>
          ))}
          <button
            type="button"
            onClick={resetFilters}
            className="ml-auto text-[11px] font-medium text-[color:var(--color-primary)] transition hover:underline focus-visible:outline-2 focus-visible:outline-[color:var(--color-primary)]"
          >
            Limpiar todos
          </button>
        </div>
      )}
    </div>
  );
}
