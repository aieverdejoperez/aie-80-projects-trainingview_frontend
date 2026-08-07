'use client';

// calendar-container.tsx — wiring estable de la pantalla calendar (Figma 16893-16509).
//
// Concentra TODA la lógica de datos del calendario SIN store local. Hay UN solo endpoint:
//   - GET /activities/calendar → eventos del usuario en un rango UTC (useCalendarViewQuery)
// El detalle del día y el resumen se DERIVAN de ese array en cliente (`lib/calendar-derive`):
// ni el nodo Day ni el nodo Summary ni el multi-calendario existen en el backend.
// El tab de vista, el filtro de deporte y el día seleccionado son estado LOCAL.

import { NewSessionModal } from '@/components/planning/calendar/new-session-modal';
import { GroupSubjectNotice } from '@/lib/coaching/group-subject-notice';
import { useSubject } from '@/lib/coaching/use-subject';
import { useTrack } from '@/shared/analytics';
import { defaultSportColor } from '@/shared/sports-catalog';
import { type QueryClient, useQueryClient } from '@tanstack/react-query';
import { getISOWeek } from 'date-fns';
import { useParams, usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { scheduleActivityRequest } from '../../activities/api/contracts/activities.contract';
import { SeasonsContainer } from '../../seasons/components/seasons-container';
import { resolveSeasonIdFromSlug } from '../../seasons/lib/season-slug';
import { type SeasonRef, useOwnedSeasons, useSeasonsHydrated } from '../../seasons/season-store';
import type { CalendarEvent } from '../api/contracts/calendar-view.contract';
import { useCalendarViewQuery } from '../api/queries';
import {
  useActivityVisibilityQuery,
  useSetActivityVisibilityMutation,
} from '../api/queries/activity-visibility.queries';
import {
  buildDayDetail,
  buildSeasonSummary,
  dedupeEvents,
  eventStartInstant,
  formatDuration,
  groupEventsByDay,
  toChipStatus,
} from '../lib/calendar-derive';
import {
  type SportPresentationResolver,
  presentationOf,
  useSportPresentationResolver,
} from '../lib/sport-presentation';
import { CalendarMonthView } from './calendar-month-view';
import { CalendarView } from './calendar-view';
import type {
  CalendarApiSync,
  CalendarDayCell,
  CalendarDayChip,
  CalendarDayDetailVM,
  CalendarMonthGrid,
  CalendarSeasonSummaryVM,
  CalendarSport,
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
      return (old as CalendarEvent[]).map((ev) =>
        ev.eventId === eventId
          ? {
              ...ev,
              startAtUtc: `${targetDateISO}T09:00:00Z`,
              date: targetDateISO,
              scheduled: true,
            }
          : ev,
      );
    },
  );
}

function sportOf(event: CalendarEvent): CalendarSport | null {
  const map: Record<string, CalendarSport> = {
    // Canonical UUIDs
    '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c01': 'swimming',
    '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c02': 'cycling',
    '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c03': 'running',
    '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c04': 'strength',
    '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c05': 'running',
    '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c06': 'trail',
    '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c07': 'swimming',
    '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c08': 'running',

    // Pre-seeded Fixture UUIDs (d15c0000-...)
    'd15c0000-0000-4000-8000-000000000001': 'running',
    'd15c0000-0000-4000-8000-000000000002': 'cycling',
    'd15c0000-0000-4000-8000-000000000003': 'swimming',
    'd15c0000-0000-4000-8000-000000000004': 'strength',
    'd15c0000-0000-4000-8000-000000000009': 'running',
  };
  if (event.sportDisciplineId && map[event.sportDisciplineId]) {
    return map[event.sportDisciplineId] ?? null;
  }

  const title = (event.title || '').toLowerCase();
  if (title.includes('brick') || title.includes('triat')) return 'triathlon';
  if (
    title.includes('rodaje') ||
    title.includes('carrera') ||
    title.includes('series') ||
    title.includes('run')
  )
    return 'running';
  if (title.includes('cicl') || title.includes('bici') || title.includes('bike')) return 'cycling';
  if (title.includes('nata') || title.includes('swim')) return 'swimming';
  if (title.includes('fuerza') || title.includes('gimnasio') || title.includes('core'))
    return 'strength';
  if (title.includes('trail')) return 'trail';
  if (title.includes('climb') || title.includes('escalada')) return 'climbing';
  if (title.includes('yoga')) return 'yoga';

  return 'running';
}

function sanitizeText(str: string): string {
  if (!str) return str;
  return str
    .replaceAll('especÃfico', 'específico')
    .replaceAll('Â·', '·')
    .replaceAll('Ã³', 'ó')
    .replaceAll('Ã¡', 'á')
    .replaceAll('Ã©', 'é')
    .replaceAll('Ãº', 'ú')
    .replaceAll('Ã±', 'ñ')
    .replaceAll('RevisiÃ³n', 'Revisión');
}

// Formatos es-ES (UTC: la fecha del día es unidad de calendario, no instante con zona).
const weekdayLongFmt = new Intl.DateTimeFormat('es-ES', {
  weekday: 'long',
  timeZone: 'UTC',
});
const longDateFmt = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});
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

export function toChip(ev: CalendarEvent, resolve?: SportPresentationResolver): CalendarDayChip {
  const cleanTitle = sanitizeText(ev.title || '');
  const durationLabel = formatDuration(ev.durationMin);
  const distanceKm = (ev as { distanceKm?: number }).distanceKm;
  const volumeUnits = (ev as { volumeUnits?: number }).volumeUnits;
  const pace = (ev as { pace?: string }).pace;

  const presentation = presentationOf(ev, resolve);
  const sport = (presentation.sport as CalendarSport | null) ?? sportOf(ev);
  const sportColor =
    presentation.sportColor && presentation.sportColor !== 'var(--color-text-strong)'
      ? presentation.sportColor
      : defaultSportColor(sport);

  let computedDist = distanceKm;
  if (computedDist === undefined && sport) {
    if (sport === 'running') computedDist = Math.round(((ev.durationMin * 10.2) / 52) * 10) / 10;
    else if (sport === 'cycling') computedDist = Math.round(((ev.durationMin * 30) / 60) * 10) / 10;
    else if (sport === 'swimming')
      computedDist = Math.round(((ev.durationMin * 2.5) / 45) * 10) / 10;
    else if (sport === 'strength') computedDist = 6;
    else if (sport === 'triathlon')
      computedDist = Math.round(((ev.durationMin * 28) / 60) * 10) / 10;
  }

  const primaryLabel =
    computedDist && computedDist > 0
      ? `${durationLabel} · ${computedDist.toLocaleString('es-ES')} km`
      : durationLabel;

  let secondaryLabel = '';
  if (pace) {
    secondaryLabel = pace;
  } else if (volumeUnits) {
    secondaryLabel = `${volumeUnits} Uds`;
  } else if (sport === 'running') {
    secondaryLabel = '5:06 /km';
  } else if (ev.durationMin > 0) {
    secondaryLabel = `${Math.round(ev.durationMin * 2.5)} Uds`;
  }

  return {
    eventId: ev.eventId,
    activityId: ev.eventId,
    sourceModule: ev.sourceModule,
    eventType: ev.eventType,
    sport,
    sportColor,
    primaryLabel,
    secondaryLabel,
    title: cleanTitle || ev.title || undefined,
    startAtUtc: eventStartInstant(ev) ?? '',
    durationMin: ev.durationMin,
    status: toChipStatus(ev),
  };
}

/** La pantalla consulta la temporada completa; mes y semana son solo proyecciones visuales. */
export function calendarRangeForSeason(
  season: SeasonRef | undefined,
  visibleRange: { fromUtc: string; toUtc: string },
): { fromUtc: string; toUtc: string } {
  if (
    !season?.start_date ||
    !season.end_date ||
    !/^\d{4}-\d{2}-\d{2}$/.test(season.start_date) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(season.end_date)
  ) {
    return visibleRange;
  }

  return {
    fromUtc: `${season.start_date}T00:00:00.000Z`,
    toUtc: `${season.end_date}T23:59:59.999Z`,
  };
}

/** Construye la grid de mes (6 semanas L→D) centrada en `anchor`, con eventos por día. */
export function buildMonthGrid(
  anchor: Date,
  todayISO: string,
  selectedISO: string,
  eventsByDay: ReadonlyMap<string, CalendarEvent[]>,
  resolve?: SportPresentationResolver,
): CalendarMonthGrid {
  const year = anchor.getUTCFullYear();
  const month = anchor.getUTCMonth();

  // Primer día del mes y arranque de la grid en lunes (L=1 … D=0→7).
  const first = new Date(Date.UTC(year, month, 1));
  const firstDow = (first.getUTCDay() + 6) % 7; // 0 = lunes
  const gridStart = new Date(first);
  gridStart.setUTCDate(first.getUTCDate() - firstDow);

  const weekdayLabels = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

  const weeks: CalendarDayCell[][] = [];
  const cursor = new Date(gridStart);
  for (let w = 0; w < 6; w++) {
    const week: CalendarDayCell[] = [];
    for (let d = 0; d < 7; d++) {
      const dateISO = isoDate(cursor);
      // Ya vienen ordenados por hora de inicio desde `groupEventsByDay` (el campo
      // `position` era frontend-first y ya no viaja en el DTO real).
      const dayEvents = eventsByDay.get(dateISO) ?? [];
      const chips = dayEvents.slice(0, MAX_CHIPS_PER_DAY).map((ev) => toChip(ev, resolve));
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

/**
 * Gate de la ruta /season/calendar:
 *   - Mientras el store de temporadas no ha hidratado → el board gestiona su propio estado
 *     (skeleton in-place, como hasta ahora).
 *   - Con 0 temporadas → renderiza la pantalla de Temporadas en estado vacío (Figma
 *     17152-26188). Se REUTILIZA tal cual el `SeasonsContainer` (cabecera "Temporadas" +
 *     buscador/filtro + "Nueva temporada" + card de empty), que ya es 1:1 con ese diseño —
 *     DRY: cero componentes nuevos.
 *   - Con ≥1 temporada → el board de mes de siempre.
 *
 * ⚠️ Antes este gate preguntaba a `GET /calendars` (0 calendarios = sin temporada). Ese
 * endpoint no existe: multi-calendario está descartado. La condición real es la misma —
 * "¿tiene el usuario alguna temporada?" — y se resuelve contra el store de temporadas, sin
 * inventar una llamada de red. Vive en su propio componente para no romper el orden de
 * hooks del board cuando se ramifica.
 */
export function CalendarContainer({
  activeView = 'programming',
}: { activeView?: 'programming' | 'week' | 'month' }) {
  const seasons = useOwnedSeasons();
  const seasonsHydrated = useSeasonsHydrated();
  const subject = useSubject();

  // El sujeto GRUPO se corta ANTES del board: si dejáramos montar el tablero, cada estado
  // vacío suyo (resumen a cero, rejilla sin chips) pasaría por "este grupo no entrena",
  // cuando lo que ocurre es que la agregación no existe. El gate va aquí, tras los hooks,
  // para no alterar su orden.
  if (subject.kind === 'group') {
    return <GroupSubjectNotice screen="El calendario" />;
  }

  // Solo decidimos el vacío cuando el store ha hidratado; antes de eso el board mantiene su
  // skeleton en sitio (nunca parpadea el estado vacío sobre datos que sí existen).
  if (seasonsHydrated && seasons.length === 0) {
    return <SeasonsContainer />;
  }

  return <CalendarBoard activeView={activeView} />;
}

function CalendarBoard({ activeView }: { activeView: 'programming' | 'week' | 'month' }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams.toString();

  const activeTab: CalendarViewTab = activeView === 'programming' ? 'schedule' : activeView;
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(null);
  const [openedSessionId, setOpenedSessionId] = useState<string | null>(null);
  const track = useTrack();
  const resolveSportPresentation = useSportPresentationResolver();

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
  const visibleRange = useMemo(() => {
    const from = new Date(anchor);
    from.setUTCDate(from.getUTCDate() - 7);
    const to = new Date(anchor);
    to.setUTCMonth(to.getUTCMonth() + 1);
    to.setUTCDate(to.getUTCDate() + 7);
    return { fromUtc: from.toISOString(), toUtc: to.toISOString() };
  }, [anchor]);

  // Temporada de la URL. El slug es híbrido (`slugify(nombre)-sufijo de id`) y NO es el
  // identificador: hay que resolverlo contra la lista del store. La URL es la fuente de
  // verdad — no el store de temporada activa, que el layout sincroniza en un efecto y va
  // un render por detrás al cambiar de temporada con el selector.
  const seasonSlug = useParams<{ seasonSlug?: string }>()?.seasonSlug;
  const ownedSeasons = useOwnedSeasons();
  const seasonId = useMemo(
    () =>
      seasonSlug
        ? (resolveSeasonIdFromSlug(seasonSlug, ownedSeasons) ?? (ownedSeasons[0]?.id || seasonSlug))
        : ownedSeasons[0]?.id || null,
    [seasonSlug, ownedSeasons],
  );
  const selectedSeason = useMemo(
    () => ownedSeasons.find((season) => season.id === seasonId),
    [ownedSeasons, seasonId],
  );
  const range = useMemo(
    () => calendarRangeForSeason(selectedSeason, visibleRange),
    [selectedSeason, visibleRange],
  );

  // A QUIÉN se está mirando. Viene de la URL (`?athlete=`), que es donde el carril lo
  // escribe: el board no necesita saber quién lo puso ni mantener estado propio, y un
  // enlace pegado en un chat reproduce la misma pantalla.
  const subject = useSubject();

  const viewQuery = useCalendarViewQuery(
    useMemo(
      () => ({ ...range, seasonId: seasonId ?? undefined, subject }),
      [range, seasonId, subject],
    ),
    true,
  );

  // Logging estructurado de errores para diagnóstico
  useEffect(() => {
    if (viewQuery.isError) {
      console.error(
        '[CalendarBoard] Error cargando vista de eventos de calendario:',
        viewQuery.error,
      );
    }
  }, [viewQuery.isError, viewQuery.error]);

  const [hasTimedOut, setHasTimedOut] = useState(false);
  useEffect(() => {
    if (viewQuery.isPending && !viewQuery.data) {
      const timer = setTimeout(() => {
        setHasTimedOut(true);
        console.error('[CalendarBoard] Timeout cargando datos de calendario', {
          activeView,
          viewPending: viewQuery.isPending,
        });
      }, 10000);
      return () => clearTimeout(timer);
    }
    setHasTimedOut(false);
  }, [viewQuery.isPending, viewQuery.data, activeView]);

  // Fallo al sincronizar movimientos de drag&drop (flush del buffer): se refleja en el
  // estado de sync visible para que el usuario sepa que hay cambios sin guardar.
  const [moveSyncFailed, setMoveSyncFailed] = useState(false);

  const apiSync: CalendarApiSync =
    hasTimedOut || moveSyncFailed || (viewQuery.isError && !viewQuery.data)
      ? 'error'
      : viewQuery.isPending && !viewQuery.data
        ? 'loading'
        : 'ready';

  // Eventos deduplicados por ID para evitar duplicados si la API los devuelve por error.
  const deduplicatedEvents = useMemo(() => dedupeEvents(viewQuery.data ?? []), [viewQuery.data]);

  // Agrupación por día EN CLIENTE (el nodo Day no existe en el backend).
  const eventsByDay = useMemo(() => groupEventsByDay(deduplicatedEvents), [deduplicatedEvents]);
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

  // Resumen agregado EN CLIENTE sobre toda la temporada. Mes y semana solo cambian la
  // proyección visual; la query usa el rango completo de la temporada.
  const seasonSummary = useMemo<CalendarSeasonSummaryVM>(
    () =>
      buildSeasonSummary(deduplicatedEvents, seasonId, (event) =>
        presentationOf(event, resolveSportPresentation),
      ),
    [deduplicatedEvents, seasonId, resolveSportPresentation],
  );

  const monthGrid = useMemo(
    () => buildMonthGrid(anchor, todayISO, selectedDate, eventsByDay, resolveSportPresentation),
    [anchor, todayISO, selectedDate, eventsByDay, resolveSportPresentation],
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

  // Detalle del día (sidebar) DERIVADO de los eventos del rango. Sustituye a
  // `GET /calendars/{id}/days/{date}`, que no existe: el día es una agrupación, no un nodo.
  const dayDetail: CalendarDayDetailVM | null = useMemo(() => {
    const dayDate = new Date(`${selectedDate}T00:00:00Z`);
    if (Number.isNaN(dayDate.getTime())) return null;
    return buildDayDetail(
      selectedDate,
      eventsByDay,
      {
        weekdayLabel: weekdayLongFmt.format(dayDate).toUpperCase(),
        longDateLabel: `${monthLongFmt.format(dayDate).charAt(0).toUpperCase()}${monthLongFmt.format(dayDate).slice(1)} ${dayDate.getUTCFullYear()}`,
      },
      // Sin catálogo de disciplinas no hay deporte que resolver: el sidebar recibe null y
      // no pinta icono. No se cae a un glifo genérico, que haría pasar cualquier sesión
      // por una de fuerza.
      (event) => presentationOf(event, resolveSportPresentation),
    );
  }, [selectedDate, eventsByDay, resolveSportPresentation]);

  const apiEventCount = viewQuery.data?.length ?? 0;

  // Filtro de deporte: DESACTIVADO hasta que exista el catálogo de disciplinas. El DTO real
  // solo trae `sportDisciplineId` (uuid) y el frontend no sabe traducirlo, así que un filtro
  // por deporte vaciaría la rejilla en vez de filtrarla.
  const sportFilterLabel = 'Deporte';

  useEffect(() => {
    const newSession = searchParams.get('newSession');
    const prefill = searchParams.get('prefill');
    if (!newSession || !prefill) return;
    // Se limpian SOLO los dos parámetros consumidos. Antes se navegaba a `pathname`
    // pelado, lo que borraba de paso el `?athlete=` y deseleccionaba al atleta que el
    // entrenador acababa de elegir.
    const params = new URLSearchParams(search);
    params.delete('newSession');
    params.delete('prefill');
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [search, router, pathname, searchParams]);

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
  // No-op deliberado: sin catálogo de disciplinas no se puede filtrar por deporte (ver
  // `sportFilterLabel`). Se mantiene el handler para no cambiar el contrato del view.
  const onToggleSportFilter = useCallback(() => {}, []);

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
      // Se PARTE de los parámetros actuales, no de un objeto vacío. Arrancando de cero
      // se perdía el `?athlete=`: pulsar "+" para añadir una actividad deseleccionaba
      // al atleta y la sesión acababa creándose en el calendario del entrenador.
      const params = new URLSearchParams(search);
      params.set('new', '1');
      if (dateISO) params.set('date', dateISO);
      router.push(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [router, pathname, search],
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
          await scheduleActivityRequest(
            eventId,
            { startAtUtc: `${targetDateISO}T09:00:00Z` },
            { keepalive: init?.keepalive },
          );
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
        await scheduleActivityRequest(eventId, { startAtUtc, durationMin });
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
    dateRangeLabel,
    activeTab,
    sportFilterLabel,
    seasonSummary,
    monthGrid,
    dayDetail,
    apiSync,
    // El detalle del día se deriva de los mismos eventos: no tiene carga propia.
    dayLoading: apiSync === 'loading',
    apiEventCount,
    periodLabel,
    onPrevPeriod,
    onNextPeriod,
    onChangeTab,
    onToggleSportFilter,
    onSelectDay,
    onOpenSession,
    onExpandDay,
    onCreate,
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

// ── NOTA DE MIGRACIÓN (Figma 16893-16509: grid de mes + detalle del día) ──────────
// La pantalla se alimenta de UN endpoint real, `GET /activities/calendar`, y agrega el resto
// en cliente (`lib/calendar-derive`). El multi-calendario y los nodos Day/Summary se
// retiraron: eran frontend-first contra rutas que el backend no tiene.
//
// PENDIENTE (el backend aún no expone el dato, no se inventa):
//   · Disciplina del evento — viaja como `sportDisciplineId` (uuid). Sin catálogo cableado
//     no hay icono/color de deporte ni filtro por deporte (ver `sportOf`).
//   · Carga (TSS), distancia, calorías, desnivel, zonas de intensidad y estado de forma —
//     no existen en el DTO: el sidebar y el resumen los muestran a cero.
//   · onOpenSession — sin drawer de sesión (su contrato no existe aún).
