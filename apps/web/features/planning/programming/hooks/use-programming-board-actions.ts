import { apiClient } from '@/lib/api/client';
import { normalizeSportCode } from '@/shared/sports-catalog';
import type { QueryClient, UseMutationResult } from '@tanstack/react-query';
import { useCallback } from 'react';
import librarySessionsFixture from '../../library/api/mocks/fixtures/library-sessions.json';
import { LIBRARY_ITEMS_BY_SPORT } from '../../sessions/api/mocks/weekly-planner-fixtures';
import type { ProgrammingEvent } from '../api/contracts/programming-view.contract';
import type { ProgrammingViewTab } from '../components/programming-view-props';
import { isoDate } from './use-programming-board-state';

interface UseProgrammingBoardActionsProps {
  activeView: 'programming' | 'week' | 'month' | 'day';
  todayISO: string;
  effectiveSelectedDate: string | null;
  setSelectedDate: (date: string | null) => void;
  setAnchorDate: React.Dispatch<React.SetStateAction<Date>>;
  search: string;
  pathname: string;
  router: any;
  queryClient: QueryClient;
  deleteActivityMutation: UseMutationResult<any, any, string, any>;
  createActivityMutation: UseMutationResult<any, any, any, any>;
  seasonId: string | null;
  librarySessionsQuery: any;
  disciplinesQuery: any;
  sportsQuery: any;
  filteredEvents: ProgrammingEvent[];
  resolveSportPresentation: (sportDisciplineId: string | null) => {
    sport: string | null;
    sportLabel?: string | null;
    sportColor: string | null;
  };
  selectedActivityId: string | null;
  activityVisibilityMutation: UseMutationResult<any, any, boolean | null, any>;
}

export function useProgrammingBoardActions({
  activeView,
  todayISO,
  effectiveSelectedDate,
  setSelectedDate,
  setAnchorDate,
  search,
  pathname,
  router,
  queryClient,
  deleteActivityMutation,
  createActivityMutation,
  seasonId,
  librarySessionsQuery,
  disciplinesQuery,
  sportsQuery,
  filteredEvents,
  resolveSportPresentation,
  selectedActivityId,
  activityVisibilityMutation,
}: UseProgrammingBoardActionsProps) {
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
    setAnchorDate((prev: Date) => {
      const d = new Date(prev);
      d.setUTCMonth(d.getUTCMonth() - 1);
      d.setUTCDate(1);
      return d;
    });
  }, [effectiveSelectedDate, todayISO, activeView, setSelectedDate, setAnchorDate]);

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
    setAnchorDate((prev: Date) => {
      const d = new Date(prev);
      d.setUTCMonth(d.getUTCMonth() + 1);
      d.setUTCDate(1);
      return d;
    });
  }, [effectiveSelectedDate, todayISO, activeView, setSelectedDate, setAnchorDate]);

  const onCreate = useCallback(
    (dateISO?: string) => {
      const params = new URLSearchParams(search);
      params.set('new', '1');
      if (dateISO) params.set('date', dateISO);
      router.push(`?${params.toString()}`);
    },
    [router, search],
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

  const onDeleteEvent = useCallback(
    (eventId: string) => {
      queryClient.setQueryData(['planning', 'programming'], (old: ProgrammingEvent[]) => {
        if (!Array.isArray(old)) return old;
        return old.filter(
          (e: ProgrammingEvent) => e.eventId !== eventId && e.sessionId !== eventId,
        );
      });
      deleteActivityMutation.mutate(eventId);
      setTimeout(() => {
        queryClient.invalidateQueries({
          queryKey: ['planning', 'programming'],
        });
        queryClient.invalidateQueries({ queryKey: ['planning', 'day'] });
      }, 100);
      apiClient
        .delete(`activities/${eventId}`)
        .catch((err) => console.error('Error delete activity:', err));
    },
    [queryClient, deleteActivityMutation],
  );

  const onChangeActivityVisibility = useCallback(
    (value: boolean | null) => {
      if (selectedActivityId) activityVisibilityMutation.mutate(value);
    },
    [activityVisibilityMutation, selectedActivityId],
  );

  const onDuplicateEvent = useCallback(
    (eventId: string) => {
      const calEvent = filteredEvents.find(
        (e: ProgrammingEvent) => e.eventId === eventId || e.sessionId === eventId,
      );
      const targetDate = calEvent?.date || todayISO;
      const foundSportId = calEvent?.sportDisciplineId || '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c01';
      createActivityMutation.mutate({
        startAtUtc: `${targetDate}T09:00:00Z`,
        seasonId: seasonId ?? undefined,
        sessionPlan: {
          sportDisciplineId: foundSportId,
          name: `${calEvent?.title || 'Nueva sesión'} (Copia)`,
          type: 'aerobic',
          durationMinutes: calEvent?.durationMin || 60,
          intensity: 'moderate',
          description: '',
        },
      });
    },
    [createActivityMutation, filteredEvents, seasonId, todayISO],
  );

  const onCreateFromTemplate = useCallback(
    (templateId: string, dateISO: string) => {
      const librarySessions = librarySessionsQuery.data?.sessions ?? [];
      let foundName: string | undefined;
      let foundSport: string | undefined;
      let foundDuration = 60;

      const session = librarySessions.find((s: any) => s.id === templateId);
      if (session) {
        foundName = session.name;
        foundSport = session.activities?.[0]?.sport;
        foundDuration =
          session.activities?.reduce((acc: number, a: any) => acc + (a.durationMin ?? 0), 0) || 60;
      }

      if (!foundName) {
        const fixtureSession = librarySessionsFixture.sessions?.find((s) => s.id === templateId);
        if (fixtureSession) {
          foundName = fixtureSession.name;
          foundSport = fixtureSession.activities?.[0]?.sport;
          foundDuration =
            fixtureSession.activities?.reduce(
              (acc: number, a: any) => acc + (a.durationMin ?? 0),
              0,
            ) || 60;
        }
      }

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

      if (!foundName) {
        const calEvent = filteredEvents.find(
          (e: ProgrammingEvent) => e.sessionId === templateId || e.eventId === templateId,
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
        (d: any) =>
          d.id === foundSport ||
          d.code === foundSport ||
          normalizeSportCode(d.code) === normalizedRaw ||
          normalizeSportCode(d.name) === normalizedRaw,
      );

      if (!match && foundSport) {
        const matchingSport = sports.find(
          (s: any) =>
            s.id === foundSport ||
            s.code === foundSport ||
            normalizeSportCode(s.code) === normalizedRaw ||
            normalizeSportCode(s.name) === normalizedRaw,
        );
        if (matchingSport) match = disciplines.find((d: any) => d.sportId === matchingSport.id);
      }

      if (!match && foundName) {
        const normName = normalizeSportCode(foundName);
        const matchingSport = sports.find(
          (s: any) =>
            normName.includes(normalizeSportCode(s.name)) ||
            normName.includes(normalizeSportCode(s.code)),
        );
        if (matchingSport) match = disciplines.find((d: any) => d.sportId === matchingSport.id);
      }

      const sportDisciplineId =
        match?.id || disciplines[0]?.id || '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c01';

      const tempEventId = crypto.randomUUID();
      const newEvent = {
        eventId: tempEventId,
        sessionId: tempEventId,
        title: foundName || 'Nueva sesión',
        date: dateISO,
        startAtUtc: `${dateISO}T09:00:00Z`,
        durationMin: Math.max(1, Math.round(foundDuration)),
        sportDisciplineId,
        sport: match?.code || foundSport || 'running',
        scheduled: true,
        status: 'planned',
      } as unknown as ProgrammingEvent;

      queryClient.setQueriesData(
        {
          predicate: (query) => {
            const key = query.queryKey;
            return (
              key.length === 3 &&
              key[0] === 'planning' &&
              key[1] === 'programming' &&
              typeof key[2] === 'object' &&
              key[2] !== null
            );
          },
        },
        (old: unknown) => {
          if (!Array.isArray(old)) return old;
          return [...old, newEvent];
        },
      );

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
            // Revert optimistic update
            queryClient.invalidateQueries({
              queryKey: ['planning', 'programming'],
            });
            console.error('ProgrammingContainer: createActivity error', err);
            fetch('/api/telemetry', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                context: 'ProgrammingContainer: createActivity',
                error: err instanceof Error ? { message: err.message, stack: err.stack } : err,
                payload: { templateId, dateISO, sportDisciplineId },
              }),
              keepalive: true,
            }).catch(() => undefined);
          },
        },
      );
    },
    [
      librarySessionsQuery,
      disciplinesQuery,
      sportsQuery,
      filteredEvents,
      createActivityMutation,
      seasonId,
      resolveSportPresentation,
    ],
  );

  return {
    onPrevPeriod,
    onNextPeriod,
    onCreate,
    onChangeTab,
    onDeleteEvent,
    onChangeActivityVisibility,
    onDuplicateEvent,
    onCreateFromTemplate,
  };
}
