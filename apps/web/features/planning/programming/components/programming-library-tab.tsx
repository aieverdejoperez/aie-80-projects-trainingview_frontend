'use client';

import { useLibrarySessionsQuery } from '@/features/planning/library/api/queries/use-library';
import type {
  WeeklyPlannerLibraryItemVM,
  WeeklyPlannerLibrarySportVM,
} from '@/features/planning/sessions/components/weekly-planner-view-props';
import { LibraryPanel } from '@/features/planning/sessions/components/weekly-planner/library-panel';
import {
  normalizeSportCode,
  useSportDisciplinesQuery,
  useSportsQuery,
} from '@/shared/sports-catalog';
import { useMemo, useState } from 'react';
import { useSportPresentationResolver } from '../lib/sport-presentation';

export function ProgrammingLibraryTab({
  onCreateSession,
  activeCalendarSports = [],
  calendarEvents = [],
}: {
  onCreateSession?: (
    item?: WeeklyPlannerLibraryItemVM,
    dayIndex?: number,
    dateISO?: string,
  ) => void;
  activeCalendarSports?: Array<{
    sportId: string;
    label: string;
    colorHex: string | null;
  }>;
  calendarEvents?: any[]; // use any for now to avoid circular deps if needed, or import it.
}) {
  const librarySessionsQuery = useLibrarySessionsQuery();
  const sportsQuery = useSportsQuery();
  const disciplinesQuery = useSportDisciplinesQuery();

  const [selectedLibrarySportId, setSelectedLibrarySportId] = useState('');

  const resolvePresentation = useSportPresentationResolver();

  const sessions = librarySessionsQuery.data?.sessions ?? [];

  // Los tabs de deportes ahora se construyen EXCLUSIVAMENTE a partir de los deportes
  // presentes en el calendario (sesiones creadas en la temporada), tal como pidió el usuario.
  const activeLibrarySportsList: WeeklyPlannerLibrarySportVM[] = useMemo(() => {
    const list = activeCalendarSports.map((s) => ({
      id: `lib-${s.sportId}`,
      label: s.label,
      sportId: s.sportId,
      colorHex: s.colorHex ?? '',
    }));

    // Sort by label so it is deterministic
    list.sort((a, b) => a.label.localeCompare(b.label));
    return list;
  }, [activeCalendarSports]);

  const effectiveSelectedId = useMemo(() => {
    if (activeLibrarySportsList.some((s) => s.id === selectedLibrarySportId)) {
      return selectedLibrarySportId;
    }
    return activeLibrarySportsList[0]?.id ?? '';
  }, [selectedLibrarySportId, activeLibrarySportsList]);

  const libraryItems: WeeklyPlannerLibraryItemVM[] = useMemo(() => {
    const selectedSportCode = activeLibrarySportsList.find(
      (s) => s.id === effectiveSelectedId,
    )?.sportId;

    if (!selectedSportCode) {
      return [];
    }

    // 1. Filtramos las sesiones de la biblioteca y las mapeamos al VM
    const mappedLibraryItems = sessions
      .filter((s) => {
        const rawSport = s.activities?.[0]?.sport;
        if (!rawSport) return false;

        const presentation = resolvePresentation(rawSport);
        if (presentation.sportId === selectedSportCode) return true;

        const normalized = normalizeSportCode(rawSport);
        return (
          normalized.includes(selectedSportCode) ||
          (selectedSportCode === 'running' &&
            (normalized.includes('run') || normalized.includes('carrera')))
        );
      })
      .map((s) => {
        const durationMin = s.activities.reduce((acc, a) => acc + (a.durationMin ?? 0), 0);
        const presentation = resolvePresentation(s.activities[0]?.sport);
        return {
          id: s.id,
          title: s.name,
          detail: durationMin > 0 ? `${durationMin} min` : 'Sin detalle',
          sportId: presentation.sportId ?? s.activities[0]?.sport ?? 'swimming',
          colorHex: presentation.sportColor,
        };
      });

    // 2. Filtramos los eventos del calendario y los mapeamos al VM
    const mappedCalendarItems = calendarEvents
      .filter((ev) => {
        const presentation = resolvePresentation(ev.sportDisciplineId);
        if (presentation.sportId === selectedSportCode) return true;

        const normalized = normalizeSportCode(presentation.sport || 'running');
        return (
          normalized.includes(selectedSportCode) ||
          (selectedSportCode === 'running' &&
            (normalized.includes('run') || normalized.includes('carrera')))
        );
      })
      .map((ev) => {
        const durationMin = ev.sessionPlan?.durationMinutes || ev.durationMin || 0;
        const presentation = resolvePresentation(ev.sportDisciplineId);
        return {
          id: ev.sessionId || ev.eventId,
          title: ev.title || 'Nueva sesión',
          detail: durationMin > 0 ? `${durationMin} min` : 'Sin detalle',
          sportId: presentation.sportId ?? 'swimming',
          colorHex: presentation.sportColor,
        };
      });

    // 3. Combinamos y deduplicamos por título
    const allItems = [...mappedLibraryItems, ...mappedCalendarItems];
    const seenTitles = new Set<string>();
    const uniqueItems: WeeklyPlannerLibraryItemVM[] = [];

    for (const item of allItems) {
      const key = (item.title || '').trim().toLowerCase();
      if (!key) {
        uniqueItems.push(item);
        continue;
      }
      if (!seenTitles.has(key)) {
        seenTitles.add(key);
        uniqueItems.push(item);
      }
    }

    return uniqueItems;
  }, [sessions, calendarEvents, effectiveSelectedId, activeLibrarySportsList, resolvePresentation]);

  return (
    <div className="h-full flex flex-col min-h-0 [&>aside]:w-full [&>aside]:h-full [&>aside]:border-0 [&>aside]:shadow-none [&>aside]:rounded-none [&>aside]:p-2 [&>aside>div:first-child]:hidden">
      <LibraryPanel
        libraryItems={libraryItems}
        selectedSportId={effectiveSelectedId}
        onSelectSport={setSelectedLibrarySportId}
        sportsList={activeLibrarySportsList}
        onCreateSession={onCreateSession}
      />
    </div>
  );
}
