'use client';

// calendar-container.tsx — wiring estable de la pantalla calendar.
//
// Concentra TODA la lógica: store zustand (vista, hidratación, sesión seleccionada),
// estado UI local (modal de alta), efectos de deep-link (catálogo → calendario),
// atajos de teclado y el contrato GET activities/calendar vía useCalendarViewQuery.
// Renderiza <CalendarView/> (visual puro).
//
// Nota de migración: el render rico (drag&drop, métricas, colores) sigue alimentándose
// del store (lib/data/calendar-store → calendar-mocks) porque el contrato actual
// (CalendarEventHeader: cabecera lean) NO cubre lo que la UI necesita (type/status/
// source/duración). El hook ya está cableado y verificado contra MSW (expone apiSync +
// nº de cabeceras). El swap store→contrato requiere ENRIQUECER el contrato (o un
// endpoint de detalle por evento) — queda como finding, no se falsea aquí.

import { useCalendarShortcuts } from '@/components/planning/calendar/use-calendar-shortcuts';
import { useCalendarStore } from '@/lib/data/calendar-store';
import type { ActivityType } from '@/lib/data/calendar-types';
import { addDays, startOfWeek } from '@/lib/data/calendar-utils';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useCalendarViewQuery } from '../api/queries';
import { CalendarView } from './calendar-view';
import type { CalendarApiSync } from './calendar-view-props';

export function CalendarContainer() {
  const view = useCalendarStore((s) => s.view);
  const hydrate = useCalendarStore((s) => s.hydrate);
  const hydrated = useCalendarStore((s) => s.hydrated);
  const selectedSessionId = useCalendarStore((s) => s.selectedSessionId);
  const currentDate = useCalendarStore((s) => s.currentDate);

  const [creatorOpen, setCreatorOpen] = useState(false);
  const [creatorDate, setCreatorDate] = useState<string | undefined>(undefined);
  const [creatorLane, setCreatorLane] = useState<0 | 1 | 2 | undefined>(undefined);
  const [creatorActivity, setCreatorActivity] = useState<
    { type: ActivityType; label: string } | undefined
  >(undefined);
  const [summaryCollapsed, setSummaryCollapsed] = useState(false);

  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Rango UTC para el contrato: misma ventana que el store (semana actual + 70 días).
  const range = useMemo(() => {
    const start = startOfWeek(currentDate);
    return { fromUtc: start.toISOString(), toUtc: addDays(start, 70).toISOString() };
  }, [currentDate]);

  const calendarApi = useCalendarViewQuery(range);
  const apiSync: CalendarApiSync = calendarApi.isPending
    ? 'loading'
    : calendarApi.isError
      ? 'error'
      : 'ready';
  const apiEventCount = calendarApi.data?.length ?? 0;

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  // Catálogo → calendario: re-abrir modal con la actividad preseleccionada en la fecha
  // originaria, y limpiar la query para que un refresh no la repita.
  useEffect(() => {
    const newSession = searchParams.get('newSession');
    const prefill = searchParams.get('prefill');
    const date = searchParams.get('date') ?? undefined;
    if (newSession && prefill) {
      setCreatorDate(date);
      setCreatorActivity({ type: newSession as ActivityType, label: prefill });
      setCreatorOpen(true);
      router.replace(pathname, { scroll: false });
    }
  }, [searchParams, router, pathname]);

  const openCreator = useCallback((dateISO?: string, lane?: 0 | 1 | 2) => {
    setCreatorDate(dateISO);
    setCreatorLane(lane);
    setCreatorActivity(undefined);
    setCreatorOpen(true);
  }, []);

  const openCreatorVoid = useCallback(() => openCreator(), [openCreator]);
  useCalendarShortcuts({ onNewSession: openCreatorVoid });

  const closeCreator = useCallback(() => {
    setCreatorOpen(false);
    setCreatorActivity(undefined);
    setCreatorLane(undefined);
  }, []);

  const toggleSummary = useCallback(() => setSummaryCollapsed((c) => !c), []);

  return (
    <CalendarView
      view={view}
      hydrated={hydrated}
      summaryCollapsed={summaryCollapsed}
      selectedSessionId={selectedSessionId}
      creatorOpen={creatorOpen}
      creatorDate={creatorDate}
      creatorLane={creatorLane}
      creatorActivity={creatorActivity}
      apiSync={apiSync}
      apiEventCount={apiEventCount}
      onCreate={openCreator}
      onToggleSummary={toggleSummary}
      onCloseCreator={closeCreator}
    />
  );
}
