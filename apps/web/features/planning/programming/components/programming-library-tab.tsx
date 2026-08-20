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
  activeCalendarSports,
}: {
  onCreateSession?: (
    item?: WeeklyPlannerLibraryItemVM,
    dayIndex?: number,
    dateISO?: string,
  ) => void;
  activeCalendarSports?: string[];
}) {
  const librarySessionsQuery = useLibrarySessionsQuery();
  const sportsQuery = useSportsQuery();
  const disciplinesQuery = useSportDisciplinesQuery();

  const [selectedLibrarySportId, setSelectedLibrarySportId] = useState('lib-swimming');

  const resolvePresentation = useSportPresentationResolver();

  const sessions = librarySessionsQuery.data?.sessions ?? [];

  const activeLibrarySportsList = useMemo(() => {
    const activeSportsMap = new Map<string, WeeklyPlannerLibrarySportVM>();

    for (const session of sessions) {
      const sportDisciplineId = session.activities?.[0]?.sport;
      if (!sportDisciplineId) continue;

      const presentation = resolvePresentation(sportDisciplineId);

      const catalogSport = sportsQuery.data?.find((s) => s.code === presentation.sportId);
      if (catalogSport && catalogSport.type !== 'Deportiva') {
        continue;
      }

      if (presentation.sportId && presentation.sportLabel) {
        if (!activeSportsMap.has(presentation.sportId)) {
          activeSportsMap.set(presentation.sportId, {
            id: `lib-${presentation.sportId}`,
            label: presentation.sportLabel,
            sportId: presentation.sportId,
            colorHex: presentation.sportColor,
          });
        }
      }
    }

    let filtered = Array.from(activeSportsMap.values());

    if (activeCalendarSports && activeCalendarSports.length > 0) {
      filtered = filtered.filter((item) => activeCalendarSports.includes(item.sportId));
    }

    // Sort by label so it is deterministic
    filtered.sort((a, b) => a.label.localeCompare(b.label));

    // Fallback if empty (e.g. no sessions match calendar sports)
    if (filtered.length > 0) {
      return filtered;
    }

    // FALLBACK: Use real sports from the database so we have real colors
    if (sportsQuery.data) {
      return sportsQuery.data
        .filter((sport) => sport.isActive && sport.type === 'Deportiva')
        .map((sport) => ({
          id: `lib-${sport.code}`,
          label: sport.name,
          sportId: sport.code,
          colorHex: sport.colorHex,
        }));
    }

    return [];
  }, [sessions, resolvePresentation, activeCalendarSports, sportsQuery.data]);

  const libraryItems: WeeklyPlannerLibraryItemVM[] = useMemo(() => {
    const selectedSportCode =
      activeLibrarySportsList.find((s) => s.id === selectedLibrarySportId)?.sportId ?? 'swimming';

    // Filtramos las sesiones por el deporte seleccionado y las mapeamos al VM
    return sessions
      .filter((s) => {
        const rawSport = s.activities?.[0]?.sport;
        if (!rawSport) return false;

        const presentation = resolvePresentation(rawSport);

        // Match with real sportId or fallback to codes if using LIBRARY_SPORTS
        if (presentation.sportId === selectedSportCode) return true;

        // Fallback for LIBRARY_SPORTS strings (e.g. 'swimming', 'running')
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
  }, [sessions, selectedLibrarySportId, activeLibrarySportsList, resolvePresentation]);

  return (
    <div className="h-full flex flex-col min-h-0 [&>aside]:w-full [&>aside]:h-full [&>aside]:border-0 [&>aside]:shadow-none [&>aside]:rounded-none [&>aside]:p-2 [&>aside>div:first-child]:hidden">
      <LibraryPanel
        libraryItems={libraryItems}
        selectedSportId={selectedLibrarySportId}
        onSelectSport={setSelectedLibrarySportId}
        sportsList={activeLibrarySportsList}
        onCreateSession={onCreateSession}
      />
    </div>
  );
}
