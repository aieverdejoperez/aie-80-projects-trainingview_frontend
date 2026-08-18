'use client';

import librarySessionsFixture from '@/features/planning/library/api/mocks/fixtures/library-sessions.json';
import { useLibrarySessionsQuery } from '@/features/planning/library/api/queries/use-library';
import {
  LIBRARY_ITEMS_BY_SPORT,
  LIBRARY_SPORTS,
} from '@/features/planning/sessions/api/mocks/weekly-planner-fixtures';
import type { WeeklyPlannerLibraryItemVM } from '@/features/planning/sessions/components/weekly-planner-view-props';
import { LibraryPanel } from '@/features/planning/sessions/components/weekly-planner/library-panel';
import {
  normalizeSportCode,
  useSportsQuery,
} from '@/shared/sports-catalog';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';

export function ProgrammingLibraryTab({
  onCreateSession,
  activeCalendarSports,
  calendarEvents,
  resolveSportPresentation,
}: {
  onCreateSession?: (
    item?: WeeklyPlannerLibraryItemVM,
    dayIndex?: number,
    dateISO?: string,
  ) => void;
  activeCalendarSports?: string[];
  calendarEvents?: Array<{
    eventId: string;
    sessionId?: string | null;
    title?: string | null;
    sportDisciplineId?: string | null;
    durationMin?: number | null;
    durationSeconds?: number | null;
    tss?: number | null;
    sessionPlan?: {
      name?: string | null;
      durationMinutes?: number | null;
      sportDisciplineId?: string | null;
    } | null;
  }>;
  resolveSportPresentation?: (disciplineId: string) => { sport?: string | null };
}) {
  const searchParams = useSearchParams();
  const templateIdParam = searchParams.get('templateId');

  const librarySessionsQuery = useLibrarySessionsQuery();
  const sportsQuery = useSportsQuery();

  // Lista de deportes: Priorizamos los deportes del calendario primero, y completamos con los del catálogo
  const activeLibrarySportsList = useMemo(() => {
    const baseList = LIBRARY_SPORTS;

    if (!activeCalendarSports || activeCalendarSports.length === 0) {
      return baseList;
    }

    // Ponemos primero los deportes que están en el calendario
    const inCalendar = baseList.filter((s) => activeCalendarSports.includes(s.sportId));
    const notInCalendar = baseList.filter((s) => !activeCalendarSports.includes(s.sportId));

    return [...inCalendar, ...notInCalendar];
  }, [activeCalendarSports]);

  // Determinar deporte inicial según templateId de la URL o primer deporte del calendario
  const initialSportId = useMemo(() => {
    if (templateIdParam) {
      const lower = templateIdParam.toLowerCase();
      if (
        lower.includes('run') ||
        lower.includes('carrera') ||
        lower.includes('r1') ||
        lower.includes('r2') ||
        lower.includes('r3')
      ) {
        return 'lib-running';
      }
      if (
        lower.includes('cycl') ||
        lower.includes('bici') ||
        lower.includes('bike') ||
        lower.includes('c1') ||
        lower.includes('c2')
      ) {
        return 'lib-cycling';
      }
      if (
        lower.includes('swim') ||
        lower.includes('nata') ||
        lower.includes('s1') ||
        lower.includes('s2')
      ) {
        return 'lib-swimming';
      }
      if (
        lower.includes('strength') ||
        lower.includes('fuerza') ||
        lower.includes('f1') ||
        lower.includes('f2')
      ) {
        return 'lib-strength';
      }
      if (
        lower.includes('triat') ||
        lower.includes('brick') ||
        lower.includes('t1') ||
        lower.includes('t2')
      ) {
        return 'lib-triathlon';
      }
      if (lower.includes('trail') || lower.includes('tr1')) {
        return 'lib-trail';
      }
      if (lower.includes('kayak') || lower.includes('k1')) {
        return 'lib-kayak';
      }
    }

    if (activeCalendarSports && activeCalendarSports.length > 0) {
      return `lib-${activeCalendarSports[0]}`;
    }

    return activeLibrarySportsList[0]?.id || 'lib-running';
  }, [templateIdParam, activeCalendarSports, activeLibrarySportsList]);

  const [selectedLibrarySportId, setSelectedLibrarySportId] = useState(initialSportId);

  useEffect(() => {
    setSelectedLibrarySportId(initialSportId);
  }, [initialSportId]);

  const querySessions = librarySessionsQuery.data?.sessions ?? [];
  const fixtureSessions = librarySessionsFixture.sessions ?? [];
  const combinedLibrarySessions = querySessions.length > 0 ? querySessions : fixtureSessions;

  const libraryItems: WeeklyPlannerLibraryItemVM[] = useMemo(() => {
    const selectedSportCode =
      activeLibrarySportsList.find((s) => s.id === selectedLibrarySportId)?.sportId ?? 'running';

    const itemsMap = new Map<string, WeeklyPlannerLibraryItemVM>();

    // 1. Extraer sesiones del calendario que correspondan a este deporte
    if (calendarEvents && calendarEvents.length > 0) {
      for (const ev of calendarEvents) {
        let sport = 'running';
        if (ev.sportDisciplineId && resolveSportPresentation) {
          sport = normalizeSportCode(resolveSportPresentation(ev.sportDisciplineId).sport || 'running');
        }

        const matches =
          sport === selectedSportCode ||
          (selectedSportCode === 'running' && (sport.includes('run') || sport.includes('carrera'))) ||
          (selectedSportCode === 'swimming' && (sport.includes('swim') || sport.includes('nata'))) ||
          (selectedSportCode === 'cycling' && (sport.includes('cycl') || sport.includes('bici'))) ||
          (selectedSportCode === 'strength' && (sport.includes('strength') || sport.includes('fuerza'))) ||
          (selectedSportCode === 'triathlon' && (sport.includes('triat') || sport.includes('brick'))) ||
          (selectedSportCode === 'trail' && sport.includes('trail')) ||
          (selectedSportCode === 'kayak' && sport.includes('kayak'));

        if (matches && ev.title) {
          const durationMin =
            ev.sessionPlan?.durationMinutes ||
            ev.durationMin ||
            (ev.durationSeconds ? Math.round(ev.durationSeconds / 60) : 0);
          const detail = `${durationMin > 0 ? `${durationMin} min` : ''}${ev.tss ? ` · ${ev.tss} TSS` : ''}` || 'Sin detalle';

          itemsMap.set(ev.title.trim().toLowerCase(), {
            id: ev.sessionId || ev.eventId,
            title: ev.title.trim(),
            detail,
            sportId: selectedSportCode,
          });
        }
      }
    }

    // 2. Extraer sesiones de biblioteca (API o Fixture) para este deporte
    for (const s of combinedLibrarySessions) {
      const rawSport = s.activities?.[0]?.sport || s.name?.split(/[·\-:]/)[0]?.trim() || '';
      const normalized = normalizeSportCode(rawSport);
      const matches =
        normalized.includes(selectedSportCode) ||
        (selectedSportCode === 'running' &&
          (normalized.includes('run') || normalized.includes('carrera'))) ||
        (selectedSportCode === 'swimming' &&
          (normalized.includes('swim') || normalized.includes('nata'))) ||
        (selectedSportCode === 'cycling' &&
          (normalized.includes('cycl') || normalized.includes('cicl') || normalized.includes('bike'))) ||
        (selectedSportCode === 'strength' &&
          (normalized.includes('strength') || normalized.includes('fuerza'))) ||
        (selectedSportCode === 'triathlon' &&
          (normalized.includes('triat') || normalized.includes('brick')));

      if (matches && s.name) {
        const durationMin = s.activities?.reduce((acc, a) => acc + (a.durationMin ?? 0), 0) ?? 0;
        const key = s.name.trim().toLowerCase();
        if (!itemsMap.has(key)) {
          itemsMap.set(key, {
            id: s.id,
            title: s.name.trim(),
            detail: durationMin > 0 ? `${durationMin} min` : 'Sin detalle',
            sportId: selectedSportCode,
          });
        }
      }
    }

    // 3. Fallback a plantillas de LIBRARY_ITEMS_BY_SPORT si faltan ítems
    const defaultTemplates = LIBRARY_ITEMS_BY_SPORT[selectedSportCode] || [];
    for (const tpl of defaultTemplates) {
      const key = tpl.title.trim().toLowerCase();
      if (!itemsMap.has(key)) {
        itemsMap.set(key, {
          id: tpl.id,
          title: tpl.title.trim(),
          detail: tpl.detail,
          sportId: selectedSportCode,
        });
      }
    }

    // Ordenar alfabéticamente por título
    return Array.from(itemsMap.values()).sort((a, b) => a.title.localeCompare(b.title, 'es'));
  }, [
    calendarEvents,
    combinedLibrarySessions,
    selectedLibrarySportId,
    activeLibrarySportsList,
    resolveSportPresentation,
  ]);

  return (
    <div className="h-full flex flex-col min-h-0 [&>aside]:w-full [&>aside]:h-full [&>aside]:border-0 [&>aside]:shadow-none [&>aside]:rounded-none [&>aside]:p-2 [&>aside>div:first-child]:hidden [&>aside>div:last-child]:max-h-none [&>aside>div:last-child]:flex-1">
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

