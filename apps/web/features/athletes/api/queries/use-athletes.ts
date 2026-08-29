// Lecturas del roster con react-query. Una query por endpoint del contrato.

'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  type AthleteInvitationDraftInput,
  sendAthleteInvitation,
} from '../contracts/athlete-invitations.contract';
import {
  type AthleteDetail,
  type AthleteGroupDetail,
  type AthleteGroupUpdate,
  type AthleteGroupsResponse,
  type AthleteListResponse,
  type AthleteRequestsResponse,
  type RequestDecision,
  crearGrupo,
  decideAthleteRequest,
  getAthleteDetail,
  getAthleteGroupDetail,
  getAthleteGroups,
  getAthleteRequests,
  getAthletes,
  updateAthleteGroup,
} from '../contracts/athletes.contract';

/** Raíz de claves: invalida roster, grupos y solicitudes de un golpe. */
export const ATHLETES_QUERY_KEY = ['athletes'] as const;

/** El roster cambia cuando el entrenador actúa, no solo por mirar: 60 s basta. */
const ROSTER_STALE_TIME = 60 * 1000;

export function useAthletesQuery() {
  return useQuery<AthleteListResponse>({
    queryKey: [...ATHLETES_QUERY_KEY, 'list'],
    queryFn: getAthletes,
    staleTime: ROSTER_STALE_TIME,
  });
}

/**
 * Detalle del atleta seleccionado. `enabled` a false sin selección: la pantalla abre
 * sin nadie elegido y no queremos una petición a `athletes/undefined`.
 */
export function useAthleteDetailQuery(athleteId: string | null) {
  return useQuery<AthleteDetail>({
    queryKey: [...ATHLETES_QUERY_KEY, 'detail', athleteId],
    queryFn: () => getAthleteDetail(athleteId as string),
    enabled: Boolean(athleteId),
    staleTime: ROSTER_STALE_TIME,
  });
}

/**
 * Crear un grupo.
 *
 * Invalida la LISTA, no la parchea: el servidor decide el `id`, el `memberCount` y la
 * fecha de actividad, y meter a mano en la cache el objeto que devuelve es la forma rapida
 * de que la lista diga una cosa y el detalle otra en cuanto algo cambie por detras.
 */
export function useCrearGrupoMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: crearGrupo,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [...ATHLETES_QUERY_KEY, 'groups'],
      });
    },
  });
}

export function useAthleteGroupsQuery() {
  return useQuery<AthleteGroupsResponse>({
    queryKey: [...ATHLETES_QUERY_KEY, 'groups'],
    queryFn: getAthleteGroups,
    staleTime: ROSTER_STALE_TIME,
  });
}

/** Detalle de un grupo. Sin id no se pide nada. */
export function useAthleteGroupDetailQuery(groupId: string | null) {
  return useQuery<AthleteGroupDetail>({
    queryKey: [...ATHLETES_QUERY_KEY, 'group', groupId],
    queryFn: () => getAthleteGroupDetail(groupId as string),
    enabled: Boolean(groupId),
    staleTime: ROSTER_STALE_TIME,
  });
}

export function useAthleteRequestsQuery() {
  return useQuery<AthleteRequestsResponse>({
    queryKey: [...ATHLETES_QUERY_KEY, 'requests'],
    queryFn: getAthleteRequests,
    staleTime: ROSTER_STALE_TIME,
  });
}

/**
 * Invitar a un deportista. Al resolverse invalida TODO el namespace: la invitación aparece
 * en "Invitaciones enviadas" y el contador de la sub-navegación sube, así que refrescar
 * sólo una de las dos listas dejaría a la otra mintiendo.
 */
export function useSendAthleteInvitationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (draft: AthleteInvitationDraftInput) => sendAthleteInvitation(draft),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ATHLETES_QUERY_KEY });
    },
  });
}

/**
 * Ajustes del grupo (`PATCH athletes/groups/{id}`).
 *
 * Escribe la respuesta DIRECTAMENTE en la caché del detalle además de invalidar: el
 * servidor ya ha devuelto el grupo entero y actualizado, así que esperar a que llegue el
 * refetch sólo produce un parpadeo en el que la cabecera enseña el nombre viejo. La
 * invalidación de la raíz sigue porque la REJILLA de grupos también lo enseña.
 */
export function useUpdateAthleteGroupMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ groupId, patch }: { groupId: string; patch: AthleteGroupUpdate }) =>
      updateAthleteGroup(groupId, patch),
    onSuccess: (group) => {
      queryClient.setQueryData([...ATHLETES_QUERY_KEY, 'group', group.id], group);
      void queryClient.invalidateQueries({ queryKey: ATHLETES_QUERY_KEY });
    },
  });
}

/**
 * Aceptar o rechazar una solicitud. Al resolverse invalida TODO el namespace: aceptar
 * suma un atleta al roster y baja el contador de la sub-navegación, así que refrescar
 * solo la lista de solicitudes dejaría los otros dos números mintiendo.
 */
export function useDecideAthleteRequestMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ requestId, decision }: { requestId: string; decision: RequestDecision }) =>
      decideAthleteRequest(requestId, decision),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ATHLETES_QUERY_KEY });
    },
  });
}
