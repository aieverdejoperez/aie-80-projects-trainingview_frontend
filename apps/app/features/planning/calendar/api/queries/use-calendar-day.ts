// useCalendarDayQuery — TanStack Query hook para GET /calendars/{id}/days/{date}.
//
// Envuelve `getCalendarDay` del contrato calendar-day. El container pasa el calendarId + la
// fecha local del día seleccionado; alimenta el sidebar de detalle (sesiones, KPIs, zonas,
// estado de forma, resumen de semana). `enabled` evita disparar hasta tener calendarId+fecha.

import { useQuery } from '@tanstack/react-query';

import { type CalendarDayRequest, getCalendarDay } from '../contracts/calendar-day.contract';

export function useCalendarDayQuery(params: CalendarDayRequest, enabled = true) {
  return useQuery({
    queryKey: ['planning', 'calendar', 'day', params],
    queryFn: () => getCalendarDay(params),
    enabled: enabled && params.calendarId.length > 0 && params.date.length > 0,
    staleTime: 60 * 1000,
  });
}
