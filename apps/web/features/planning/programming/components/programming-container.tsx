'use client';

// programming-container.tsx — wiring estable de la pantalla programming (Figma 16893-16509).
//
// Concentra TODA la lógica de datos del programming SIN store local. Hay UN solo endpoint:
//   - GET /activities/calendar → eventos del usuario en un rango UTC (useProgrammingViewQuery)
// El detalle del día y el resumen se DERIVAN de ese array en cliente (`lib/programming-derive`):
// ni el nodo Day ni el nodo Summary ni el multi-programming existen en el backend.
// El tab de vista, el filtro de deporte y el día seleccionado son estado LOCAL.

import { NewSessionModal } from '@/components/planning/programming/new-session-modal';
import { SikuChatPanel } from '@/components/sesiones/siku-chat-panel';
import { SikuGlobalPanel } from '@/components/sesiones/siku-global-panel';
import { apiClient } from '@/lib/api/client';
import { GroupSubjectNotice } from '@/lib/coaching/group-subject-notice';
import { useSubject } from '@/lib/coaching/use-subject';
import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { useTrack } from '@/shared/analytics';
import {
  normalizeSportCode,
  useSportDisciplinesQuery,
  useSportsQuery,
} from '@/shared/sports-catalog';
import { useQueryClient } from '@tanstack/react-query';
import { getISOWeek } from 'date-fns';
import { useParams, usePathname, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  useCreateActivityMutation,
  useDeleteActivityMutation,
} from '../../activities/api/queries/use-activities';
import librarySessionsFixture from '../../library/api/mocks/fixtures/library-sessions.json';
import { useLibrarySessionsQuery } from '../../library/api/queries/use-library';
import { useActivePlanQuery } from '../../seasons/api/queries/use-planning';
import { SeasonsContainer } from '../../seasons/components/seasons-container';
import { resolveSeasonIdFromSlug } from '../../seasons/lib/season-slug';
import { useSeasonsHydrated, useSubjectSeasons } from '../../seasons/season-store';
import { LIBRARY_ITEMS_BY_SPORT } from '../../sessions/api/mocks/weekly-planner-fixtures';
import type { ProgrammingEvent } from '../api/contracts/programming-view.contract';
import { useProgrammingViewQuery } from '../api/queries';
import {
  useActivityVisibilityQuery,
  useSetActivityVisibilityMutation,
} from '../api/queries/activity-visibility.queries';
import { useProgrammingGrid } from '../hooks/use-programming-grid';
import { applyOptimisticMove, useProgrammingSync } from '../hooks/use-programming-sync';
import {
  buildDayDetail,
  dedupeEvents,
  groupEventsByDay,
  presentationOf,
  programmingRangeForSeason,
  toChipStatus,
} from '../lib/programming-derive';
import { useSportPresentationResolver } from '../lib/sport-presentation';
import { ProgrammingLibraryTab } from './programming-library-tab';
import { ProgrammingView } from './programming-view';
import type { ProgrammingDayDetailVM, ProgrammingViewTab } from './programming-view-props';
import { SessionDetailModal } from './session-detail-modal';

export { applyOptimisticMove };

// Formatos es-ES (UTC: la fecha del día es unidad de programmingio, no instante con zona).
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

/**
 * Gate de la ruta /season/programming:
 *   - Mientras el store de temporadas no ha hidratado → el board gestiona su propio estado
 *     (skeleton in-place, como hasta ahora).
 *   - Con 0 temporadas → renderiza la pantalla de Temporadas en estado vacío (Figma
 *     17152-26188). Se REUTILIZA tal cual el `SeasonsContainer` (cabecera "Temporadas" +
 *     buscador/filtro + "Nueva temporada" + card de empty), que ya es 1:1 con ese diseño —
 *     DRY: cero componentes nuevos.
 *   - Con ≥1 temporada → el board de mes de siempre.
 *
 * ⚠️ Antes este gate preguntaba a `GET /programmings` (0 programmingios = sin temporada). Ese
 * endpoint no existe: multi-programmingio está descartado. La condición real es la misma —
 * "¿tiene el usuario alguna temporada?" — y se resuelve contra el store de temporadas, sin
 * inventar una llamada de red. Vive en su propio componente para no romper el orden de
 * hooks del board cuando se ramifica.
 */
export function ProgrammingContainer({
  activeView = 'month',
}: { activeView?: 'programming' | 'week' | 'month' | 'day' }) {
  const subject = useSubject();
  const seasons = useSubjectSeasons(subject);
  const seasonsHydrated = useSeasonsHydrated();

  // El sujeto GRUPO se corta ANTES del board: si dejáramos montar el tablero, cada estado
  // vacío suyo (resumen a cero, rejilla sin chips) pasaría por "este grupo no entrena",
  // cuando lo que ocurre es que la agregación no existe. El gate va aquí, tras los hooks,
  // para no alterar su orden.
  if (subject.kind === 'group') {
    return <GroupSubjectNotice screen="El programmingio" />;
  }

  // Solo decidimos el vacío cuando el store ha hidratado; antes de eso el board mantiene su
  // skeleton en sitio (nunca parpadea el estado vacío sobre datos que sí existen).
  if (seasonsHydrated && seasons.length === 0) {
    return <SeasonsContainer />;
  }

  return <ProgrammingBoard activeView={activeView} />;
}

function ProgrammingBoard({
  activeView,
}: { activeView: 'programming' | 'week' | 'month' | 'day' }) {
  const router = useLocalizedRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams.toString();

  // A QUIÉN se está mirando. Viene de la URL (`?athlete=`), que es donde el carril lo
  // escribe: el board no necesita saber quién lo puso ni mantener estado propio.
  const subject = useSubject();

  const activeTab: ProgrammingViewTab = activeView === 'programming' ? 'month' : activeView;
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(null);
  const [openedSessionId, setOpenedSessionId] = useState<string | null>(null);
  const track = useTrack();
  const queryClient = useQueryClient();

  // Día seleccionado: por defecto null (solo se abre el sidebar si se pulsa en un día concreto).
  const todayISO = useMemo(() => isoDate(new Date()), []);
  const [selectedDate, setSelectedDate] = useState<string | null>(() => {
    const d = searchParams.get('date');
    return d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : null;
  });

  const [anchorDate, setAnchorDate] = useState<Date>(() => {
    const d = searchParams.get('date');
    const base = d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? new Date(`${d}T00:00:00Z`) : new Date();
    return new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), 1));
  });

  useEffect(() => {
    const d = searchParams.get('date');
    if (d && /^\d{4}-\d{2}-\d{2}$/.test(d)) {
      setSelectedDate(d);
      const base = new Date(`${d}T00:00:00Z`);
      setAnchorDate(new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), 1)));
    }
  }, [search]);

  // Temporada de la URL. El slug es híbrido (`slugify(nombre)-sufijo de id`) y NO es el
  // identificador: hay que resolverlo contra la lista del store. La URL es la fuente de
  // verdad — no el store de temporada activa, que el layout sincroniza en un efecto y va
  // un render por detrás al cambiar de temporada con el selector.
  const seasonSlug = useParams<{ seasonSlug?: string }>()?.seasonSlug;
  const subjectSeasons = useSubjectSeasons(subject);
  const seasonId = useMemo(
    () => (seasonSlug ? resolveSeasonIdFromSlug(seasonSlug, subjectSeasons) : null),
    [seasonSlug, subjectSeasons],
  );
  const selectedSeason = useMemo(
    () => subjectSeasons.find((season) => season.id === seasonId),
    [subjectSeasons, seasonId],
  );

  // Fecha seleccionada/efectiva: en vista semanal por defecto es HOY (o inicio de temporada si hoy es anterior)
  const effectiveSelectedDate = useMemo(() => {
    if (selectedDate) return selectedDate;
    if (activeView === 'week' || activeView === 'day') {
      if (selectedSeason?.start_date && todayISO < selectedSeason.start_date) {
        return selectedSeason.start_date;
      }
      return todayISO;
    }
    return null;
  }, [selectedDate, activeView, selectedSeason, todayISO]);

  // Mes ancla de la grid = el mes del día seleccionado/efectivo o la fecha ancla actual.
  const anchor = useMemo(() => {
    if ((activeView === 'week' || activeView === 'day') && effectiveSelectedDate) {
      const [y, m] = effectiveSelectedDate.split('-').map(Number);
      return new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, 1));
    }
    return anchorDate;
  }, [effectiveSelectedDate, activeView, anchorDate]);

  // Rango UTC de la grid visible (mes ± semanas de relleno) para el contrato de eventos.
  const visibleRange = useMemo(() => {
    const from = new Date(anchor);
    from.setUTCDate(from.getUTCDate() - 7);
    const to = new Date(anchor);
    to.setUTCMonth(to.getUTCMonth() + 1);
    to.setUTCDate(to.getUTCDate() + 7);
    return { fromUtc: from.toISOString(), toUtc: to.toISOString() };
  }, [anchor]);

  const range = useMemo(
    () => programmingRangeForSeason(selectedSeason, visibleRange),
    [selectedSeason, visibleRange],
  );

  const viewQuery = useProgrammingViewQuery(
    useMemo(
      () => ({ ...range, seasonId: seasonId ?? undefined, subject }),
      [range, seasonId, subject],
    ),
    seasonSlug ? Boolean(seasonId) : true,
  );

  const activePlanQuery = useActivePlanQuery(seasonId ?? '', subject);

  // Logging estructurado de errores para diagnóstico
  useEffect(() => {
    if (viewQuery.isError) {
      console.error(
        '[ProgrammingBoard] Error cargando vista de eventos de programmingio:',
        viewQuery.error,
      );
    }
  }, [viewQuery.isError, viewQuery.error]);

  const [hasTimedOut, setHasTimedOut] = useState(false);
  useEffect(() => {
    if (viewQuery.isPending && !viewQuery.data) {
      const timer = setTimeout(() => {
        setHasTimedOut(true);
        console.error('[ProgrammingBoard] Timeout cargando datos de programmingio', {
          activeView,
          viewPending: viewQuery.isPending,
        });
      }, 10000);
      return () => clearTimeout(timer);
    }
    setHasTimedOut(false);
  }, [viewQuery.isPending, viewQuery.data, activeView]);

  const { apiSync, onMoveEvent, onResizeEvent, isSyncing } = useProgrammingSync({
    isPending: viewQuery.isPending,
    isError: viewQuery.isError,
    hasData: !!viewQuery.data,
    hasTimedOut,
  });

  // Filtro superior ('Todos' | 'Programadas' | 'Planificadas' | 'Realizadas')
  const [filterType, setFilterType] = useState<string>('Todos');

  // Eventos deduplicados por ID para evitar duplicados si la API los devuelve por error.
  const deduplicatedEvents = useMemo(() => dedupeEvents(viewQuery.data ?? []), [viewQuery.data]);

  // Eventos filtrados según el selector superior
  const filteredEvents = useMemo(() => {
    if (filterType === 'Todos') return deduplicatedEvents;
    return deduplicatedEvents.filter((ev) => {
      const status = toChipStatus(ev);
      if (filterType === 'Programadas')
        return (
          status === 'scheduled' || (status === 'planned' && ev.sourceModule === 'TrainingSession')
        );
      if (filterType === 'Planificadas') return status === 'planned';
      if (filterType === 'Realizadas') return status === 'finished';
      return true;
    });
  }, [deduplicatedEvents, filterType]);

  // Agrupación por día EN CLIENTE (el nodo Day no existe en el backend).
  const eventsByDay = useMemo(() => groupEventsByDay(filteredEvents), [filteredEvents]);

  // Color y pictograma de cada evento salen del CATÁLOGO (colorHex del deporte padre de
  // la modalidad), no de una paleta escrita en el frontend. Mientras el catálogo está en
  // vuelo el resolver devuelve color `null` y la rejilla se pinta sin color: repintarla
  // entera un instante después sería un parpadeo de color en toda la pantalla.
  const resolveSportPresentation = useSportPresentationResolver();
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
  const createActivityMutation = useCreateActivityMutation();
  const librarySessionsQuery = useLibrarySessionsQuery();
  const disciplinesQuery = useSportDisciplinesQuery();
  const sportsQuery = useSportsQuery();

  const monthGrid = useMemo(
    () =>
      useProgrammingGrid(
        anchor,
        todayISO,
        effectiveSelectedDate ?? '',
        eventsByDay,
        resolveSportPresentation,
        activePlanQuery.data,
      ),
    [
      anchor,
      todayISO,
      effectiveSelectedDate,
      eventsByDay,
      resolveSportPresentation,
      activePlanQuery.data,
    ],
  );

  const periodLabel = useMemo(() => {
    if (activeView === 'week' || activeView === 'day') {
      const weekRow =
        monthGrid.weeks.find((w) => w.days.some((d) => d.isSelected)) ||
        monthGrid.weeks.find((w) => w.days.some((d) => d.isToday)) ||
        monthGrid.weeks[0];
      const firstDay = weekRow?.days[0];
      if (firstDay) {
        const first = new Date(`${firstDay.dateISO}T00:00:00Z`);
        return `SEMANA ${getISOWeek(first)}`;
      }
    }
    return `${monthLongFmt.format(anchor)} ${anchor.getUTCFullYear()}`.toUpperCase();
  }, [anchor, activeView, monthGrid]);

  // Etiqueta de rango de fechas de la cabecera
  const dateRangeLabel = useMemo(() => {
    if (activeView === 'day') {
      const referenceISO = effectiveSelectedDate || todayISO;
      const baseDate = new Date(`${referenceISO}T00:00:00Z`);
      return `${weekdayLongFmt.format(baseDate)} ${longDateFmt.format(baseDate)}`;
    }
    if (activeView === 'week') {
      const weekRow =
        monthGrid.weeks.find((w) => w.days.some((d) => d.isSelected)) ||
        monthGrid.weeks.find((w) => w.days.some((d) => d.isToday)) ||
        monthGrid.weeks[0];
      const firstDay = weekRow?.days[0];
      const lastDay = weekRow?.days[weekRow.days.length - 1];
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
  }, [monthGrid, anchor, activeView, effectiveSelectedDate, todayISO]);

  // Detalle del día (sidebar) DERIVADO de los eventos del rango. Solo se carga si selectedDate no es null.
  const dayDetail: ProgrammingDayDetailVM | null = useMemo(() => {
    if (!selectedDate) return null;
    const dayDate = new Date(`${selectedDate}T00:00:00Z`);
    if (Number.isNaN(dayDate.getTime())) return null;
    return buildDayDetail(
      selectedDate,
      eventsByDay,
      {
        weekdayLabel: weekdayLongFmt.format(dayDate).toUpperCase(),
        longDateLabel: longDateFmt.format(dayDate),
      },
      // Mismo catálogo que la rejilla: el sidebar no puede pintar un color distinto del
      // chip para la misma sesión. Sin modalidad resuelta va neutro, nunca un glifo o un
      // color aproximados.
      (event) => {
        const presentation = presentationOf(event, resolveSportPresentation);
        return {
          sport: presentation.sport,
          sportColor: presentation.sportColor,
        };
      },
    );
  }, [selectedDate, eventsByDay, resolveSportPresentation]);

  const apiEventCount = viewQuery.data?.length ?? 0;

  // Filtro de deporte: DESACTIVADO hasta que exista el catálogo de disciplinas.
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
      const referenceISO = effectiveSelectedDate || todayISO;
      const baseDate = new Date(`${referenceISO}T00:00:00Z`);
      baseDate.setUTCDate(baseDate.getUTCDate() - 7);
      const nextISO = isoDate(baseDate);
      setSelectedDate(nextISO);
      setAnchorDate(new Date(Date.UTC(baseDate.getUTCFullYear(), baseDate.getUTCMonth(), 1)));
      return;
    }
    if (activeView === 'day') {
      const referenceISO = effectiveSelectedDate || todayISO;
      const baseDate = new Date(`${referenceISO}T00:00:00Z`);
      baseDate.setUTCDate(baseDate.getUTCDate() - 1);
      const nextISO = isoDate(baseDate);
      setSelectedDate(nextISO);
      setAnchorDate(new Date(Date.UTC(baseDate.getUTCFullYear(), baseDate.getUTCMonth(), 1)));
      return;
    }
    setAnchorDate((prev) => {
      const d = new Date(prev);
      d.setUTCMonth(d.getUTCMonth() - 1);
      d.setUTCDate(1);
      return d;
    });
  }, [effectiveSelectedDate, todayISO, activeView]);

  const onNextPeriod = useCallback(() => {
    if (activeView === 'week') {
      const referenceISO = effectiveSelectedDate || todayISO;
      const baseDate = new Date(`${referenceISO}T00:00:00Z`);
      baseDate.setUTCDate(baseDate.getUTCDate() + 7);
      const nextISO = isoDate(baseDate);
      setSelectedDate(nextISO);
      setAnchorDate(new Date(Date.UTC(baseDate.getUTCFullYear(), baseDate.getUTCMonth(), 1)));
      return;
    }
    if (activeView === 'day') {
      const referenceISO = effectiveSelectedDate || todayISO;
      const baseDate = new Date(`${referenceISO}T00:00:00Z`);
      baseDate.setUTCDate(baseDate.getUTCDate() + 1);
      const nextISO = isoDate(baseDate);
      setSelectedDate(nextISO);
      setAnchorDate(new Date(Date.UTC(baseDate.getUTCFullYear(), baseDate.getUTCMonth(), 1)));
      return;
    }
    setAnchorDate((prev) => {
      const d = new Date(prev);
      d.setUTCMonth(d.getUTCMonth() + 1);
      d.setUTCDate(1);
      return d;
    });
  }, [effectiveSelectedDate, todayISO, activeView]);

  const onSelectDay = useCallback((dateISO: string) => setSelectedDate(dateISO), []);
  const onOpenSession = useCallback((sessionId: string) => {
    setOpenedSessionId(sessionId);
  }, []);
  const onExpandDay = useCallback((dateISO: string) => setSelectedDate(dateISO), []);

  const onFilterChange = useCallback((filter: string) => {
    setFilterType(filter);
  }, []);

  const onSelectActivity = useCallback(
    (activityId: string | null) => {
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

  const onChangeTab = useCallback(
    (tab: ProgrammingViewTab) => {
      const params = new URLSearchParams(search);
      const targetSubPath = tab === 'week' ? 'week/view' : tab === 'schedule' ? 'programming' : tab;
      const basePath = pathname.replace(/\/programming(\/.*)?$/, '');
      const queryStr = params.toString();
      const targetUrl = `${basePath}/programming/${targetSubPath}${queryStr ? `?${queryStr}` : ''}`;
      router.push(targetUrl, { scroll: false });
    },
    [pathname, router, search],
  );

  const onCloseDayDetail = useCallback(() => {
    setSelectedDate(null);
  }, []);

  const effectiveOpenedSessionId = useMemo(() => {
    if (!openedSessionId) return null;
    const matchingEvent = deduplicatedEvents.find(
      (e) => e.sessionId === openedSessionId || e.eventId === openedSessionId,
    );
    return matchingEvent?.sessionId || openedSessionId;
  }, [openedSessionId, deduplicatedEvents]);

  const openedSessionTitle = useMemo(() => {
    if (!effectiveOpenedSessionId) return undefined;
    const matchingEvent = deduplicatedEvents.find((e) => e.sessionId === effectiveOpenedSessionId);
    return matchingEvent?.title ?? undefined;
  }, [effectiveOpenedSessionId, deduplicatedEvents]);

  const openedSessionPlan = useMemo(() => {
    if (!effectiveOpenedSessionId) return null;
    const matchingEvent = deduplicatedEvents.find((e) => e.sessionId === effectiveOpenedSessionId);
    return matchingEvent?.sessionPlan ?? null;
  }, [effectiveOpenedSessionId, deduplicatedEvents]);

  const activeCalendarSports = useMemo(() => {
    const sportsMap = new Map<
      string,
      { sportId: string; label: string; colorHex: string | null }
    >();
    for (const ev of filteredEvents) {
      const presentation = presentationOf(ev, resolveSportPresentation);
      if (presentation.sportId && presentation.sportLabel) {
        if (!sportsMap.has(presentation.sportId)) {
          sportsMap.set(presentation.sportId, {
            sportId: presentation.sportId,
            label: presentation.sportLabel,
            colorHex: presentation.sportColor,
          });
        }
      }
    }
    return Array.from(sportsMap.values());
  }, [filteredEvents, resolveSportPresentation]);

  const deleteActivityMutation = useDeleteActivityMutation();

  const onDeleteEvent = useCallback(
    (eventId: string) => {
      // Actualización optimista de eliminación
      queryClient.setQueryData(['planning', 'programming'], (old: ProgrammingEvent[]) => {
        if (!Array.isArray(old)) return old;
        return old.filter(
          (e: ProgrammingEvent) => e.eventId !== eventId && e.sessionId !== eventId,
        );
      });
      deleteActivityMutation.mutate(eventId);
      // Invalida para asegurar coherencia
      setTimeout(() => {
        queryClient.invalidateQueries({
          queryKey: ['planning', 'programming'],
        });
        queryClient.invalidateQueries({ queryKey: ['planning', 'day'] });
      }, 100);

      // Intenta borrar vía API de manera silenciosa
      apiClient
        .delete(`activities/${eventId}`)
        .catch((err) => console.error('Error delete activity:', err));
    },
    [queryClient],
  );

  const viewProps = {
    dateRangeLabel,
    activeTab,
    sportFilterLabel,
    monthGrid,
    dayDetail,
    apiSync,
    isSyncing,
    // El detalle del día se deriva de los mismos eventos: no tiene carga propia.
    dayLoading: apiSync === 'loading',
    apiEventCount,
    periodLabel,
    onPrevPeriod,
    onNextPeriod,
    onChangeTab,
    onFilterChange,
    onSelectDay,
    onOpenSession,
    onExpandDay,
    onCreate,
    onCreateFromTemplate: (templateId: string, dateISO: string) => {
      // 1. Buscar en React Query
      const librarySessions = librarySessionsQuery.data?.sessions ?? [];
      let foundName: string | undefined;
      let foundSport: string | undefined;
      let foundDuration = 60;

      const session = librarySessions.find((s) => s.id === templateId);
      if (session) {
        foundName = session.name;
        foundSport = session.activities?.[0]?.sport;
        foundDuration = session.activities?.reduce((acc, a) => acc + (a.durationMin ?? 0), 0) || 60;
      }

      // 2. Buscar en fixtures de biblioteca si no está en React Query
      if (!foundName) {
        const fixtureSession = librarySessionsFixture.sessions?.find((s) => s.id === templateId);
        if (fixtureSession) {
          foundName = fixtureSession.name;
          foundSport = fixtureSession.activities?.[0]?.sport;
          foundDuration =
            fixtureSession.activities?.reduce((acc, a) => acc + (a.durationMin ?? 0), 0) || 60;
        }
      }

      // 3. Buscar en items por deporte (LIBRARY_ITEMS_BY_SPORT)
      if (!foundName) {
        const allItems = Object.values(LIBRARY_ITEMS_BY_SPORT).flat();
        const foundItem = allItems.find((item) => item.id === templateId);
        if (foundItem) {
          foundName = foundItem.title;
          foundSport = foundItem.sportId;
          const matchMin = foundItem.detail?.match(/(\d+)\s*min/);
          foundDuration = matchMin ? Number.parseInt(matchMin[1]!, 10) : 60;
        }
      }

      // 4. Buscar en eventos del calendario (filteredEvents)
      if (!foundName) {
        const calEvent = filteredEvents.find(
          (e) => e.sessionId === templateId || e.eventId === templateId,
        );
        if (calEvent) {
          foundName = calEvent.title ?? undefined;
          foundSport = calEvent.sportDisciplineId
            ? resolveSportPresentation(calEvent.sportDisciplineId).sport || 'running'
            : 'running';
          foundDuration = calEvent.sessionPlan?.durationMinutes || calEvent.durationMin || 60;
        }
      }

      const disciplines = disciplinesQuery.data ?? [];
      const sports = sportsQuery.data ?? [];
      const normalizedRaw = foundSport ? normalizeSportCode(foundSport) : '';

      let match = disciplines.find(
        (d) =>
          d.id === foundSport ||
          d.code === foundSport ||
          normalizeSportCode(d.code) === normalizedRaw ||
          normalizeSportCode(d.name) === normalizedRaw,
      );

      if (!match && foundSport) {
        const matchingSport = sports.find(
          (s) =>
            s.id === foundSport ||
            s.code === foundSport ||
            normalizeSportCode(s.code) === normalizedRaw ||
            normalizeSportCode(s.name) === normalizedRaw,
        );
        if (matchingSport) {
          match = disciplines.find((d) => d.sportId === matchingSport.id);
        }
      }

      if (!match && foundName) {
        const normName = normalizeSportCode(foundName);
        const matchingSport = sports.find(
          (s) =>
            normName.includes(normalizeSportCode(s.name)) ||
            normName.includes(normalizeSportCode(s.code)),
        );
        if (matchingSport) {
          match = disciplines.find((d) => d.sportId === matchingSport.id);
        }
      }

      const sportDisciplineId =
        match?.id || disciplines[0]?.id || '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c01';

      createActivityMutation.mutate(
        {
          startAtUtc: `${dateISO}T09:00:00Z`,
          seasonId: seasonId ?? undefined,
          sessionPlan: {
            sportDisciplineId,
            name: foundName || 'Nueva sesión',
            type: 'aerobic',
            durationMinutes: Math.max(1, Math.round(foundDuration)),
            intensity: 'moderate',
            description: '',
          },
        },
        {
          onError: (err: unknown) => {
            console.error('ProgrammingContainer: createActivity error', err);
            // Envío de telemetría silenciosa al servidor (Log Sink)
            fetch('/api/telemetry', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                context: 'ProgrammingContainer: createActivity',
                error: err instanceof Error ? { message: err.message, stack: err.stack } : err,
                payload: { templateId, dateISO, sportDisciplineId },
              }),
              keepalive: true,
            }).catch(() => {
              // A propósito. Esto es el envío del informe de un error que YA se está tratando
              // arriba; si el propio informe falla no hay nada que hacer con ello, y encadenar un
              // error sobre otro solo taparía el original. Sin este `.catch` sería además una
              // promesa rechazada sin dueño.
            });
          },
        },
      );
    },
    onMoveEvent,
    onResizeEvent,
    selectedActivityId,
    activityVisibility: activityVisibilityQuery.data,
    activityVisibilityLoading: activityVisibilityQuery.isPending,
    activityVisibilityChanging: activityVisibilityMutation.isPending,
    activityVisibilityError: activityVisibilityQuery.isError || activityVisibilityMutation.isError,
    onSelectActivity,
    onChangeActivityVisibility,
    onCloseDayDetail,
    openedSessionId: effectiveOpenedSessionId,
    openedSessionPlan,
    onCloseSession: () => setOpenedSessionId(null),
    onDeleteEvent,
    onDuplicateEvent: (eventId: string) => {
      // Find the event date to duplicate it exactly there (or next day)
      // For now, creating from template puts it on today if not provided, but we can just use effectiveSelectedDate or today
      // Wait, we need the date where we right-clicked. But MonthGrid triggers onDuplicateEvent on the event.
      // So we can find the event's date and duplicate it on the same day.
      const calEvent = filteredEvents.find((e) => e.eventId === eventId || e.sessionId === eventId);
      const targetDate = calEvent?.date || todayISO;

      // Llamamos a onCreateFromTemplate enviando el eventId como templateId, y la misma fecha
      // Lo marcamos con el type correcto
      const foundSportId = calEvent?.sportDisciplineId || '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c01'; // Fallback to running UUID
      createActivityMutation.mutate({
        startAtUtc: `${targetDate}T09:00:00Z`,
        seasonId: seasonId ?? undefined,
        sessionPlan: {
          sportDisciplineId: foundSportId,
          name: (calEvent?.title || 'Nueva sesión') + ' (Copia)',
          type: 'aerobic',
          durationMinutes: calEvent?.durationMin || 60,
          intensity: 'moderate',
          description: '',
        },
      });
    },
    sikuSlot: effectiveOpenedSessionId ? (
      <SikuChatPanel
        variant="embedded"
        contextSessionId={effectiveOpenedSessionId}
        contextSessionTitle={openedSessionTitle}
        onClearContext={() => setOpenedSessionId(null)}
      />
    ) : (
      <SikuGlobalPanel
        mode="inline"
        context={{
          // 'plan_mutator' y no 'semana': el union SikuContextSurface (features/siku/store.ts)
          // no tiene 'semana', y la vista semanal es justo la que muta el plan.
          surface: activeView === 'week' ? 'plan_mutator' : 'coach_assistant',
          ...(activeView === 'week' && effectiveSelectedDate
            ? { activePlanningId: effectiveSelectedDate }
            : {}),
        }}
      />
    ),
    librarySlot: (
      <ProgrammingLibraryTab
        activeCalendarSports={activeCalendarSports}
        onCreateSession={(item) => {
          if (!item) return;
          const params = new URLSearchParams(search);
          params.set('new', '1');
          params.set('templateId', item.id);
          router.push(`${pathname}?${params.toString()}`, { scroll: false });
        }}
      />
    ),
  };

  const showNewSessionModal = searchParams.get('new') === '1';
  const newSessionDate = searchParams.get('date') || todayISO;

  const handleCloseNewSession = useCallback(() => {
    const params = new URLSearchParams(search);
    params.delete('new');
    params.delete('date');
    params.delete('templateId');
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }, [router, pathname, search]);

  const renderedView = <ProgrammingView {...viewProps} />;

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
      {openedSessionId && activeView !== 'month' && activeView !== 'week' && (
        <SessionDetailModal
          open={!!openedSessionId}
          sessionId={effectiveOpenedSessionId}
          onClose={() => setOpenedSessionId(null)}
        />
      )}
    </>
  );
}

// ── NOTA DE MIGRACIÓN (Figma 16893-16509: grid de mes + detalle del día) ──────────
// La pantalla se alimenta de UN endpoint real, `GET /activities/calendar`, y agrega el resto
// en cliente (`lib/programming-derive`). El multi-programmingio y los nodos Day/Summary se
// retiraron: eran frontend-first contra rutas que el backend no tiene.
//
// PENDIENTE (el backend aún no expone el dato, no se inventa):
//   · Disciplina del evento — viaja como `sportDisciplineId` (uuid). Sin catálogo cableado
//     no hay icono/color de deporte ni filtro por deporte (ver `sportOf`).
//   · Carga (TSS), distancia, calorías, desnivel, zonas de intensidad y estado de forma —
//     no existen en el DTO: el sidebar y el resumen los muestran a cero.
//   · onOpenSession — sin drawer de sesión (su contrato no existe aún).
