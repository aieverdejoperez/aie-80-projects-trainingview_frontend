// useCalendarsQuery — TanStack Query hook para GET /calendars.
//
// Envuelve `getCalendars` del contrato calendars. Devuelve la lista de calendarios del
// usuario (multi-calendario). El container selecciona el default al cargar.

import { useQuery } from '@tanstack/react-query';

import { getCalendars } from '../contracts/calendars.contract';

export function useCalendarsQuery() {
  return useQuery({
    queryKey: ['planning', 'calendars'],
    queryFn: () => getCalendars(),
    staleTime: 5 * 60 * 1000,
  });
}
