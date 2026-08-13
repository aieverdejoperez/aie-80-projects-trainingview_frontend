'use client';

// Sugerencias del campo "Correo o usuario" del diálogo de invitar.
//
// AQUÍ SE RESUELVE LA "ANSIEDAD DE RED" DEL BUSCADOR, que son tres problemas distintos y
// se arreglan en tres sitios distintos:
//
// 1. NO PREGUNTAR EN CADA TECLA → el término llega ya retrasado (`useDebounce` en el
//    diálogo, 220 ms). Aquí sólo entra el valor estabilizado.
// 2. NO PREGUNTAR POR NADA → `enabled` corta por debajo de `MIN_QUERY_LENGTH`. Con una
//    letra el servidor devolvería 400 y la pantalla enseñaría un error por escribir.
// 3. QUE UNA RESPUESTA TARDÍA NO PISE A UNA MÁS NUEVA — el fallo clásico: escribes
//    "luc", "luci", "lucia" y te quedas con los resultados de "luc" porque tardó más.
//    NO se arregla con un contador de peticiones: se arregla porque **el término forma
//    parte de la clave de caché**. Cada término es una consulta distinta y react-query
//    sólo devuelve la del término que se está pidiendo AHORA; la respuesta de "luc" se
//    guarda en la entrada de "luc", que ya nadie está mirando. Además se pasa el
//    `signal`, así que la petición vieja se aborta en vuelo y ni siquiera vuelve.
//
// `placeholderData: keepPreviousData` deja los resultados anteriores en pantalla
// mientras llega el término nuevo. Sin esto, la lista parpadea a "sin resultados" entre
// letra y letra y el desplegable salta de tamaño debajo del cursor.

import { keepPreviousData, useQuery } from '@tanstack/react-query';

import {
  DEFAULT_CANDIDATE_RESULTS,
  type InviteCandidatesResponse,
  MIN_QUERY_LENGTH,
  getInviteCandidates,
} from '../contracts/athlete-invite-candidates.contract';

export const INVITE_CANDIDATES_QUERY_KEY = ['athletes', 'invite-candidates'] as const;

/**
 * ¿Merece la pena preguntar por este término? Se exporta porque el diálogo necesita la
 * MISMA respuesta para saber si enseñar "sigue escribiendo" o el desplegable: dos reglas
 * separadas acabarían diciendo cosas distintas.
 */
export function isSearchableQuery(term: string): boolean {
  return term.trim().length >= MIN_QUERY_LENGTH;
}

/**
 * Un término ya estabilizado → personas invitables.
 *
 * `staleTime` alto (5 min) a propósito: dentro de una misma sesión de escritura se vuelve
 * mucho sobre los mismos prefijos (borras una letra, la vuelves a escribir) y repetir la
 * petición no aporta nada. `gcTime` corto: son datos de personas, no conviene que se
 * queden en memoria más de lo necesario.
 */
export function useInviteCandidatesQuery(term: string, enabled = true) {
  const q = term.trim();
  return useQuery<InviteCandidatesResponse>({
    queryKey: [...INVITE_CANDIDATES_QUERY_KEY, q],
    queryFn: ({ signal }) => getInviteCandidates({ q, limit: DEFAULT_CANDIDATE_RESULTS, signal }),
    enabled: enabled && isSearchableQuery(q),
    placeholderData: keepPreviousData,
    staleTime: 5 * 60 * 1000,
    gcTime: 60 * 1000,
    // Un buscador que reintenta solo tarda el doble en decir "no hay nadie". Si falla,
    // falla: el usuario reintenta escribiendo, que es gratis.
    retry: false,
  });
}
