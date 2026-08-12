'use client';

import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ActivityIcon } from '@/components/ui/sport-icon';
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
import { TabBar } from '@/shared/ui';
import { ChevronLeft, ChevronRight, Filter, LayoutGrid, Rows3 } from 'lucide-react';
import { useMemo } from 'react';

const VIEWS: ReadonlyArray<{ id: CalendarView; label: string }> = [
  { id: 'day', label: 'Día' },
  { id: 'week', label: 'Semana' },
  { id: 'month', label: 'Mes' },
  { id: 'year', label: 'Año' },
  { id: 'list', label: 'Lista' },
];

const DISPLAYS: ReadonlyArray<{
  id: DisplayMode;
  label: string;
  Icon: typeof Rows3;
}> = [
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

export function CalendarToolbarRow() {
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
      className="flex flex-wrap items-center gap-3"
      data-component-id="CMP-R011.C001-CAL-Toolbar"
    >
      <div className="flex items-center gap-2.5">
        <div className="flex h-7 items-center rounded-md bg-[color:var(--color-surface-muted)]/60 p-0.5">
          <button
            type="button"
            onClick={goPrev}
            aria-label="Periodo anterior"
            className="flex h-6 w-6 items-center justify-center rounded-sm text-[color:var(--color-text-muted)] transition-colors duration-150 ease-out hover:bg-[color:var(--color-surface)] hover:text-[color:var(--color-text-strong)] hover:shadow-[var(--shadow-sm)] focus-visible:outline-2 focus-visible:outline-[color:var(--color-primary)]"
          >
            <ChevronLeft size={14} strokeWidth={2} />
          </button>
          <button
            type="button"
            onClick={goToday}
            className="h-6 rounded-sm px-2 text-xs font-semibold text-[color:var(--color-text)] transition-colors duration-150 ease-out hover:bg-[color:var(--color-surface)] hover:text-[color:var(--color-text-strong)] hover:shadow-[var(--shadow-sm)] focus-visible:outline-2 focus-visible:outline-[color:var(--color-primary)]"
          >
            Hoy
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Periodo siguiente"
            className="flex h-6 w-6 items-center justify-center rounded-sm text-[color:var(--color-text-muted)] transition-colors duration-150 ease-out hover:bg-[color:var(--color-surface)] hover:text-[color:var(--color-text-strong)] hover:shadow-[var(--shadow-sm)] focus-visible:outline-2 focus-visible:outline-[color:var(--color-primary)]"
          >
            <ChevronRight size={14} strokeWidth={2} />
          </button>
        </div>

        <h2 className="text-base font-semibold capitalize leading-none tracking-normal text-[color:var(--color-text-strong)]">
          {rangeLabel}
        </h2>
      </div>

      <div className="ml-auto flex items-center gap-1.5">
        {/* Día · Semana · Mes · Año · Lista. ERA una cápsula gris escrita a mano, MUY parecida
            a la de la app pero no igual: radio `rounded-md` en vez de píldora, `gap-0.5` y
            pastilla de 24 px de alto. El aspecto casi-igual es el peor de los casos —se ve que
            algo baila y no se sabe el qué—. Y sobre todo le faltaba el teclado: se anunciaba
            como `role="tablist"` y no respondía a las flechas, que es prometer un
            comportamiento y no darlo. `TabBar` trae las dos cosas. */}
        <TabBar
          id="calendar-toolbar"
          ariaLabel="Vista del calendario"
          eventId="planning.calendar.tab.select"
          value={view}
          onChange={setView}
          tabs={VIEWS.map((v) => ({ key: v.id, label: v.label }))}
        />

        <span className="h-5 w-px bg-[color:var(--color-border-soft)]" aria-hidden />

        {/* Apilado / Carriles se queda como está y NO pasa a `TabBar`: son dos botones de 24 px
            SIN rótulo, y la pieza compartida es explícitamente «rótulo en caja normal, sin
            icono». Para migrarla habría que inventarles un texto («Apilado», «Carriles») que
            hoy sólo vive en el `title`, y esos dos rótulos duplicarían el ancho de la barra
            justo al lado de las cinco pestañas de vista, que son las que mandan aquí. Además
            no conmuta un panel: cambia cómo se dibuja el MISMO panel. */}
        <div
          role="tablist"
          aria-label="Modo de visualización"
          className="flex items-center gap-0.5 rounded-md bg-[color:var(--color-surface-muted)]/60 p-0.5"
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
                'flex h-6 w-6 items-center justify-center rounded-sm transition-colors duration-150 ease-out outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]',
                display === id
                  ? 'bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] shadow-[var(--shadow-sm)]'
                  : 'text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)]',
              )}
            >
              <Icon size={12} strokeWidth={2} />
            </button>
          ))}
        </div>

        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              className={cn(
                'flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold transition-colors duration-150 ease-out outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]',
                filterCount > 0
                  ? 'bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-primary)] hover:text-[color:var(--color-on-primary)] hover:text-[var(--color-on-primary)]'
                  : 'bg-[color:var(--color-surface-muted)]/60 text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)]',
              )}
            >
              <Filter size={12} strokeWidth={2} />
              Filtros
              {filterCount > 0 && (
                <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[color:var(--color-primary)] px-1 font-mono text-3xs font-semibold tabular-nums text-[var(--color-on-primary)]">
                  {filterCount}
                </span>
              )}
            </button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-[320px]">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="font-mono text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-faint)]">
                Tipos de actividad
              </span>
              {filterCount > 0 && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-2xs font-medium text-[color:var(--color-text-strong)] hover:underline"
                >
                  Limpiar
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {ALL_ACTIVITY_TYPES.map((type) => {
                const m = getActivityMeta(type);
                const active = filters.sports.includes(type);
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => toggleSport(type)}
                    className={cn(
                      'flex items-center gap-2 rounded-md border px-2 py-1.5 text-left text-xs transition outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]',
                      active
                        ? 'border-transparent text-[color:var(--color-text-strong)]'
                        : 'border-[color:var(--color-border-soft)] text-[color:var(--color-text)] hover:bg-[color:var(--color-surface-muted)]',
                    )}
                    style={active ? { background: m.surface, color: m.color } : undefined}
                    aria-pressed={active}
                  >
                    <ActivityIcon
                      icon={m.icon}
                      customSportIcon={m.customSportIcon}
                      size={12}
                      strokeWidth={2}
                    />
                    <span className="truncate">{m.label}</span>
                  </button>
                );
              })}
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}

export function CalendarFiltersBar() {
  const filters = useCalendarStore((s) => s.filters);
  const toggleSport = useCalendarStore((s) => s.toggleSportFilter);
  const toggleStatus = useCalendarStore((s) => s.toggleStatusFilter);
  const toggleSource = useCalendarStore((s) => s.toggleSourceFilter);
  const resetFilters = useCalendarStore((s) => s.resetFilters);

  const filterCount = filters.sports.length + filters.statuses.length + filters.sources.length;
  if (filterCount === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)]/95 px-3 py-2 backdrop-blur-md">
      <span className="font-mono text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-faint)]">
        Filtros activos
      </span>
      {filters.sports.map((type) => {
        const m = getActivityMeta(type);
        return (
          <button
            key={`sport-${type}`}
            type="button"
            onClick={() => toggleSport(type)}
            className="flex items-center gap-1 rounded-full px-2 py-0.5 text-2xs font-medium transition outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]"
            style={{ background: m.surface, color: m.color }}
            aria-label={`Quitar filtro ${m.label}`}
          >
            <ActivityIcon
              icon={m.icon}
              customSportIcon={m.customSportIcon}
              size={10}
              strokeWidth={2}
            />
            {m.label}
            <span className="ml-1 text-xs leading-none opacity-60">×</span>
          </button>
        );
      })}
      {filters.statuses.map((s) => (
        <button
          key={`status-${s}`}
          type="button"
          onClick={() => toggleStatus(s)}
          className="flex items-center gap-1 rounded-full bg-[color:var(--color-surface-muted)] px-2 py-0.5 text-2xs font-medium text-[color:var(--color-text)] transition outline-none hover:bg-[color:var(--color-surface-inset)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]"
        >
          {STATUS_LABELS[s]}
          <span className="ml-1 text-xs leading-none opacity-60">×</span>
        </button>
      ))}
      {filters.sources.map((src) => (
        <button
          key={`source-${src}`}
          type="button"
          onClick={() => toggleSource(src)}
          className="flex items-center gap-1 rounded-full bg-[color:var(--color-surface-muted)] px-2 py-0.5 text-2xs font-medium text-[color:var(--color-text)] transition outline-none hover:bg-[color:var(--color-surface-inset)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]"
        >
          {SOURCE_LABELS[src]}
          <span className="ml-1 text-xs leading-none opacity-60">×</span>
        </button>
      ))}
      <button
        type="button"
        onClick={resetFilters}
        className="ml-auto text-2xs font-medium text-[color:var(--color-text-strong)] transition hover:underline focus-visible:outline-2 focus-visible:outline-[color:var(--color-primary)]"
      >
        Limpiar todos
      </button>
    </div>
  );
}
