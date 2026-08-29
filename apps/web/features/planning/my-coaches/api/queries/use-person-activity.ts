'use client';

// Hook TanStack Query de «QUÉ HA HECHO ESTA PERSONA SOBRE MÍ».
//
// Va aparte de `use-my-coaches.ts` porque no se pide con la lista: la lista se pinta
// entera y esto sólo cuando alguien abre una ficha. Traerlo con el resto obligaría a
// pedir el registro de las cinco personas para enseñar el de una.
//
// NO SE INVALIDA CON LAS MUTACIONES DE LA PANTALLA a propósito. Retirar un permiso o
// terminar una relación no reescribe la historia: lo que esa persona miró el martes lo
// miró, y borrarlo de la vista sería justo la mentira que este registro viene a evitar.

import { useQuery } from '@tanstack/react-query';

import {
  type PersonActivityResponse,
  getPersonActivity,
} from '../contracts/person-activity.contract';

/**
 * Lo que cabe en una ficha sin convertirla en una auditoría. La pregunta que trae aquí
 * al usuario es «¿qué ha tocado últimamente?»; para el rastro completo de un ámbito
 * sensible está `GET access/grants/{id}/audit`, que es otra pantalla y otra pregunta.
 */
export const PERSON_ACTIVITY_LIMIT = 20;

export const PERSON_ACTIVITY_QUERY_KEY = ['planning', 'people', 'activity'] as const;

/**
 * `personId` puede ser `null` —nadie ha abierto ninguna ficha— y entonces la query ni
 * se lanza (`enabled`). Sin eso, cerrar el panel dispararía una petición a
 * `people/null/activity` cada vez que se monta el contenedor.
 *
 * ⚠️ El id que viaja hoy es el de la RELACIÓN (`Coach.id`), no el de la persona: no
 * existe todavía un `personId` compartido entre features (ver el §6.A del análisis).
 * El mock está tecleado por ese mismo id, así que el día que llegue `Coach.personId`
 * sólo cambia lo que el contenedor pasa aquí.
 */
export function usePersonActivityQuery(
  personId: string | null,
  options: { seasonId?: string; limit?: number } = {},
) {
  const { seasonId, limit = PERSON_ACTIVITY_LIMIT } = options;
  return useQuery<PersonActivityResponse>({
    queryKey: [...PERSON_ACTIVITY_QUERY_KEY, personId, seasonId ?? null, limit],
    queryFn: () => getPersonActivity(personId as string, { seasonId, limit }),
    enabled: personId !== null,
    staleTime: 60 * 1000,
  });
}
