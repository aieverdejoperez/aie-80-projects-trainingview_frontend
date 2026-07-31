// shared/sports-catalog — hooks de lectura del catálogo deportivo (react-query).
//
// Dato de REFERENCIA, no dato de usuario: el catálogo cambia cuando alguien lo edita
// en el back-office (o se recarga por CSV), no mientras el atleta usa la app. Por eso
// ambas queries llevan `staleTime` de 1 h y `refetchOnWindowFocus: false` — volver a
// la pestaña no debe disparar dos peticiones de catálogo por pantalla montada.
//
// Las claves de query cuelgan de `['sports-catalog', …]` para poder invalidar el
// catálogo entero de un golpe cuando exista una pantalla que lo edite.

'use client';

import { useQuery } from '@tanstack/react-query';

import {
  type SportsDisciplinesResponse,
  getSportsDisciplines,
} from './sports-disciplines.contract';
import { type CatalogExercisesResponse, getCatalogExercises } from './sports-exercises.contract';
import { type SportsResponse, getSports } from './sports.contract';

/** Raíz de las claves de query del catálogo: invalida deportes y disciplinas juntos. */
export const SPORTS_CATALOG_QUERY_KEY = ['sports-catalog'] as const;

/** 1 h: catálogo de referencia, no cambia durante una sesión de entrenamiento. */
const CATALOG_STALE_TIME = 60 * 60 * 1000;

/**
 * Las DOS preguntas que el catálogo responde, y que no son la misma:
 *
 * - `selectable` — "qué puedo ELEGIR ahora". Solo lo vigente. Es lo que quiere cualquier
 *   selector: alta de sesión, onboarding, board de temporada, editor de sesión.
 * - `historical` — "qué SIGNIFICA este evento de hace tres semanas". Incluye las bajas,
 *   marcadas con `isActive: false`. Lo necesita quien RESUELVE datos ya guardados:
 *   pictograma y color de una actividad cuya modalidad se retiró después.
 *
 * Va como parámetro OBLIGATORIO a propósito. Un default aquí sería un valor plausible
 * ocupando una decisión: quien monta una pantalla tiene que declarar si está ofreciendo
 * opciones o interpretando historia. Con default, la respuesta correcta la elige el
 * descuido — y así es como el histórico perdió su identidad (BE `070ce5a`).
 */
export type CatalogScope = 'selectable' | 'historical';

/**
 * Deportes del catálogo real (GET /sports-catalog/sports). Es la lista que deben
 * consumir todas las pantallas con selector de deporte, en lugar de las listas
 * escritas a mano que hoy no coinciden entre sí.
 *
 * El `scope` entra en la clave de query: los dos conjuntos conviven en caché sin
 * pisarse, y una pantalla que resuelve histórico no contamina al selector de otra.
 */
export function useSportsQuery(scope: CatalogScope) {
  return useQuery<SportsResponse>({
    queryKey: [...SPORTS_CATALOG_QUERY_KEY, 'sports', scope],
    queryFn: () => getSports(scope === 'historical'),
    staleTime: CATALOG_STALE_TIME,
    refetchOnWindowFocus: false,
  });
}

/**
 * Disciplinas (modalidades) del catálogo real (GET /sports-catalog/disciplines).
 * El mapeo del FE es SIEMPRE por `code`, nunca por GUID hardcodeado: el catálogo de
 * beta se cargó por CSV y los GUID no son predecibles.
 */
export function useSportDisciplinesQuery(scope: CatalogScope) {
  return useQuery<SportsDisciplinesResponse>({
    queryKey: [...SPORTS_CATALOG_QUERY_KEY, 'disciplines', scope],
    queryFn: () => getSportsDisciplines(scope === 'historical'),
    staleTime: CATALOG_STALE_TIME,
    refetchOnWindowFocus: false,
  });
}

export function useCatalogExercisesQuery() {
  return useQuery<CatalogExercisesResponse>({
    queryKey: [...SPORTS_CATALOG_QUERY_KEY, 'exercises'],
    queryFn: getCatalogExercises,
    staleTime: CATALOG_STALE_TIME,
    refetchOnWindowFocus: false,
  });
}
