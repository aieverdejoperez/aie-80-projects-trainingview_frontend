import { useSubject } from '@/lib/coaching/use-subject';
import { useSportDisciplinesQuery, useSportsQuery } from '@/shared/sports-catalog';
import { useParams } from 'next/navigation';
import { useMemo } from 'react';
import { useLibrarySessionsQuery } from '../../library/api/queries/use-library';
import { useActivePlanQuery } from '../../seasons/api/queries/use-planning';
import { resolveSeasonIdFromSlug } from '../../seasons/lib/season-slug';
import { useSubjectSeasons } from '../../seasons/season-store';
import { useProgrammingViewQuery } from '../api/queries';
import { useActivityVisibilityQuery } from '../api/queries/activity-visibility.queries';
import type { ProgrammingDayDetailVM } from '../components/programming-view-props';
import {
  buildDayDetail,
  dedupeEvents,
  groupEventsByDay,
  presentationOf,
  programmingRangeForSeason,
  toChipStatus,
} from '../lib/programming-derive';
import { useSportPresentationResolver } from '../lib/sport-presentation';

const weekdayLongFmt = new Intl.DateTimeFormat('es-ES', {
  weekday: 'long',
  timeZone: 'UTC',
});
const longDateFmt = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});

export function useProgrammingBoardQueries({
  activeView,
  selectedDate,
  anchorDate,
  todayISO,
  filterType,
  selectedActivityId,
}: {
  activeView: 'programming' | 'week' | 'month' | 'day';
  selectedDate: string | null;
  anchorDate: Date;
  todayISO: string;
  filterType: string;
  selectedActivityId: string | null;
}) {
  const subject = useSubject();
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

  const anchor = useMemo(() => {
    if ((activeView === 'week' || activeView === 'day') && effectiveSelectedDate) {
      const [y, m] = effectiveSelectedDate.split('-').map(Number);
      return new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, 1));
    }
    return anchorDate;
  }, [effectiveSelectedDate, activeView, anchorDate]);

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
  const activityVisibilityQuery = useActivityVisibilityQuery(selectedActivityId ?? '');
  const librarySessionsQuery = useLibrarySessionsQuery();
  const disciplinesQuery = useSportDisciplinesQuery();
  const sportsQuery = useSportsQuery();
  const resolveSportPresentation = useSportPresentationResolver();

  const deduplicatedEvents = useMemo(() => dedupeEvents(viewQuery.data ?? []), [viewQuery.data]);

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

  const eventsByDay = useMemo(() => groupEventsByDay(filteredEvents), [filteredEvents]);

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
      (event) => {
        const presentation = presentationOf(event, resolveSportPresentation);
        return {
          sport: presentation.sport,
          sportColor: presentation.sportColor,
        };
      },
    );
  }, [selectedDate, eventsByDay, resolveSportPresentation]);

  return {
    subject,
    seasonId,
    selectedSeason,
    effectiveSelectedDate,
    anchor,
    viewQuery,
    activePlanQuery,
    activityVisibilityQuery,
    librarySessionsQuery,
    disciplinesQuery,
    sportsQuery,
    resolveSportPresentation,
    deduplicatedEvents,
    filteredEvents,
    eventsByDay,
    dayDetail,
  };
}
