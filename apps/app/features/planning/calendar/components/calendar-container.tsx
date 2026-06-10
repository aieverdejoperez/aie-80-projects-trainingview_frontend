'use client';

// calendar-container.tsx — wiring estable de la pantalla calendar (visión CEO Martí, TV-707).
//
// Concentra TODA la lógica de datos del calendario enriquecido SIN store local para el
// render rico (objetivo TV-707: el swap a backend real es solo cambiar el flag MOCK):
//   - GET /calendars              → selector multi-calendario (useCalendarsQuery)
//   - GET /activities/calendar    → eventos enriquecidos del calendario (useCalendarViewQuery)
//   - GET /calendars/{id}/summary → panel de resumen (useCalendarSummaryQuery)
// Deriva los view-models (agrupación por bloque + formato es-ES) y renderiza <CalendarView/>.
//
// El modal de alta de sesión (deep-link desde el catálogo) sigue gestionándose aquí; abre
// el NewSessionModal legacy vía navegación (no se monta store para el render). Ver NOTA DE
// MIGRACIÓN al final del archivo para lo que queda pendiente del store legacy.

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CalendarBlock, CalendarEventHeader } from '../api/contracts/calendar-view.contract';
import {
  useCalendarSummaryQuery,
  useCalendarViewQuery,
  useCalendarsQuery,
  useCreateCalendarMutation,
} from '../api/queries';
import { CalendarView } from './calendar-view';
import type {
  CalendarApiSync,
  CalendarBlockEvent,
  CalendarBlockGroup,
  CalendarOption,
  CalendarSummaryVM,
} from './calendar-view-props';

const BLOCK_ORDER: CalendarBlock[] = ['deportiva', 'profesional', 'alimentacion'];
const BLOCK_LABEL: Record<CalendarBlock, string> = {
  deportiva: 'Deportiva',
  profesional: 'Profesional',
  alimentacion: 'Alimentación',
};

const dayFmt = new Intl.DateTimeFormat('es-ES', {
  weekday: 'short',
  day: '2-digit',
  month: 'short',
  timeZone: 'UTC',
});
const timeFmt = new Intl.DateTimeFormat('es-ES', {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'UTC',
});

function toBlockGroups(events: CalendarEventHeader[]): CalendarBlockGroup[] {
  const byBlock = new Map<CalendarBlock, CalendarBlockEvent[]>();
  for (const ev of events) {
    const start = new Date(ev.startAtUtc);
    const vm: CalendarBlockEvent = {
      eventId: ev.eventId,
      title: ev.title,
      subtitle: ev.subtitle,
      dayLabel: dayFmt.format(start),
      timeLabel: timeFmt.format(start),
      durationMin: ev.durationMin,
      load: ev.load,
      position: ev.position,
    };
    const list = byBlock.get(ev.block) ?? [];
    list.push(vm);
    byBlock.set(ev.block, list);
  }
  return BLOCK_ORDER.filter((block) => byBlock.has(block)).map((block) => ({
    block,
    label: BLOCK_LABEL[block],
    events: (byBlock.get(block) ?? []).sort(
      (a, b) =>
        a.dayLabel.localeCompare(b.dayLabel) ||
        a.position - b.position ||
        a.timeLabel.localeCompare(b.timeLabel),
    ),
  }));
}

export function CalendarContainer() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [selectedCalendarId, setSelectedCalendarId] = useState<string | null>(null);

  // Rango UTC fijo de la vista (semana actual − 7 días … + 28 días). El backend real
  // filtrará por rango; el mock devuelve el fixture completo.
  const range = useMemo(() => {
    const now = new Date();
    const from = new Date(now);
    from.setUTCDate(from.getUTCDate() - 7);
    const to = new Date(now);
    to.setUTCDate(to.getUTCDate() + 28);
    return { fromUtc: from.toISOString(), toUtc: to.toISOString() };
  }, []);

  const calendarsQuery = useCalendarsQuery();

  // Selecciona el calendario por defecto al cargar la lista (multi-calendario).
  useEffect(() => {
    if (selectedCalendarId || !calendarsQuery.data?.length) return;
    const def = calendarsQuery.data.find((c) => c.isDefault) ?? calendarsQuery.data[0];
    if (def) setSelectedCalendarId(def.calendarId);
  }, [calendarsQuery.data, selectedCalendarId]);

  const calendarId = selectedCalendarId ?? '';
  const viewQuery = useCalendarViewQuery({ calendarId, ...range }, calendarId.length > 0);
  const summaryQuery = useCalendarSummaryQuery({ calendarId, ...range }, calendarId.length > 0);

  const apiSync: CalendarApiSync =
    calendarsQuery.isPending || viewQuery.isPending
      ? 'loading'
      : calendarsQuery.isError || viewQuery.isError
        ? 'error'
        : 'ready';

  const calendars: CalendarOption[] = useMemo(
    () =>
      (calendarsQuery.data ?? []).map((c) => ({
        calendarId: c.calendarId,
        name: c.name,
        isDefault: c.isDefault,
        color: c.color,
        eventCount: c.eventCount,
      })),
    [calendarsQuery.data],
  );

  const blockGroups = useMemo(() => toBlockGroups(viewQuery.data ?? []), [viewQuery.data]);

  const summary: CalendarSummaryVM | null = useMemo(() => {
    const data = summaryQuery.data;
    if (!data) return null;
    return {
      volume: data.volume,
      totalTimeMin: data.totalTimeMin,
      totalLoad: data.totalLoad,
      byBlock: data.byBlock.map((b) => ({
        block: b.block,
        label: BLOCK_LABEL[b.block],
        volume: b.volume,
        totalTimeMin: b.totalTimeMin,
        totalLoad: b.totalLoad,
      })),
    };
  }, [summaryQuery.data]);

  const apiEventCount = viewQuery.data?.length ?? 0;

  // Catálogo → calendario: el deep-link de alta limpia su query (el modal legacy de alta
  // se gestiona fuera de este render enriquecido). Mantiene el flujo sin romperlo.
  useEffect(() => {
    const newSession = searchParams.get('newSession');
    const prefill = searchParams.get('prefill');
    if (newSession && prefill) {
      router.replace(pathname, { scroll: false });
    }
  }, [searchParams, router, pathname]);

  const onSelectCalendar = useCallback((id: string) => setSelectedCalendarId(id), []);

  // Alta de calendario (CRUD multi-calendario, TV-708). El nombre se deriva del nº de
  // calendarios existentes (determinista, sin prompt todavía: el modal de nombre/color es
  // trabajo posterior). Al crear, refresca la lista y selecciona el nuevo calendario.
  const createCalendarMutation = useCreateCalendarMutation({
    onSuccess: (created) => setSelectedCalendarId(created.calendarId),
  });
  const onCreateCalendar = useCallback(() => {
    const count = calendarsQuery.data?.length ?? 0;
    createCalendarMutation.mutate({ name: `Calendario ${count + 1}` });
  }, [calendarsQuery.data, createCalendarMutation]);

  // Alta de sesión: navega al flujo de creación de actividad (sin montar store local).
  const onCreate = useCallback(
    (dateISO?: string) => {
      const params = new URLSearchParams();
      params.set('new', '1');
      if (dateISO) params.set('date', dateISO);
      router.push(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [router, pathname],
  );

  return (
    <CalendarView
      calendars={calendars}
      selectedCalendarId={selectedCalendarId}
      blockGroups={blockGroups}
      summary={summary}
      apiSync={apiSync}
      apiEventCount={apiEventCount}
      creatingCalendar={createCalendarMutation.isPending}
      onSelectCalendar={onSelectCalendar}
      onCreate={onCreate}
      onCreateCalendar={onCreateCalendar}
    />
  );
}

// ── NOTA DE MIGRACIÓN (store local → contrato enriquecido) ───────────────────────────
// Migrado a contrato (ya NO usa lib/data/calendar-store): selector multi-calendario,
// agrupación por bloques, panel de resumen, listado de eventos enriquecidos. Todo se
// alimenta de los 3 endpoints (calendars / activities/calendar / summary), por lo que el
// swap a backend real es solo `NEXT_PUBLIC_MOCK_API=false`.
//
// NO migrado (vivía en componentes legacy de components/planning/calendar/, fuera del área
// de esta tarea — features/planning/calendar/ solamente):
//   · Drag & drop de sesiones (MultiWeekView) — requiere mutations PUT /events/{id}/move,
//     contrato aún no especificado por Martí.
//   · Vistas day/month/year/list y atajos de teclado (CalendarHeader/views) — son UI
//     legacy basada en el store; su reescritura sobre el contrato es trabajo aparte.
//   · Drawer de detalle de sesión (SessionDetailPanel) y modal de alta rico
//     (NewSessionModal) — dependen del store; aquí el alta se delega vía navegación.
// Estos puntos quedan documentados para su migración en una iteración siguiente; no se
// tocan componentes fuera de features/planning/calendar/ en esta tarea.
