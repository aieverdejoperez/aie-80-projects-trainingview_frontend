// useCalendarSummaryQuery — TanStack Query hook para GET /calendars/{id}/summary.
//
// Envuelve `getCalendarSummary` del contrato calendar-summary. El container pasa el
// calendarId + rango UTC; alimenta el panel de resumen (volumen/tiempo/carga + byBlock).
// `enabled` evita disparar la query hasta tener un calendarId resuelto.

import { useQuery } from '@tanstack/react-query';

import {
  type CalendarSummaryRequest,
  getCalendarSummary,
} from '../contracts/calendar-summary.contract';

export function useCalendarSummaryQuery(params: CalendarSummaryRequest, enabled = true) {
  return useQuery({
    queryKey: ['planning', 'calendar', 'summary', params],
    queryFn: () => getCalendarSummary(params),
    enabled: enabled && params.calendarId.length > 0,
    staleTime: 60 * 1000,
  });
}
