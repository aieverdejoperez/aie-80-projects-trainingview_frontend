// planning/sessions — TanStack Query hooks (sesiones de entrenamiento).
//
// Queries: listado + detalle. Mutaciones: alta (POST) y guardado parcial (PATCH).
// Envuelven las funciones tipadas del contrato sessions. El alta y el guardado
// invalidan el listado aquí (es cache, no side effect de pantalla); la navegación
// y el tracking siguen viviendo en el container vía onSuccess/onError.

'use client';

import { apiClient } from '@/lib/api/client';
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

export function useSessionsQuery(
  params?: ListSessionsParams,
  options: UseSessionsQueryOptions = {},
) {
  return useQuery<ListSessionsResponse>({
    queryKey: sessionsListKey(params),
    queryFn: () => listSessions(params),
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
      options.onSuccess?.(id);
    },
    onError: options.onError,
  });
}
