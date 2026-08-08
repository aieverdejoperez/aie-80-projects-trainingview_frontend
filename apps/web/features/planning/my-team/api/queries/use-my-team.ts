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

export const MY_TEAM_QUERY_KEY = ['planning', 'my-team'] as const;

export function useMyTeamQuery() {
  return useQuery<MyTeamResponse>({
    queryKey: MY_TEAM_QUERY_KEY,
    queryFn: getMyTeam,
    staleTime: 60 * 1000,
  });
}

/** Invalida el roster tras cualquier mutación. */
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
