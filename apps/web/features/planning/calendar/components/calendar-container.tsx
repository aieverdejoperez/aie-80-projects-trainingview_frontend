'use client';

// calendar-container.tsx — wiring estable de la pantalla calendar (Figma 16893-16509).
//
// Concentra TODA la lógica de datos del calendario enriquecido SIN store local:
//   - GET /calendars                       → selector multi-calendario (useCalendarsQuery)
//   - GET /activities/calendar             → eventos enriquecidos del calendario (useCalendarViewQuery)
//   - GET /calendars/{id}/days/{date}      → detalle del día seleccionado (useCalendarDayQuery)
// Deriva los view-models del diseño de MES (grid 6×7 con chips por día + sidebar de detalle
// del día) y renderiza <CalendarView/>. El tab de vista, el filtro de deporte y el día
// seleccionado son estado LOCAL (aún sin backend); el swap a real es solo el flag MOCK.

import { NewSessionModal } from '@/components/planning/calendar/new-session-modal';
import { apiClient } from '@/lib/api/client';
import { useTrack } from '@/shared/analytics';
import { type QueryClient, useQueryClient } from '@tanstack/react-query';
import { getISOWeek } from 'date-fns';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SeasonsContainer } from '../../seasons/components/seasons-container';
import type { CalendarEventHeader, CalendarSport } from '../api/contracts/calendar-view.contract';
import {
  useCalendarDayQuery,
  useCalendarViewQuery,
  useCalendarsQuery,
  useCreateCalendarMutation,
} from '../api/queries';
import {
  useActivityVisibilityQuery,
  useSetActivityVisibilityMutation,
} from '../api/queries/activity-visibility.queries';
import { CalendarMonthView } from './calendar-month-view';
import { CalendarView } from './calendar-view';
import type {
  CalendarApiSync,
  CalendarDayCell,
  CalendarDayChip,
  CalendarDayDetailVM,
  CalendarLoadLevel,
  CalendarMonthGrid,
  CalendarOption,
  CalendarSeasonSummaryVM,
  CalendarSportGlyph,
  CalendarViewTab,
} from './calendar-view-props';
import { CalendarWeekView } from './calendar-week-view';
import { SessionDetailModal } from './session-detail-modal';

const MAX_CHIPS_PER_DAY = 6;

// Actualización optimista del drag&drop sobre las cachés de LISTA del calendario
// (['planning','calendar', params]). OJO: las claves hermanas
// ['planning','calendar','day',...] y ['planning','calendar','summary',...] cachean
// OBJETOS, no arrays; un matcher por prefijo las incluiría y el .map crashearía con el
// detalle de día cacheado. El predicate las excluye y la guarda de Array.isArray protege
// ante futuros cambios de forma de la caché. Exportada para test.
export function applyOptimisticMove(
  queryClient: QueryClient,
  eventId: string,
  targetDateISO: string,
): void {
  queryClient.setQueriesData(
    {
      predicate: (query) => {
        const key = query.queryKey;
        return (
          key.length === 3 &&
          key[0] === 'planning' &&
          key[1] === 'calendar' &&
          typeof key[2] === 'object' &&
          key[2] !== null
        );
      },
    },
    (old: unknown) => {
      // Guarda defensiva: si la caché no es la lista esperada, no tocarla.
      if (!Array.isArray(old)) return old;
      return (old as CalendarEventHeader[]).map((ev) =>
        ev.eventId === eventId ? { ...ev, startAtUtc: `${targetDateISO}T09:00:00Z` } : ev,
      );
    },
  );
}
// Solo las disciplinas con pictograma en el set oficial (shared/ui SportGlyph). El
// contrato CalendarSport incluye disciplinas SIN glyph todavía (triathlon, climbing):
// esas se mapean a `null` (chip/sesión sin icono) en vez de pasar un nombre que el
// primitivo no sabe pintar (causaba el crash de render en /season/calendar).
const SPORT_GLYPH_SET = new Set<CalendarSportGlyph>([
  'running',
  'cycling',
  'swimming',
  'strength',
  'trail',
  'yoga',
]);

// Formatos es-ES (UTC: la fecha del día es unidad de calendario, no instante con zona).
const weekdayShortFmt = new Intl.DateTimeFormat('es-ES', {
  weekday: 'short',
  timeZone: 'UTC',
});
const weekdayLongFmt = new Intl.DateTimeFormat('es-ES', {
  weekday: 'long',
  timeZone: 'UTC',
});
const longDateFmt = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});
// Mes y año se formatean por SEPARADO a propósito. El patrón es-ES de
// `{ month: 'long', year: 'numeric' }` intercala la preposición ("junio de 2026"),
// y el diseño pide "JUNIO 2026". El "de" lo mete el idioma, no el código, así que
// no se puede quitar con un replace sin romper otros locales.
const monthLongFmt = new Intl.DateTimeFormat('es-ES', {
  month: 'long',
  timeZone: 'UTC',
});
const rangeFmt = new Intl.DateTimeFormat('es-ES', {
  day: '2-digit',
  month: 'short',
  timeZone: 'UTC',
});

function isoDate(d: Date): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

function formatDuration(totalMin: number): string {
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h}h`;
  return `${h}h${String(m).padStart(2, '0')}`;
}

function formatDurationLong(totalMin: number): string {
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

function asSportGlyph(sport: CalendarSport | undefined): CalendarSportGlyph | null {
  return sport && SPORT_GLYPH_SET.has(sport as CalendarSportGlyph)
    ? (sport as CalendarSportGlyph)
    : null;
}

/** Construye el chip de la grid a partir del evento enriquecido. */
export function toChip(ev: CalendarEventHeader): CalendarDayChip {
  const parts: string[] = [formatDuration(ev.durationMin)];
  if (ev.distanceKm && ev.distanceKm > 0) parts.push(`${ev.distanceKm} km`);
  const secondary = ev.volumeUnits && ev.volumeUnits > 0 ? `${ev.volumeUnits} Uds` : '';
  return {
    eventId: ev.eventId,
    activityId: ev.eventId,
    sourceModule: ev.sourceModule,
    eventType: ev.eventType,
    sport: asSportGlyph(ev.sport),
    customIconSvg: ev.customIconSvg,
    primaryLabel: parts.join(' · '),
    secondaryLabel: secondary,
    title: ev.title,
    block: ev.block,
    startAtUtc: ev.startAtUtc,
    durationMin: ev.durationMin,
    status: ev.status,
  };
}

/** Construye la grid de mes (6 semanas L→D) centrada en `anchor`, con eventos por día. */
function buildMonthGrid(
  anchor: Date,
  todayISO: string,
  selectedISO: string,
  eventsByDay: Map<string, CalendarEventHeader[]>,
  sportFilter: CalendarSport | null,
): CalendarMonthGrid {
  const year = anchor.getUTCFullYear();
  const month = anchor.getUTCMonth();

  // Primer día del mes y arranque de la grid en lunes (L=1 … D=0→7).
  const first = new Date(Date.UTC(year, month, 1));
  const firstDow = (first.getUTCDay() + 6) % 7; // 0 = lunes
  const gridStart = new Date(first);
  gridStart.setUTCDate(first.getUTCDate() - firstDow);

  const weekdayLabels = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

  const weeks: CalendarDayCell[][] = [];
  const cursor = new Date(gridStart);
  for (let w = 0; w < 6; w++) {
    const week: CalendarDayCell[] = [];
    for (let d = 0; d < 7; d++) {
      const dateISO = isoDate(cursor);
      const dayEvents = (eventsByDay.get(dateISO) ?? [])
        .filter((ev) => !sportFilter || ev.sport === sportFilter)
        .slice()
        .sort((a, b) => a.position - b.position || a.startAtUtc.localeCompare(b.startAtUtc));
      const chips = dayEvents.slice(0, MAX_CHIPS_PER_DAY).map(toChip);
      week.push({
        dateISO,
        dayNumber: cursor.getUTCDate(),
        inCurrentMonth: cursor.getUTCMonth() === month,
        isToday: dateISO === todayISO,
        isSelected: dateISO === selectedISO,
        chips,
        overflowCount: Math.max(0, dayEvents.length - MAX_CHIPS_PER_DAY),
      });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    weeks.push(week);
  }

  return { weekdayLabels, weeks };
}

const LEVEL_LABEL: Record<CalendarLoadLevel, CalendarLoadLevel> = {
  alta: 'alta',
  media: 'media',
  baja: 'baja',
};

/**
 * Gate de la ruta /season/calendar:
 *   - Mientras carga / si falla la lista de calendarios → deja que el board del calendario
 *     gestione su propio estado (skeleton/error in-place, como hasta ahora).
 *   - Si la lista resuelve con 0 calendarios (aún sin Temporada creada) → renderiza la
 *     pantalla de Temporadas en estado vacío (Figma 17152-26188). Se REUTILIZA tal cual el
 *     `SeasonsContainer` (cabecera "Temporadas" + buscador/filtro + "Nueva temporada" +
 *     card de empty), que ya es 1:1 con ese diseño — DRY: cero componentes nuevos.
 *   - Con ≥1 calendario → el board de mes de siempre.
 *
 * El gate llama a `useCalendarsQuery` igual que el board; TanStack Query deduplica por
 * queryKey, así que no hay doble fetch. Vive en su propio componente para no romper el
 * orden de hooks del board cuando se ramifica.
 */
export function CalendarContainer({
  activeView = 'programming',
}: { activeView?: 'programming' | 'week' | 'month' }) {
  const calendarsQuery = useCalendarsQuery();

  // Solo decidimos el vacío cuando la lista ha resuelto OK; loading/error los maneja el
  // board (mantiene su skeleton/mensaje de error en sitio).
  if (calendarsQuery.isSuccess && (calendarsQuery.data?.length ?? 0) === 0) {
    return <SeasonsContainer />;
  }

  return <CalendarBoard activeView={activeView} />;
}

function CalendarBoard({ activeView }: { activeView: 'programming' | 'week' | 'month' }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams.toString();

  const [selectedCalendarId, setSelectedCalendarId] = useState<string | null>(null);
  const activeTab: CalendarViewTab = activeView === 'programming' ? 'schedule' : activeView;
  const [sportFilter, setSportFilter] = useState<CalendarSport | null>(null);
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(null);
  const [openedSessionId, setOpenedSessionId] = useState<string | null>(null);
  const track = useTrack();

  // Día seleccionado: por defecto hoy.
  const todayISO = useMemo(() => isoDate(new Date()), []);
  const [selectedDate, setSelectedDate] = useState<string>(todayISO);

  useEffect(() => {
    const d = searchParams.get('date');
    if (d && /^\d{4}-\d{2}-\d{2}$/.test(d)) {
      setSelectedDate(d);
    }
  }, [search]);

  // Mes ancla de la grid = el mes del día seleccionado.
  const anchor = useMemo(() => {
    const [y, m] = selectedDate.split('-').map(Number);
    return new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, 1));
  }, [selectedDate]);

  // Rango UTC de la grid visible (mes ± semanas de relleno) para el contrato de eventos.
  const range = useMemo(() => {
    const from = new Date(anchor);
    from.setUTCDate(from.getUTCDate() - 7);
    const to = new Date(anchor);
    to.setUTCMonth(to.getUTCMonth() + 1);
    to.setUTCDate(to.getUTCDate() + 7);
    return { fromUtc: from.toISOString(), toUtc: to.toISOString() };
  }, [anchor]);

  const calendarsQuery = useCalendarsQuery();

  useEffect(() => {
    if (selectedCalendarId || !calendarsQuery.data?.length) return;
    const def = calendarsQuery.data.find((c) => c.isDefault) ?? calendarsQuery.data[0];
    if (def) setSelectedCalendarId(def.calendarId);
  }, [calendarsQuery.data, selectedCalendarId]);

  const calendarId = selectedCalendarId ?? '';
  const viewQueryEnabled = calendarId.length > 0;
  const viewQuery = useCalendarViewQuery({ calendarId, ...range }, viewQueryEnabled);
  const dayQuery = useCalendarDayQuery({ calendarId, date: selectedDate }, viewQueryEnabled);

  // Logging estructurado de errores para diagnóstico
  useEffect(() => {
    if (calendarsQuery.isError) {
      console.error('[CalendarBoard] Error cargando lista de calendarios:', calendarsQuery.error);
    }
    if (viewQuery.isError) {
      console.error(
        '[CalendarBoard] Error cargando vista de eventos de calendario:',
        viewQuery.error,
      );
    }
  }, [calendarsQuery.isError, calendarsQuery.error, viewQuery.isError, viewQuery.error]);

  const [hasTimedOut, setHasTimedOut] = useState(false);
  useEffect(() => {
    if (calendarsQuery.isPending || (viewQueryEnabled && viewQuery.isPending && !viewQuery.data)) {
      const timer = setTimeout(() => {
        setHasTimedOut(true);
        console.error('[CalendarBoard] Timeout cargando datos de calendario', {
          calendarId,
          activeView,
          calendarsPending: calendarsQuery.isPending,
          viewPending: viewQuery.isPending,
        });
      }, 10000);
      return () => clearTimeout(timer);
    }
    setHasTimedOut(false);
  }, [
    calendarsQuery.isPending,
    viewQueryEnabled,
    viewQuery.isPending,
    viewQuery.data,
    calendarId,
    activeView,
  ]);

  // Fallo al sincronizar movimientos de drag&drop (flush del buffer): se refleja en el
  // estado de sync visible para que el usuario sepa que hay cambios sin guardar.
  const [moveSyncFailed, setMoveSyncFailed] = useState(false);

  const apiSync: CalendarApiSync =
    hasTimedOut ||
    moveSyncFailed ||
    calendarsQuery.isError ||
    (viewQueryEnabled && viewQuery.isError && !viewQuery.data)
      ? 'error'
      : calendarsQuery.isPending || (viewQueryEnabled && viewQuery.isPending && !viewQuery.data)
        ? 'loading'
        : 'ready';

  const calendars: CalendarOption[] = useMemo(
    () =>
      (calendarsQuery.data ?? []).map((c) => ({
        calendarId: c.calendarId,
        name: c.name,
        isDefault: c.isDefault,
        color: c.color,
        eventCount: c.eventCount,
      })),
    [calendarsQuery.data],
  );

  // Eventos deduplicados por ID para evitar duplicados si la API los devuelve por error.
  const deduplicatedEvents = useMemo(() => {
    const list: CalendarEventHeader[] = [];
    const seen = new Set<string>();
    for (const ev of viewQuery.data ?? []) {
      if (seen.has(ev.eventId)) continue;
      seen.add(ev.eventId);
      list.push(ev);
    }
    return list;
  }, [viewQuery.data]);

  // Eventos indexados por día (UTC) para la grid.
  const eventsByDay = useMemo(() => {
    const map = new Map<string, CalendarEventHeader[]>();
    for (const ev of deduplicatedEvents) {
      const key = isoDate(new Date(ev.startAtUtc));
      const list = map.get(key) ?? [];
      list.push(ev);
      map.set(key, list);
    }
    return map;
  }, [deduplicatedEvents]);
  const activityVisibilityQuery = useActivityVisibilityQuery(selectedActivityId ?? '');
  const activityVisibilityMutation = useSetActivityVisibilityMutation({
    activityId: selectedActivityId ?? '',
    onSuccess: (data) => {
      track('planning.calendar.change_activity_visibility', {
        activityId: data.activityId,
        configuredIsPublic: data.configuredIsPublic,
      });
    },
  });

  const seasonSummary = useMemo<CalendarSeasonSummaryVM>(() => {
    const events = deduplicatedEvents;
    let totalMinutes = 0;
    let totalDistanceKm = 0;
    let totalSessions = 0;
    let totalLoad = 0;

    const sportMinutes: Record<string, number> = {};

    for (const ev of events) {
      totalMinutes += ev.durationMin;
      totalDistanceKm += ev.distanceKm ?? 0;
      totalSessions += 1;
      totalLoad += ev.load;

      if (ev.sport) {
        sportMinutes[ev.sport] = (sportMinutes[ev.sport] || 0) + ev.durationMin;
      }
    }

    const sports = Object.entries(sportMinutes)
      .map(([sport, minutes]) => ({
        sport: sport as CalendarSportGlyph,
        percent: totalMinutes > 0 ? (minutes / totalMinutes) * 100 : 0,
      }))
      .sort((a, b) => b.percent - a.percent);

    return {
      volumeHours: Math.floor(totalMinutes / 60),
      volumeMinutes: totalMinutes % 60,
      totalDistanceKm: Math.round(totalDistanceKm),
      totalSessions,
      averageLoad: totalSessions > 0 ? Math.round(totalLoad / totalSessions) : 0,
      sports,
    };
  }, [viewQuery.data]);

  const monthGrid = useMemo(
    () => buildMonthGrid(anchor, todayISO, selectedDate, eventsByDay, sportFilter),
    [anchor, todayISO, selectedDate, eventsByDay, sportFilter],
  );

  const periodLabel = useMemo(() => {
    if (activeView === 'week') {
      const week = monthGrid.weeks.find((w) => w.some((d) => d.isSelected)) || monthGrid.weeks[0];
      const firstDay = week?.[0];
      if (firstDay) {
        const first = new Date(`${firstDay.dateISO}T00:00:00Z`);
        return `SEMANA ${getISOWeek(first)}`;
      }
    }
    return `${monthLongFmt.format(anchor)} ${anchor.getUTCFullYear()}`.toUpperCase();
  }, [anchor, activeView, monthGrid]);

  // Etiqueta de rango de fechas de la cabecera
  const dateRangeLabel = useMemo(() => {
    if (activeView === 'week') {
      const week = monthGrid.weeks.find((w) => w.some((d) => d.isSelected)) || monthGrid.weeks[0];
      const firstDay = week?.[0];
      const lastDay = week?.[week.length - 1];
      if (firstDay && lastDay) {
        const first = new Date(`${firstDay.dateISO}T00:00:00Z`);
        const last = new Date(`${lastDay.dateISO}T00:00:00Z`);
        return `${rangeFmt.format(first)} – ${rangeFmt.format(last)} ${last.getUTCFullYear()}`;
      }
    }

    // Para mes y schedule, mostrar el rango del mes actual (ej: 01 al 31)
    const firstDay = new Date(anchor);
    const lastDay = new Date(anchor);
    lastDay.setUTCMonth(lastDay.getUTCMonth() + 1);
    lastDay.setUTCDate(0);
    return `${rangeFmt.format(firstDay)} – ${rangeFmt.format(lastDay)} ${lastDay.getUTCFullYear()}`;
  }, [monthGrid, anchor, activeView]);

  // Detalle del día (sidebar) derivado del contrato calendar-day.
  const dayDetail: CalendarDayDetailVM | null = useMemo(() => {
    const d = dayQuery.data;
    if (!d) return null;
    const dayDate = new Date(`${d.date}T00:00:00Z`);
    const zoneMins = [d.zones.z1Min, d.zones.z2Min, d.zones.z3Min, d.zones.z4Min, d.zones.z5Min];
    const zonesTotal = zoneMins.reduce((a, b) => a + b, 0);

    return {
      header: {
        dayNumber: dayDate.getUTCDate(),
        weekdayLabel: weekdayLongFmt.format(dayDate).toUpperCase(),
        longDateLabel: longDateFmt.format(dayDate),
        loadLevel: LEVEL_LABEL[d.loadLevel],
      },
      sessions: d.sessions.map((s) => {
        const meta = [s.category, `${s.durationMin} min`];
        if (s.exercises !== undefined) meta.push(`${s.exercises} ej`);
        meta.push(`${s.tss} TSS`);
        return {
          sessionId: s.sessionId,
          sport: s.sport as CalendarSportGlyph,
          title: s.title,
          metaLabel: meta.join(' · '),
          timeLabel: s.timeLabel,
        };
      }),
      kpis: [
        { value: formatDurationLong(d.kpis.volumeMin), label: 'VOLUMEN' },
        { value: String(d.kpis.tss), label: 'TSS' },
        { value: capitalize(d.kpis.loadLevel), label: 'CARGA' },
        { value: `${d.kpis.distanceKm} km`, label: 'DISTANCIA' },
        { value: d.kpis.calories.toLocaleString('es-ES'), label: 'CALORÍAS' },
        { value: `${d.kpis.elevationM} m`, label: 'DESNIVEL' },
      ],
      zones: zoneMins.map((minutes, i) => {
        const zoneDistance = zonesTotal > 0 ? (minutes / zonesTotal) * (d.kpis.distanceKm ?? 0) : 0;
        return {
          label: `Z${i + 1}`,
          colorVar: `--color-zone-${i + 1}`,
          minutes,
          percent: zonesTotal > 0 ? (minutes / zonesTotal) * 100 : 0,
          distanceKm: Number.parseFloat(zoneDistance.toFixed(1)),
        };
      }),
      zonesTotalLabel: formatDurationLong(zonesTotal),
      form: {
        fitness: d.form.fitness,
        fatigue: d.form.fatigue,
        freshness: d.form.freshness,
        statusLabel: d.form.statusLabel,
      },
      weekTitle: `RESUMEN · SEMANA ${d.weekSummary.weekNumber}`,
      weekStats: [
        {
          icon: 'calendar',
          label: 'DURACIÓN',
          value: formatDurationLong(d.weekSummary.durationMin),
        },
        {
          icon: 'route',
          label: 'DISTANCIA',
          value: `${d.weekSummary.distanceKm} km`,
        },
        {
          icon: 'line',
          label: 'SESIONES',
          value: String(d.weekSummary.sessions),
        },
        { icon: 'zap', label: 'CARGA', value: `${d.weekSummary.loadTss} TSS` },
      ],
    };
  }, [dayQuery.data]);

  const apiEventCount = viewQuery.data?.length ?? 0;

  // Filtro de deporte legible (estado local, sin backend aún).
  const sportFilterLabel = sportFilter ? capitalize(sportFilter) : 'Deporte';

  useEffect(() => {
    const newSession = searchParams.get('newSession');
    const prefill = searchParams.get('prefill');
    if (newSession && prefill) router.replace(pathname, { scroll: false });
  }, [search, router, pathname]);

  const createCalendarMutation = useCreateCalendarMutation({
    onSuccess: (created) => setSelectedCalendarId(created.calendarId),
  });

  // ── Handlers ──────────────────────────────────────────────────────────────────
  const onPrevPeriod = useCallback(() => {
    if (activeView === 'week') {
      const d = new Date(`${selectedDate}T00:00:00Z`);
      d.setUTCDate(d.getUTCDate() - 7);
      setSelectedDate(isoDate(d));
      return;
    }
    const d = new Date(`${selectedDate}T00:00:00Z`);
    d.setUTCMonth(d.getUTCMonth() - 1);
    d.setUTCDate(1);
    setSelectedDate(isoDate(d));
  }, [selectedDate, activeView]);

  const onNextPeriod = useCallback(() => {
    if (activeView === 'week') {
      const d = new Date(`${selectedDate}T00:00:00Z`);
      d.setUTCDate(d.getUTCDate() + 7);
      setSelectedDate(isoDate(d));
      return;
    }
    const d = new Date(`${selectedDate}T00:00:00Z`);
    d.setUTCMonth(d.getUTCMonth() + 1);
    d.setUTCDate(1);
    setSelectedDate(isoDate(d));
  }, [selectedDate, activeView]);

  const onSelectDay = useCallback((dateISO: string) => setSelectedDate(dateISO), []);
  const onOpenSession = useCallback((sessionId: string) => {
    setOpenedSessionId(sessionId);
  }, []);
  const onExpandDay = useCallback((dateISO: string) => setSelectedDate(dateISO), []);
  const onToggleSportFilter = useCallback(() => {
    // Estado local provisional: cicla null → running → cycling → swimming → strength → null.
    setSportFilter((prev) => {
      const order: (CalendarSport | null)[] = [null, 'running', 'cycling', 'swimming', 'strength'];
      const i = order.indexOf(prev);
      return order[(i + 1) % order.length] ?? null;
    });
  }, []);

  const onCreateCalendar = useCallback(() => {
    const count = calendarsQuery.data?.length ?? 0;
    createCalendarMutation.mutate({ name: `Calendario ${count + 1}` });
  }, [calendarsQuery.data, createCalendarMutation]);

  const onSelectActivity = useCallback(
    (activityId: string) => {
      setSelectedActivityId(activityId);
      track('planning.calendar.select_activity', { activityId });
    },
    [track],
  );

  const onChangeActivityVisibility = useCallback(
    (value: boolean | null) => {
      if (selectedActivityId) activityVisibilityMutation.mutate(value);
    },
    [activityVisibilityMutation, selectedActivityId],
  );

  const queryClient = useQueryClient();

  const onCreate = useCallback(
    (dateISO?: string) => {
      const params = new URLSearchParams();
      params.set('new', '1');
      if (dateISO) params.set('date', dateISO);
      router.push(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [router, pathname],
  );

  // Buffer local de movimientos pendientes para no saturar la BD con peticiones continuas
  const pendingMovesRef = useRef(new Map<string, string>());
  const flushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flushPendingMoves = useCallback(
    async (init?: { keepalive?: boolean }) => {
      if (pendingMovesRef.current.size === 0) return;
      // Snapshot: el buffer NO se vacía por adelantado; cada movimiento se retira solo
      // tras confirmarse, así un fallo no pierde el cambio (queda para el próximo flush).
      const moves: Array<[string, string]> = Array.from(pendingMovesRef.current.entries());

      let hadErrors = false;
      for (const [eventId, targetDateISO] of moves) {
        try {
          await apiClient
            .post(`activities/${eventId}/schedule`, {
              json: { startAtUtc: `${targetDateISO}T09:00:00Z` },
              // keepalive: la petición sobrevive al cierre del documento (beforeunload).
              ...(init?.keepalive ? { keepalive: true } : {}),
            })
            .json();
          // Retirar del buffer solo si no llegó un movimiento más nuevo del mismo evento.
          if (pendingMovesRef.current.get(eventId) === targetDateISO) {
            pendingMovesRef.current.delete(eventId);
          }
        } catch (err) {
          // El movimiento sigue encolado (o fue sustituido por uno más nuevo del mismo
          // evento); se reintentará en el próximo flush.
          hadErrors = true;
          console.error('[CalendarBoard] Error sincronizando movimiento:', err);
        }
      }
      setMoveSyncFailed(hadErrors);
      queryClient.invalidateQueries({ queryKey: ['planning', 'calendar'] });
      queryClient.invalidateQueries({ queryKey: ['planning', 'day'] });
    },
    [queryClient],
  );

  // Sincronizar cambios pendientes al desmontar o cambiar de ruta
  useEffect(() => {
    return () => {
      if (flushTimerRef.current) clearTimeout(flushTimerRef.current);
      void flushPendingMoves();
    };
  }, [flushPendingMoves]);

  // Sincronizar también al cerrar/recargar la pestaña: dentro de la ventana de debounce
  // el cleanup de React no llega a ejecutarse, así que beforeunload dispara el flush con
  // keepalive para que las peticiones ya emitidas sobrevivan al cierre del documento.
  useEffect(() => {
    const onBeforeUnload = () => {
      if (flushTimerRef.current) clearTimeout(flushTimerRef.current);
      void flushPendingMoves({ keepalive: true });
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [flushPendingMoves]);

  const onMoveEvent = useCallback(
    (eventId: string, targetDateISO: string) => {
      // 1. Actualización optimista inmediata en la UI (0ms latencia)
      applyOptimisticMove(queryClient, eventId, targetDateISO);

      // 2. Acumular en memoria local y sincronizar con debounce de 2s para ahorrar BD
      pendingMovesRef.current.set(eventId, targetDateISO);

      if (flushTimerRef.current) clearTimeout(flushTimerRef.current);
      flushTimerRef.current = setTimeout(() => {
        void flushPendingMoves();
      }, 2000);
    },
    [queryClient, flushPendingMoves],
  );

  // Redimensionar desde la vista semanal (bordes del chip): un solo POST al soltar,
  // sin buffer (no es de alta frecuencia como el drag). Mismo endpoint que el drag
  // (activities/{id}/schedule); el prefijo ['planning','calendar'] invalida lista,
  // día y resumen.
  const onResizeEvent = useCallback(
    async (eventId: string, startAtUtc: string, durationMin: number) => {
      try {
        await apiClient
          .post(`activities/${eventId}/schedule`, { json: { startAtUtc, durationMin } })
          .json();
        queryClient.invalidateQueries({ queryKey: ['planning', 'calendar'] });
      } catch (err) {
        console.error('[CalendarBoard] Error redimensionando evento:', err);
      }
    },
    [queryClient],
  );

  const onChangeTab = useCallback(
    (tab: CalendarViewTab) => {
      const params = new URLSearchParams(search);
      const route = tab === 'schedule' ? 'programming' : tab;
      const segments = pathname.split('/');
      const lastSegment = segments[segments.length - 1];
      if (lastSegment === 'programming' || lastSegment === 'week' || lastSegment === 'month') {
        segments[segments.length - 1] = route;
      } else {
        segments.push(route);
      }
      router.push(`${segments.join('/')}?${params.toString()}`, { scroll: false });
    },
    [pathname, router, search],
  );

  const viewProps = {
    calendars,
    selectedCalendarId,
    dateRangeLabel,
    activeTab,
    sportFilterLabel,
    seasonSummary,
    monthGrid,
    dayDetail,
    apiSync,
    dayLoading: dayQuery.isPending && viewQueryEnabled,
    apiEventCount,
    creatingCalendar: createCalendarMutation.isPending,
    periodLabel,
    onPrevPeriod,
    onNextPeriod,
    onChangeTab,
    onToggleSportFilter,
    onSelectDay,
    onOpenSession,
    onExpandDay,
    onCreate,
    onCreateCalendar,
    onMoveEvent,
    onResizeEvent,
    selectedActivityId,
    activityVisibility: activityVisibilityQuery.data,
    activityVisibilityLoading: activityVisibilityQuery.isPending,
    activityVisibilityChanging: activityVisibilityMutation.isPending,
    activityVisibilityError: activityVisibilityQuery.isError || activityVisibilityMutation.isError,
    onSelectActivity,
    onChangeActivityVisibility,
  };

  const showNewSessionModal = searchParams.get('new') === '1';
  const newSessionDate = searchParams.get('date') || todayISO;

  const handleCloseNewSession = useCallback(() => {
    const params = new URLSearchParams(search);
    params.delete('new');
    params.delete('date');
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }, [router, pathname, search]);

  const renderedView = (() => {
    if (activeView === 'week') return <CalendarWeekView {...viewProps} />;
    if (activeView === 'month') return <CalendarMonthView {...viewProps} />;
    return <CalendarView {...viewProps} />;
  })();

  return (
    <>
      {renderedView}
      {showNewSessionModal && (
        <NewSessionModal
          open={showNewSessionModal}
          initialDate={newSessionDate}
          onClose={handleCloseNewSession}
        />
      )}
      {openedSessionId && (
        <SessionDetailModal
          open={!!openedSessionId}
          sessionId={openedSessionId}
          onClose={() => setOpenedSessionId(null)}
        />
      )}
    </>
  );
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// ── NOTA DE MIGRACIÓN (Figma 16893-16509: grid de mes + detalle del día) ──────────
// Migrado a contrato (sin store local): grid de mes con chips de sesión por día, sidebar
// de detalle del día (sesiones / KPIs / zonas / estado de forma / resumen de semana) vía
// los contratos calendar-view + calendar-day. El swap a backend real es `MOCK_API=false`.
//
// PENDIENTE (estado local provisional hasta contrato backend):
//   · Tabs de vista (Programación / Semana) — solo "Mes" tiene render; el tab es estado
//     local. TODO Pedro/Carles: contratos de las vistas schedule/week.
//   · Filtro de deporte — cicla en estado local (sin endpoint de filtrado todavía).
//   · onOpenSession — sin drawer de sesión (su contrato no existe aún).
//   · Navegación de mes (prev/next mes) — la grid se ancla al mes del día seleccionado;
//     no hay paginación de mes hasta que el backend filtre por rango real.
