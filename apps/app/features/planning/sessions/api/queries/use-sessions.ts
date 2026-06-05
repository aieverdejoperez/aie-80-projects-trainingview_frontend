// planning/sessions — TanStack Query hooks (sesiones de entrenamiento).
//
// Queries: listado + detalle. Mutación: PATCH parcial. Envuelven las funciones
// tipadas del contrato sessions. Los side effects (invalidación de cache,
// navegación, tracking) viven en el container vía onSuccess/onError.

'use client';

import { useMutation, useQuery } from '@tanstack/react-query';

import {
  type ListSessionsParams,
  type ListSessionsResponse,
  type TrainingSession,
  type UpdateSessionRequest,
  getSession,
  listSessions,
  updateSession,
} from '../contracts/sessions.contract';

export function useSessionsQuery(params?: ListSessionsParams) {
  return useQuery<ListSessionsResponse>({
    queryKey: ['planning', 'sessions', 'list', params ?? {}],
    queryFn: () => listSessions(params),
    staleTime: 30 * 1000,
  });
}

export function useSessionQuery(id: string) {
  return useQuery<TrainingSession>({
    queryKey: ['planning', 'sessions', 'detail', id],
    queryFn: () => getSession(id),
    staleTime: 30 * 1000,
    enabled: Boolean(id),
  });
}

export interface UseUpdateSessionMutationOptions {
  onSuccess?: (data: TrainingSession) => void;
  onError?: (error: unknown) => void;
}

export function useUpdateSessionMutation(options: UseUpdateSessionMutationOptions = {}) {
  return useMutation<TrainingSession, unknown, { id: string; body: UpdateSessionRequest }>({
    mutationFn: ({ id, body }) => updateSession(id, body),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}
