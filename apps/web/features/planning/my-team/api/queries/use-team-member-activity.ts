'use client';

// Hooks TanStack Query de «QUÉ HA HECHO ESTE MIEMBRO DEL EQUIPO».
//
// VA APARTE DEL ROSTER, y por dos razones distintas:
//
//  1. NO SE PIDE CON LA LISTA. El roster se pinta entero; el registro sólo cuando alguien
//     despliega a una persona. Traerlo con el roster obligaría a pedir la historia de
//     siete personas para enseñar la de una, en la carga inicial de la pantalla.
//  2. NO COMPARTE PREFIJO DE CLAVE CON `MY_TEAM_QUERY_KEY`, y eso es deliberado. Las
//     mutaciones de la pantalla invalidan `['planning','my-team']` ENTERO; si el registro
//     colgara de ahí, quitar a alguien del equipo o cambiarle el permiso borraría de la
//     vista lo que esa persona hizo. Retirar un permiso no reescribe la historia: lo que
//     tocó el martes lo tocó. Es el mismo criterio que `use-person-activity.ts` en R014.
//
// POR QUÉ `useQueries` Y NO UNA PETICIÓN POR PANTALLA
//
// Se pueden tener varios miembros abiertos a la vez —comparar a dos atletas es justo
// para lo que sirve esto—, así que el número de peticiones lo decide el usuario en
// tiempo de ejecución. `useQueries` es la única forma de pedir N cosas sin romper la
// regla de los hooks, y deja a cada panel su propio cargando / error / reintentar: que
// se caiga el registro de uno no puede vaciar el de los otros cuatro.

import { useQueries } from '@tanstack/react-query';

import {
  type TeamMemberActivityResponse,
  type TeamMemberChange,
  getTeamMemberActivity,
} from '../contracts/member-activity.contract';

/**
 * Lo que cabe en un desplegable sin convertirlo en una auditoría. La pregunta que se
 * contesta aquí es «¿qué ha tocado últimamente?», no «dame el rastro completo».
 */
export const TEAM_MEMBER_ACTIVITY_LIMIT = 20;

/** Prefijo PROPIO: ver arriba por qué no cuelga de `MY_TEAM_QUERY_KEY`. */
export const TEAM_MEMBER_ACTIVITY_QUERY_KEY = ['planning', 'team-member-activity'] as const;

/**
 * La temporada forma parte de la identidad de la caché: lo que alguien hizo en la
 * temporada de triatlón no es lo que hizo en la de fuerza.
 */
export function teamMemberActivityQueryKey(memberId: string, seasonSlug = '', limit = 0) {
  return [...TEAM_MEMBER_ACTIVITY_QUERY_KEY, memberId, seasonSlug, limit] as const;
}

/** Lo que necesita un panel para pintarse: el dato Y en qué estado está pedirlo. */
export interface TeamMemberActivityState {
  entries: TeamMemberChange[];
  hasMore: boolean;
  loading: boolean;
  error: boolean;
}

export interface TeamMemberActivityQueries {
  /** Sólo lleva a los miembros pedidos: quien no está desplegado no está aquí. */
  byMember: ReadonlyMap<string, TeamMemberActivityState>;
  /** Vuelve a pedir el registro de UNO. Lo usa el botón de reintentar de su panel. */
  retry: (memberId: string) => void;
}

/**
 * `memberIds` son los miembros DESPLEGADOS. Con la lista vacía no se lanza ni una
 * petición, que es lo que tiene que pasar al entrar en la pantalla.
 */
export function useTeamMemberActivityQueries(
  memberIds: readonly string[],
  seasonSlug = '',
): TeamMemberActivityQueries {
  const results = useQueries({
    queries: memberIds.map((memberId) => ({
      queryKey: teamMemberActivityQueryKey(memberId, seasonSlug, TEAM_MEMBER_ACTIVITY_LIMIT),
      queryFn: (): Promise<TeamMemberActivityResponse> =>
        getTeamMemberActivity(memberId, {
          seasonSlug: seasonSlug || undefined,
          limit: TEAM_MEMBER_ACTIVITY_LIMIT,
        }),
      staleTime: 60 * 1000,
    })),
  });

  const byMember = new Map<string, TeamMemberActivityState>();
  memberIds.forEach((memberId, index) => {
    const result = results[index];
    byMember.set(memberId, {
      entries: result?.data?.entries ?? [],
      hasMore: result?.data?.hasMore ?? false,
      loading: result?.isPending ?? true,
      error: result?.isError ?? false,
    });
  });

  return {
    byMember,
    retry: (memberId: string) => {
      const index = memberIds.indexOf(memberId);
      if (index >= 0) results[index]?.refetch();
    },
  };
}
