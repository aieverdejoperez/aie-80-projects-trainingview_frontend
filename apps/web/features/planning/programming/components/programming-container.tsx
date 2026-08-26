'use client';

// programming-container.tsx — wiring estable de la pantalla programming (Figma 16893-16509).
import { useEffect, useMemo, useState, useCallback } from 'react';
import { usePathname } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { getISOWeek } from 'date-fns';

import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { useSubject } from '@/lib/coaching/use-subject';
import { GroupSubjectNotice } from '@/lib/coaching/group-subject-notice';
import { useTrack } from '@/shared/analytics';

import { useCreateActivityMutation, useDeleteActivityMutation } from '../../activities/api/queries/use-activities';
import { useSetActivityVisibilityMutation } from '../api/queries/activity-visibility.queries';

import { useSeasonsHydrated, useSubjectSeasons } from '../../seasons/season-store';
import { SeasonsContainer } from '../../seasons/components/seasons-container';
import { NewSessionModal } from '@/components/planning/programming/new-session-modal';
import { SikuChatPanel } from '@/components/sesiones/siku-chat-panel';
import { SikuGlobalPanel } from '@/components/sesiones/siku-global-panel';

import { useProgrammingBoardState } from '../hooks/use-programming-board-state';
import { useProgrammingBoardQueries } from '../hooks/use-programming-board-queries';
import { useProgrammingBoardActions } from '../hooks/use-programming-board-actions';
import { applyOptimisticMove, useProgrammingSync } from '../hooks/use-programming-sync';
import { useProgrammingGrid } from '../hooks/use-programming-grid';

import { ProgrammingLibraryTab } from './programming-library-tab';
import { ProgrammingView } from './programming-view';
import { SessionDetailModal } from './session-detail-modal';
import { presentationOf } from '../lib/programming-derive';

export { applyOptimisticMove };

const monthLongFmt = new Intl.DateTimeFormat('es-ES', { month: 'long', timeZone: 'UTC' });
const weekdayLongFmt = new Intl.DateTimeFormat('es-ES', { weekday: 'long', timeZone: 'UTC' });
const longDateFmt = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const rangeFmt = new Intl.DateTimeFormat('es-ES', { day: '2-digit', month: 'short', timeZone: 'UTC' });

export function ProgrammingContainer({
  activeView = 'month',
}: { activeView?: 'programming' | 'week' | 'month' | 'day' }) {
  const subject = useSubject();
  const seasons = useSubjectSeasons(subject);
  const seasonsHydrated = useSeasonsHydrated();

  if (subject.kind === 'group') {
    return <GroupSubjectNotice screen="El programmingio" />;
  }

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
  const track = useTrack();
  const queryClient = useQueryClient();

  // 1. STATE
  const state = useProgrammingBoardState(activeView);

  // 2. QUERIES
  const queries = useProgrammingBoardQueries({
    activeView,
    selectedDate: state.selectedDate,
    anchorDate: state.anchorDate,
    todayISO: state.todayISO,
    filterType: state.filterType,
    selectedActivityId: state.selectedActivityId,
  });

  // MUTATIONS
  const activityVisibilityMutation = useSetActivityVisibilityMutation({
    activityId: state.selectedActivityId ?? '',
    onSuccess: (data) => {
      track('planning.calendar.change_activity_visibility', {
        activityId: data.activityId,
        configuredIsPublic: data.configuredIsPublic,
      });
    },
  });
  const createActivityMutation = useCreateActivityMutation();
  const deleteActivityMutation = useDeleteActivityMutation();

  // 3. ACTIONS
  const actions = useProgrammingBoardActions({
    activeView,
    todayISO: state.todayISO,
    effectiveSelectedDate: queries.effectiveSelectedDate,
    setSelectedDate: state.setSelectedDate,
    setAnchorDate: state.setAnchorDate,
    search: state.search,
    pathname,
    router,
    queryClient,
    deleteActivityMutation,
    createActivityMutation,
    seasonId: queries.seasonId,
    librarySessionsQuery: queries.librarySessionsQuery,
    disciplinesQuery: queries.disciplinesQuery,
    sportsQuery: queries.sportsQuery,
    filteredEvents: queries.filteredEvents,
    resolveSportPresentation: queries.resolveSportPresentation,
    selectedActivityId: state.selectedActivityId,
    activityVisibilityMutation,
  });

  // SYNC
  const [hasTimedOut, setHasTimedOut] = useState(false);
  useEffect(() => {
    if (queries.viewQuery.isPending && !queries.viewQuery.data) {
      const timer = setTimeout(() => {
        setHasTimedOut(true);
      }, 10000);
      return () => clearTimeout(timer);
    }
    setHasTimedOut(false);
  }, [queries.viewQuery.isPending, queries.viewQuery.data]);

  const { apiSync, onMoveEvent, onResizeEvent, isSyncing } = useProgrammingSync({
    isPending: queries.viewQuery.isPending,
    isError: queries.viewQuery.isError,
    hasData: !!queries.viewQuery.data,
    hasTimedOut,
  });

  // GRID
  const monthGrid = useMemo(
    () =>
      useProgrammingGrid(
        queries.anchor,
        state.todayISO,
        queries.effectiveSelectedDate ?? '',
        queries.eventsByDay,
        queries.resolveSportPresentation,
        queries.activePlanQuery.data,
      ),
    [queries.anchor, state.todayISO, queries.effectiveSelectedDate, queries.eventsByDay, queries.resolveSportPresentation, queries.activePlanQuery.data],
  );

  // LABELS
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
    return `${monthLongFmt.format(queries.anchor)} ${queries.anchor.getUTCFullYear()}`.toUpperCase();
  }, [queries.anchor, activeView, monthGrid]);

  const dateRangeLabel = useMemo(() => {
    if (activeView === 'day') {
      const referenceISO = queries.effectiveSelectedDate || state.todayISO;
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
    const firstDay = new Date(queries.anchor);
    const lastDay = new Date(queries.anchor);
    lastDay.setUTCMonth(lastDay.getUTCMonth() + 1);
    lastDay.setUTCDate(0);
    return `${rangeFmt.format(firstDay)} – ${rangeFmt.format(lastDay)} ${lastDay.getUTCFullYear()}`;
  }, [monthGrid, queries.anchor, activeView, queries.effectiveSelectedDate, state.todayISO]);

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
>>>>>>> origin/beta

  const effectiveOpenedSessionId = useMemo(() => {
    if (!state.openedSessionId) return null;
    const matchingEvent = queries.deduplicatedEvents.find(
      (e) => e.sessionId === state.openedSessionId || e.eventId === state.openedSessionId,
    );
    return matchingEvent?.sessionId || state.openedSessionId;
  }, [state.openedSessionId, queries.deduplicatedEvents]);

  const openedSessionTitle = useMemo(() => {
    if (!effectiveOpenedSessionId) return undefined;
    const matchingEvent = queries.deduplicatedEvents.find((e) => e.sessionId === effectiveOpenedSessionId);
    return matchingEvent?.title ?? undefined;
  }, [effectiveOpenedSessionId, queries.deduplicatedEvents]);

  const openedSessionPlan = useMemo(() => {
    if (!effectiveOpenedSessionId) return null;
    const matchingEvent = queries.deduplicatedEvents.find((e) => e.sessionId === effectiveOpenedSessionId);
    return matchingEvent?.sessionPlan ?? null;
  }, [effectiveOpenedSessionId, queries.deduplicatedEvents]);

  const activeCalendarSports = useMemo(() => {
    const sportsMap = new Map<string, { sportId: string; label: string; colorHex: string | null }>();
    for (const ev of queries.filteredEvents) {
      const presentation = presentationOf(ev, queries.resolveSportPresentation);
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
  }, [queries.filteredEvents, queries.resolveSportPresentation]);

  const onSelectActivity = useCallback(
    (activityId: string | null) => {
      state.setSelectedActivityId(activityId);
      track('planning.calendar.select_activity', { activityId });
    },
    [track, state.setSelectedActivityId],
  );

  const viewProps = {
    dateRangeLabel,
    activeTab: state.activeTab,
    sportFilterLabel: 'Deporte',
    monthGrid,
    dayDetail: queries.dayDetail,
    apiSync,
    isSyncing,
    dayLoading: apiSync === 'loading',
    apiEventCount: queries.viewQuery.data?.length ?? 0,
    periodLabel,
    onPrevPeriod: actions.onPrevPeriod,
    onNextPeriod: actions.onNextPeriod,
    onChangeTab: actions.onChangeTab,
    onFilterChange: state.setFilterType,
    onToggleSportFilter: () => {},
    onSelectDay: state.setSelectedDate,
    onOpenSession: state.setOpenedSessionId,
    onExpandDay: state.setSelectedDate,
    onCreate: actions.onCreate,
    onCreateFromTemplate: actions.onCreateFromTemplate,
    onMoveEvent,
    onResizeEvent,
    selectedActivityId: state.selectedActivityId,
    activityVisibility: queries.activityVisibilityQuery.data,
    activityVisibilityLoading: queries.activityVisibilityQuery.isPending,
    activityVisibilityChanging: activityVisibilityMutation.isPending,
    activityVisibilityError: queries.activityVisibilityQuery.isError || activityVisibilityMutation.isError,
    onSelectActivity,
    onChangeActivityVisibility: actions.onChangeActivityVisibility,
    onCloseDayDetail: () => state.setSelectedDate(null),
    openedSessionId: effectiveOpenedSessionId,
    openedSessionPlan,
    onCloseSession: () => state.setOpenedSessionId(null),
    onDeleteEvent: actions.onDeleteEvent,
    onDuplicateEvent: actions.onDuplicateEvent,
    sikuSlot: effectiveOpenedSessionId ? (
      <SikuChatPanel
        variant="embedded"
        contextSessionId={effectiveOpenedSessionId}
        contextSessionTitle={openedSessionTitle}
        onClearContext={() => state.setOpenedSessionId(null)}
      />
    ) : (
      <SikuGlobalPanel
        mode="inline"
        context={{
          surface: activeView === 'week' ? 'plan_mutator' : 'coach_assistant',
          ...(activeView === 'week' && queries.effectiveSelectedDate ? { activePlanningId: queries.effectiveSelectedDate } : {}),
        }}
      />
    ),
    librarySlot: (
      <ProgrammingLibraryTab
        activeCalendarSports={activeCalendarSports}
        calendarEvents={queries.filteredEvents}
        onCreateSession={(item) => {
          if (!item) return;
          const params = new URLSearchParams(state.search);
          params.set('new', '1');
          params.set('templateId', item.id);
          router.push(`?${params.toString()}`);
        }}
      />
    ),
  };

  return (
    <>
      <ProgrammingView {...viewProps} />
      {state.openedSessionId && activeView !== 'month' && activeView !== 'week' && (
        <SessionDetailModal
          open={!!state.openedSessionId}
          sessionId={effectiveOpenedSessionId}
          onClose={() => state.setOpenedSessionId(null)}
        />
      )}
      {state.showNewSessionModal && (
        <NewSessionModal
          open={state.showNewSessionModal}
          initialDate={state.selectedDate ?? undefined}
          onClose={() => {
            const params = new URLSearchParams(state.search);
            params.delete('new');
            params.delete('date');
            params.delete('templateId');
            router.push(`?${params.toString()}`);
          }}
        />
      )}
    </>
  );
}
