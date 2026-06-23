// useCalendarViewQuery — TanStack Query hook para GET activities/calendar (enriquecido).
//
// Envuelve `getCalendarView` del contrato calendar-view. El container pasa el calendarId
// + rango UTC (fromUtc/toUtc); el view nunca consume este hook directamente. `enabled`
// evita disparar la query hasta tener un calendarId resuelto (multi-calendario).

import { useQuery } from '@tanstack/react-query';

import { type CalendarViewRequest, getCalendarView } from '../contracts/calendar-view.contract';

export function useCalendarViewQuery(params: CalendarViewRequest, enabled = true) {
  return useQuery({
    queryKey: ['planning', 'calendar', params],
    queryFn: () => getCalendarView(params),
    enabled: enabled && params.calendarId.length > 0,
    staleTime: 60 * 1000,
  });
}
