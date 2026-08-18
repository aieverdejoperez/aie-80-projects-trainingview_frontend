'use client';

// Hooks TanStack Query de planning/my-coaches.
//
// Envuelven las funciones tipadas del contrato my-coaches. El container los consume;
// el view nunca los toca (B8).
//
// Todas las mutaciones invalidan la MISMA clave y no escriben la caché a mano: la
// respuesta del servidor manda. Aceptar una solicitud, por ejemplo, cambia dos listas
// a la vez (se va de `requests`, entra en `coaches`) y reconstruir eso en el cliente
// es la vía rápida a que la pantalla se contradiga con el backend.

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  type AddCoachGrantRequest,
  type Coach,
  type CoachAccess,
  type CoachRequestDecision,
  type InviteCoachRequest,
  type MyCoachesResponse,
  addCoachGrant,
  decideCoachRequest,
  endCoachRelationship,
  getMyCoaches,
  inviteCoach,
  removeCoachGrant,
  resendCoachInvite,
  updateCoachAccess,
} from '../contracts/my-coaches.contract';

export const MY_COACHES_QUERY_KEY = ['planning', 'my-coaches'] as const;

export function useMyCoachesQuery() {
  return useQuery<MyCoachesResponse>({
    queryKey: MY_COACHES_QUERY_KEY,
    queryFn: getMyCoaches,
    staleTime: 60 * 1000,
  });
}

/** Invalida la lista tras cualquier mutación. */
function useInvalidateMyCoaches() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: MY_COACHES_QUERY_KEY });
}

export function useInviteCoachMutation() {
  const invalidate = useInvalidateMyCoaches();
  return useMutation<Coach, Error, InviteCoachRequest>({
    mutationFn: inviteCoach,
    onSuccess: invalidate,
  });
}

export function useResendCoachInviteMutation() {
  const invalidate = useInvalidateMyCoaches();
  return useMutation({
    mutationFn: (coachId: string) => resendCoachInvite(coachId),
    onSuccess: invalidate,
  });
}

export function useDecideCoachRequestMutation() {
  const invalidate = useInvalidateMyCoaches();
  return useMutation({
    mutationFn: ({ requestId, decision }: { requestId: string; decision: CoachRequestDecision }) =>
      decideCoachRequest(requestId, decision),
    onSuccess: invalidate,
  });
}

export function useUpdateCoachAccessMutation() {
  const invalidate = useInvalidateMyCoaches();
  return useMutation({
    // `grantId` es obligatorio: es lo que dice SOBRE QUÉ se cambia el permiso. Sin él
    // esta mutación sólo sabía pedir «quítale el plan», sin decir el plan de qué.
    mutationFn: ({
      coachId,
      grantId,
      access,
    }: { coachId: string; grantId: string; access: CoachAccess }) =>
      updateCoachAccess(coachId, grantId, access),
    onSuccess: invalidate,
  });
}

/** Dar acceso a OTRA temporada (o a todo el entrenamiento) a alguien que ya está. */
export function useAddCoachGrantMutation() {
  const invalidate = useInvalidateMyCoaches();
  return useMutation({
    mutationFn: ({ coachId, body }: { coachId: string; body: AddCoachGrantRequest }) =>
      addCoachGrant(coachId, body),
    onSuccess: invalidate,
  });
}

/** Sacarlo de UNA temporada sin terminar la relación. */
export function useRemoveCoachGrantMutation() {
  const invalidate = useInvalidateMyCoaches();
  return useMutation({
    mutationFn: ({ coachId, grantId }: { coachId: string; grantId: string }) =>
      removeCoachGrant(coachId, grantId),
    onSuccess: invalidate,
  });
}

export function useEndCoachRelationshipMutation() {
  const invalidate = useInvalidateMyCoaches();
  return useMutation({
    mutationFn: (coachId: string) => endCoachRelationship(coachId),
    onSuccess: invalidate,
  });
}
