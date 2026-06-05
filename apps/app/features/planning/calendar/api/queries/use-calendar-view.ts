// useCalendarViewQuery — TanStack Query hook para GET activities/calendar.
//
// Envuelve `getCalendarView` del contrato calendar-view. El container pasa el
// rango UTC (fromUtc/toUtc); el view nunca consume este hook directamente.

import { useQuery } from '@tanstack/react-query';

import { type CalendarViewRequest, getCalendarView } from '../contracts/calendar-view.contract';

export function useCalendarViewQuery(params: CalendarViewRequest) {
  return useQuery({
    queryKey: ['planning', 'calendar', params],
    queryFn: () => getCalendarView(params),
    staleTime: 60 * 1000,
  });
}
