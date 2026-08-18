'use client';

// Hooks TanStack Query de `invitations`.
//
// Envuelven las funciones tipadas del contrato. El container los consume; el view nunca los
// toca (B8).
//
// La clave NO lleva temporada, y es deliberado: una invitación LLEGA ANTES de que exista
// ninguna temporada compartida. Meter `seasonId` en la clave obligaría a estar dentro de
// una temporada para poder mirar la bandeja, que es justo el error que tienen hoy Personal
// y Teams —viven bajo `/season/[slug]/` y sus datos son globales—.

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  type InvitationDecision,
  type InvitationDecisionResult,
  type ReceivedInvitation,
  type ReceivedInvitationsResponse,
  acceptInvitationByToken,
  decideInvitation,
  getInvitationByToken,
  getReceivedInvitations,
} from '../contracts/received-invitations.contract';

export const RECEIVED_INVITATIONS_QUERY_KEY = ['invitations', 'received'] as const;

export function invitationByTokenQueryKey(token: string) {
  return ['invitations', 'by-token', token] as const;
}

export function useReceivedInvitationsQuery() {
  return useQuery<ReceivedInvitationsResponse>({
    queryKey: RECEIVED_INVITATIONS_QUERY_KEY,
    queryFn: getReceivedInvitations,
    staleTime: 60 * 1000,
  });
}

/**
 * Resuelve el enlace del correo. `retry: false` a propósito: los dos fallos que importan
 * —404 (token consumido o inexistente) y 410 (caducado)— son RESPUESTAS, no incidencias de
 * red, y reintentarlas tres veces sólo retrasa el mensaje que la persona necesita leer.
 */
export function useInvitationByTokenQuery(token: string) {
  return useQuery<ReceivedInvitation>({
    queryKey: invitationByTokenQueryKey(token),
    queryFn: () => getInvitationByToken(token),
    enabled: token.length > 0,
    retry: false,
    staleTime: 60 * 1000,
  });
}

export function useDecideInvitationMutation() {
  const queryClient = useQueryClient();
  return useMutation<
    InvitationDecisionResult,
    Error,
    { invitationId: string; decision: InvitationDecision }
  >({
    mutationFn: ({ invitationId, decision }) => decideInvitation(invitationId, decision),
    // Se invalida y NO se escribe la caché a mano: la respuesta del servidor manda. Aceptar
    // cambia dos cosas a la vez (la invitación se va, nace una relación) y reconstruir eso
    // en el cliente es la vía rápida a que la pantalla se contradiga con el backend.
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: RECEIVED_INVITATIONS_QUERY_KEY,
      }),
  });
}

export function useAcceptInvitationByTokenMutation(token: string) {
  const queryClient = useQueryClient();
  return useMutation<InvitationDecisionResult, Error, void>({
    mutationFn: () => acceptInvitationByToken(token),
    onSuccess: () => {
      // La bandeja también cambia: es la MISMA invitación vista desde la otra puerta.
      queryClient.invalidateQueries({
        queryKey: RECEIVED_INVITATIONS_QUERY_KEY,
      });
      queryClient.invalidateQueries({
        queryKey: invitationByTokenQueryKey(token),
      });
    },
  });
}
