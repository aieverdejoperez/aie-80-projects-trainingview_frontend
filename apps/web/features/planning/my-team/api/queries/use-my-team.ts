'use client';

// Hooks TanStack Query de planning/my-team.
//
// Envuelven las funciones tipadas del contrato my-team. El container los consume; el
// view nunca los toca (B8).
//
// Todas las mutaciones invalidan la MISMA clave en vez de escribir la caché a mano: la
// respuesta del servidor manda. Ojo, esta clave la comparte la cabecera del editor de
// sesión, que saca de aquí el atleta al que se asigna la sesión — otra razón para no
// parchear el roster desde el cliente.

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  type InviteTeamMemberRequest,
  type MyTeamResponse,
  type TeamMember,
  type TeamPermission,
  getMyTeam,
  inviteTeamMember,
  removeTeamMember,
  resendTeamInvite,
  updateTeamMemberPermission,
} from '../contracts/my-team.contract';

/**
 * PREFIJO de la clave, no la clave entera. El roster se pide POR TEMPORADA —lo que le
 * toca a alguien en la de triatlón no es lo que le toca en la de fuerza—, así que la
 * temporada forma parte de la identidad de la caché: sin ella, entrar en la segunda
 * temporada serviría el trabajo pendiente de la primera hasta que caducara el
 * `staleTime`. Invalidar por el prefijo alcanza a todas.
 */
export const MY_TEAM_QUERY_KEY = ['planning', 'my-team'] as const;

/** Clave del roster de UNA temporada. `''` = sin temporada (ver `getMyTeam`). */
export function myTeamQueryKey(seasonSlug = '') {
  return [...MY_TEAM_QUERY_KEY, seasonSlug] as const;
}

export function useMyTeamQuery(seasonSlug = '') {
  return useQuery<MyTeamResponse>({
    queryKey: myTeamQueryKey(seasonSlug),
    queryFn: () => getMyTeam(seasonSlug || undefined),
    staleTime: 60 * 1000,
  });
}

/** Invalida el roster de TODAS las temporadas tras cualquier mutación. */
function useInvalidateMyTeam() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: MY_TEAM_QUERY_KEY });
}

export function useInviteTeamMemberMutation() {
  const invalidate = useInvalidateMyTeam();
  return useMutation<TeamMember, Error, InviteTeamMemberRequest>({
    mutationFn: inviteTeamMember,
    onSuccess: invalidate,
  });
}

export function useResendTeamInviteMutation() {
  const invalidate = useInvalidateMyTeam();
  return useMutation({
    mutationFn: (memberId: string) => resendTeamInvite(memberId),
    onSuccess: invalidate,
  });
}

export function useUpdateTeamPermissionMutation() {
  const invalidate = useInvalidateMyTeam();
  return useMutation({
    mutationFn: ({ memberId, permission }: { memberId: string; permission: TeamPermission }) =>
      updateTeamMemberPermission(memberId, permission),
    onSuccess: invalidate,
  });
}

export function useRemoveTeamMemberMutation() {
  const invalidate = useInvalidateMyTeam();
  return useMutation({
    mutationFn: (memberId: string) => removeTeamMember(memberId),
    onSuccess: invalidate,
  });
}
