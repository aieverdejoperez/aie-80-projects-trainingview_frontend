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
}: {
  onCreateSession?: (
    item?: WeeklyPlannerLibraryItemVM,
    dayIndex?: number,
    dateISO?: string,
  ) => void;
  activeCalendarSports?: Array<{ sportId: string; label: string; colorHex: string | null }>;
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
  }, [sessions, effectiveSelectedId, activeLibrarySportsList, resolvePresentation]);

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
