// useCalendarViewQuery — TanStack Query hook para GET /activities/calendar.
//
// Envuelve `getCalendarView` del contrato calendar-view. El container pasa el rango UTC
// (fromUtc/toUtc) y, opcionalmente, los filtros server-side seasonId / planificationId /
// hasSessionPlan; el view nunca consume este hook directamente.
//
// La queryKey es `['planning','calendar', params]` — TRES elementos, con los params como
// objeto en la tercera posición. `applyOptimisticMove` (calendar-container) depende de esa
// forma para distinguir las cachés de LISTA de cualquier otra: no la cambies sin tocar el
// predicate de allí.
//
// EL SUJETO VA DENTRO DE `params`, y por tanto dentro de la clave. No es un detalle: si la
// clave no distinguiera a quién se está mirando, pulsar a otro atleta en el carril serviría
// la caché del anterior —datos de una persona bajo el nombre de otra— y encima sin ninguna
// petición de red que delatara el fallo. react-query compara las claves por VALOR, así que
// basta con que el sujeto viaje en el objeto de params.

import { useQuery } from '@tanstack/react-query';

import { type CalendarViewRequest, getCalendarView } from '../contracts/calendar-view.contract';

export function useCalendarViewQuery(params: CalendarViewRequest, enabled = true) {
  return useQuery({
    queryKey: ['planning', 'calendar', params],
    queryFn: () => getCalendarView(params),
    enabled: enabled && params.fromUtc.length > 0 && params.toUtc.length > 0,
    staleTime: 60 * 1000,
  });
}
