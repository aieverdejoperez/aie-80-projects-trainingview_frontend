// planning/sessions — TanStack Query hooks (sesiones de entrenamiento).
//
// Queries: listado + detalle. Mutaciones: alta (POST) y guardado parcial (PATCH).
// Envuelven las funciones tipadas del contrato sessions. El alta y el guardado
// invalidan el listado aquí (es cache, no side effect de pantalla); la navegación
// y el tracking siguen viviendo en el container vía onSuccess/onError.

'use client';

import { apiClient } from '@/lib/api/client';
import { useSubject } from '@/lib/coaching/use-subject';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  type CreateSessionRequest,
  type ListSessionsParams,
  type ListSessionsResponse,
  type TrainingSession,
  type UpdateSessionRequest,
  createSession,
  getSession,
  listSessions,
  updateSession,
} from '../contracts/sessions.contract';

const SESSIONS_KEY = ['planning', 'sessions'] as const;
export const sessionsListKey = (params?: ListSessionsParams) =>
  [...SESSIONS_KEY, 'list', params ?? {}] as const;
export const sessionDetailKey = (id: string) => [...SESSIONS_KEY, 'detail', id] as const;

export interface UseSessionsQueryOptions {
  /** Desactiva la query mientras el filtro no esté resuelto (p. ej. slug→seasonId). */
  enabled?: boolean;
}

/**
 * Listado de sesiones DEL SUJETO que la URL indique (`lib/coaching/subject.ts`).
 *
 * El sujeto se lee AQUÍ y no se exige a cada llamante porque es contexto de pantalla,
 * no un argumento de la consulta: vive en la URL, lo escribe el carril de roster y lo
 * leen todas las pantallas de temporada. Pedir que cada sitio lo pase a mano garantiza
 * que uno se olvide — y olvidarse no da un error, da la lista de sesiones del
 * entrenador presentada como si fuera la del atleta seleccionado.
 *
 * Quien necesite fijar el sujeto (un listado que no dependa de la URL) lo pasa en
 * `params.subject` y esa elección manda. Sin sujeto en la URL = `self` = exactamente
 * la misma petición y el mismo comportamiento de siempre.
 */
export function useSessionsQuery(
  params?: ListSessionsParams,
  options: UseSessionsQueryOptions = {},
) {
  const urlSubject = useSubject();
  // El sujeto entra en `params` y por tanto en la queryKey: sin él, cambiar de atleta
  // devolvería la caché del anterior sin una sola petición de red que lo delatara.
  const effectiveParams: ListSessionsParams = {
    ...params,
    subject: params?.subject ?? urlSubject,
  };

  return useQuery<ListSessionsResponse>({
    queryKey: sessionsListKey(effectiveParams),
    queryFn: () => listSessions(effectiveParams),
    staleTime: 30 * 1000,
    enabled: options.enabled ?? true,
  });
}

export function useSessionQuery(id: string) {
  return useQuery<TrainingSession>({
    queryKey: sessionDetailKey(id),
    queryFn: () => getSession(id),
    staleTime: 30 * 1000,
    enabled: Boolean(id),
  });
}

export interface UseCreateSessionMutationOptions {
  onSuccess?: (data: TrainingSession) => void;
  onError?: (error: unknown) => void;
}

/**
 * POST training-sessions → 201 con el recurso ENTERO. De aquí sale el id real con
 * el que se abre el editor: sin esta mutación el editor nunca tiene sesión.
 */
export function useCreateSessionMutation(options: UseCreateSessionMutationOptions = {}) {
  const queryClient = useQueryClient();
  return useMutation<TrainingSession, unknown, CreateSessionRequest>({
    mutationFn: (body) => createSession(body),
    onSuccess: (data) => {
      queryClient.setQueryData(sessionDetailKey(data.id), data);
      void queryClient.invalidateQueries({
        queryKey: SESSIONS_KEY,
      });
      void queryClient.invalidateQueries({
        queryKey: ['session-detail', data.id],
      });
      void queryClient.invalidateQueries({
        queryKey: ['planning', 'calendar'],
      });
      void queryClient.invalidateQueries({
        queryKey: ['planning', 'day'],
      });
      options.onSuccess?.(data);
    },
    onError: options.onError,
  });
}

export interface UseUpdateSessionMutationOptions {
  onSuccess?: (data: TrainingSession) => void;
  onError?: (error: unknown) => void;
}

/** PATCH training-sessions/{id} → responde el recurso ENTERO, no un delta. */
export function useUpdateSessionMutation(options: UseUpdateSessionMutationOptions = {}) {
  const queryClient = useQueryClient();
  return useMutation<TrainingSession, unknown, { id: string; body: UpdateSessionRequest }>({
    mutationFn: ({ id, body }) => updateSession(id, body),
    onSuccess: (data) => {
      queryClient.setQueryData(sessionDetailKey(data.id), data);
      void queryClient.invalidateQueries({
        queryKey: SESSIONS_KEY,
      });
      void queryClient.invalidateQueries({
        queryKey: ['session-detail', data.id],
      });
      void queryClient.invalidateQueries({
        queryKey: ['planning', 'calendar'],
      });
      void queryClient.invalidateQueries({
        queryKey: ['planning', 'day'],
      });
      options.onSuccess?.(data);
    },
    onError: options.onError,
  });
}

export interface UseDeleteSessionMutationOptions {
  onSuccess?: (id: string) => void;
  onError?: (error: unknown) => void;
}

/** DELETE training-sessions/{id} → borrado de sesión. */
export function useDeleteSessionMutation(options: UseDeleteSessionMutationOptions = {}) {
  const queryClient = useQueryClient();
  return useMutation<void, unknown, string>({
    mutationFn: async (id: string) => {
      // Sin `.json()`: un DELETE responde 204 sin cuerpo y parsearlo reventaba, que es
      // por lo que había un `.catch(() => {})` — y ese catch se tragaba TAMBIÉN los 404 y
      // 409 reales, así que un borrado fallido llegaba a la UI como si hubiera ido bien.
      await apiClient.delete(`training-sessions/${id}`);
    },
    onSuccess: (_, id) => {
      void queryClient.invalidateQueries({
        queryKey: SESSIONS_KEY,
      });
      void queryClient.invalidateQueries({
        queryKey: ['session-detail', id],
      });
      void queryClient.invalidateQueries({
        queryKey: ['planning', 'calendar'],
      });
      void queryClient.invalidateQueries({
        queryKey: ['planning', 'day'],
      });
      options.onSuccess?.(id);
    },
    onError: options.onError,
  });
}
