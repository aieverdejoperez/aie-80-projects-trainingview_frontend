'use client';

import { useLibrarySessionsQuery } from '@/features/planning/library/api/queries/use-library';
import { LIBRARY_SPORTS } from '@/features/planning/sessions/api/mocks/weekly-planner-fixtures';
import type { WeeklyPlannerLibraryItemVM } from '@/features/planning/sessions/components/weekly-planner-view-props';
import { LibraryPanel } from '@/features/planning/sessions/components/weekly-planner/library-panel';
import {
  normalizeSportCode,
  useSportDisciplinesQuery,
  useSportsQuery,
} from '@/shared/sports-catalog';
import { useMemo, useState } from 'react';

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

  const sessions = librarySessionsQuery.data?.sessions ?? [];

  const activeLibrarySportsList = useMemo(() => {
    if (sessions.length === 0) {
      return LIBRARY_SPORTS;
    }

    const sports = sportsQuery.data ?? [];
    const disciplines = disciplinesQuery.data ?? [];

    const activeSportCodes = new Set<string>();

    for (const session of sessions) {
      // Las sesiones de biblioteca tienen activities. Usamos el deporte de la primera como representante.
      const rawIdOrCode = session.activities?.[0]?.sport;
      if (!rawIdOrCode) continue;

      const directSport = sports.find((s) => s.code === rawIdOrCode || s.id === rawIdOrCode);
      if (directSport) {
        activeSportCodes.add(directSport.code);
        continue;
      }

      const discipline = disciplines.find((d) => d.id === rawIdOrCode || d.code === rawIdOrCode);
      if (discipline) {
        const parentSport = sports.find((s) => s.id === discipline.sportId);
        if (parentSport) {
          activeSportCodes.add(parentSport.code);
          continue;
        }
      }

      const normalized = normalizeSportCode(rawIdOrCode);
      if (normalized.includes('run') || normalized.includes('carrera'))
        activeSportCodes.add('running');
      else if (normalized.includes('cycl') || normalized.includes('bici'))
        activeSportCodes.add('cycling');
      else if (normalized.includes('swim') || normalized.includes('nata'))
        activeSportCodes.add('swimming');
      else if (
        normalized.includes('strength') ||
        normalized.includes('fuerza') ||
        normalized.includes('gym')
      )
        activeSportCodes.add('strength');
      else if (normalized.includes('trail')) activeSportCodes.add('trail');
      else if (normalized.includes('triat') || normalized.includes('brick'))
        activeSportCodes.add('triathlon');
      else if (normalized.includes('kayak') || normalized.includes('pirag'))
        activeSportCodes.add('kayak');
      else if (normalized) activeSportCodes.add(normalized);
    }

    let filtered = LIBRARY_SPORTS.filter((item) => activeSportCodes.has(item.sportId));

    if (activeCalendarSports && activeCalendarSports.length > 0) {
      filtered = filtered.filter((item) => activeCalendarSports.includes(item.sportId));
    }

    return filtered.length > 0 ? filtered : LIBRARY_SPORTS;
  }, [sessions, sportsQuery.data, disciplinesQuery.data, activeCalendarSports]);

  const libraryItems: WeeklyPlannerLibraryItemVM[] = useMemo(() => {
    const selectedSportCode =
      activeLibrarySportsList.find((s) => s.id === selectedLibrarySportId)?.sportId ?? 'swimming';

    // Filtramos las sesiones por el deporte seleccionado y las mapeamos al VM
    return sessions
      .filter((s) => {
        const rawSport = s.activities?.[0]?.sport || s.name?.split(/[·\-:]/)[0]?.trim();
        if (!rawSport) return false;
        const normalized = normalizeSportCode(rawSport);
        return (
          normalized.includes(selectedSportCode) ||
          (selectedSportCode === 'running' &&
            (normalized.includes('run') || normalized.includes('carrera'))) ||
          (selectedSportCode === 'swimming' &&
            (normalized.includes('swim') || normalized.includes('nata'))) ||
          (selectedSportCode === 'cycling' &&
            (normalized.includes('cycl') || normalized.includes('cicl'))) ||
          (selectedSportCode === 'triathlon' &&
            (normalized.includes('triat') || normalized.includes('brick')))
        );
      })
      .map((s) => {
        const durationMin = s.activities?.reduce((acc, a) => acc + (a.durationMin ?? 0), 0) ?? 0;
        const rawSport =
          s.activities?.[0]?.sport || s.name?.split(/[·\-:]/)[0]?.trim() || 'swimming';
        return {
          id: s.id,
          title: s.name,
          detail: durationMin > 0 ? `${durationMin} min` : 'Sin detalle',
          sportId: rawSport,
        };
      });
  }, [sessions, selectedLibrarySportId, activeLibrarySportsList]);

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
