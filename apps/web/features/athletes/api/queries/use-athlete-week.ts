// Lectura de la semana del sujeto seleccionado (atleta o grupo).
// Archivo propio para no tocar `use-athletes.ts`, que se está editando en paralelo.

'use client';

import { useQuery } from '@tanstack/react-query';

import {
  type AthleteWeek,
  type WeekSubjectKind,
  getAthleteWeek,
} from '../contracts/athlete-week.contract';

export const ATHLETE_WEEK_QUERY_KEY = ['athletes', 'week'] as const;

/**
 * Sin sujeto seleccionado no se pide nada: la pantalla abre con la columna izquierda vacía
 * de selección y no queremos una petición a `athletes/week?id=undefined`.
 */
export function useAthleteWeekQuery(
  kind: WeekSubjectKind | null,
  id: string | null,
  week: string | null,
  /** Grupo por el que se pide. Obligatorio con `kind: 'member'` (autoriza la lectura). */
  groupId?: string,
) {
  return useQuery<AthleteWeek>({
    // `groupId` entra en la clave: la misma persona vista desde dos grupos distintos son
    // dos lecturas distintas, y sin él la segunda se serviría de la caché de la primera.
    queryKey: [...ATHLETE_WEEK_QUERY_KEY, kind, id, week, groupId ?? null],
    queryFn: () =>
      getAthleteWeek({
        subject: kind as WeekSubjectKind,
        id: id as string,
        week: week ?? undefined,
        groupId,
      }),
    enabled: Boolean(kind && id),
    staleTime: 60 * 1000,
  });
}
