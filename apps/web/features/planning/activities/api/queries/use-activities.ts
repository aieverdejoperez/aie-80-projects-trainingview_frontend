// planning/activities — TanStack Query hooks (catálogo, alta, programar, resultado).
//
// Queries: catálogo de actividades planificables. Las disciplinas del catálogo
// deportivo ya NO viven aquí: son dato de referencia transversal y su hook es
// `useSportDisciplinesQuery` de `@/shared/sports-catalog`.
// Mutaciones: alta planificada (POST /activities, R12
// alta-actividad), programar (POST /activities/{id}/schedule) y resultado de
// actividad (POST/DELETE /activities/{activityId}/result, R12/TV-863). Envuelven
// las funciones tipadas del contrato. Los side effects viven en el container vía
// onSuccess/onError.

'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { ProgrammingEvent } from '../../../programming/api/contracts/programming-view.contract';
import {
  type ActivitiesCatalogResponse,
  type CreateActivityRequest,
  type ScheduleActivityRequest,
  type ScheduleActivityResponse,
  createActivityRequest,
  deleteActivityRequest,
  getActivitiesCatalog,
  scheduleActivityRequest,
} from '../contracts/activities.contract';

import {
  type ActivityResultView,
  type RecordActivityResultRequest,
  recordActivityResultRequest,
  removeActivityResultRequest,
} from '../contracts/activity-result.contract';

/**
 * Prefijo de la query del calendario (useCalendarViewQuery usa
 * ['planning', 'calendar', params]). Registrar o retirar un resultado cambia el
 * estado derivado (completed ↔ planned) que viaja en esa proyección, así que se
 * invalida entera. Mismo precedente que use-activity-visibility.ts.
 */
export const CALENDAR_QUERY_KEY = ['planning', 'calendar'] as const;

export function useActivitiesCatalogQuery() {
  return useQuery<ActivitiesCatalogResponse>({
    queryKey: ['planning', 'activities', 'catalog'],
    queryFn: getActivitiesCatalog,
    staleTime: 60 * 1000,
  });
}

export interface UseCreateActivityMutationOptions {
  onSuccess?: (data: ProgrammingEvent) => void;
  onError?: (error: unknown) => void;
}

/**
 * Vistas que quedan obsoletas en cuanto se da de alta una actividad: la rejilla del
 * calendario, el detalle del día y la lista de sesiones. La invalidación vive AQUÍ y no
 * en quien abre el modal: la mutación es la dueña de su efecto sobre la caché, y así
 * cualquier pantalla que dé de alta una actividad la refresca igual sin repetir la
 * lista de claves (ni necesitar un QueryClient propio en la capa de composición).
 */
const CREATE_ACTIVITY_INVALIDATED_KEYS = [
  CALENDAR_QUERY_KEY,
  ['planning', 'programming'],
  ['planning', 'day'],
  ['planning', 'sessions'],
] as const;

/**
 * Alta de la actividad planificada (POST /activities, R12 alta-actividad).
 * Sustituye al retirado useConfigureActivityMutation (ConfigureActivity murió en
 * la refactor CQRS). El 201 es la MISMA ProgrammingEventHeader que /calendar, así
 * que se invalidan las queries de planning para que el evento aparezca sin recarga.
 */
export function useCreateActivityMutation(options: UseCreateActivityMutationOptions = {}) {
  const queryClient = useQueryClient();
  return useMutation<ProgrammingEvent, unknown, CreateActivityRequest>({
    mutationFn: (input) => createActivityRequest(input),
    onSuccess: (data) => {
      for (const queryKey of CREATE_ACTIVITY_INVALIDATED_KEYS) {
        void queryClient.invalidateQueries({ queryKey });
      }
      options.onSuccess?.(data);
    },
    onError: options.onError,
  });
}

export interface UseDeleteActivityMutationOptions {
  onSuccess?: () => void;
  onError?: (error: unknown) => void;
}

export function useDeleteActivityMutation(options: UseDeleteActivityMutationOptions = {}) {
  const queryClient = useQueryClient();
  return useMutation<void, unknown, string>({
    mutationFn: (activityId) => deleteActivityRequest(activityId),
    onSuccess: () => {
      for (const queryKey of CREATE_ACTIVITY_INVALIDATED_KEYS) {
        void queryClient.invalidateQueries({ queryKey });
      }
      options.onSuccess?.();
    },
    onError: options.onError,
  });
}

export interface UseScheduleActivityMutationOptions {
  onSuccess?: (data: ScheduleActivityResponse) => void;
  onError?: (error: unknown) => void;
}

export function useScheduleActivityMutation(options: UseScheduleActivityMutationOptions = {}) {
  return useMutation<
    ScheduleActivityResponse,
    unknown,
    { activityId: string; body: ScheduleActivityRequest }
  >({
    mutationFn: ({ activityId, body }) => scheduleActivityRequest(activityId, body),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}

export interface UseRecordActivityResultMutationOptions {
  onSuccess?: (data: ActivityResultView) => void;
  onError?: (error: unknown) => void;
}

/**
 * Registra la ejecución de una actividad (POST /activities/{activityId}/result).
 * `body` opcional: sin métricas significa "la hice". 409 result_already_exists si
 * la actividad ya tiene resultado. Invalida la query del calendario para que
 * `completed` derivado aparezca en la siguiente lectura.
 */
export function useRecordActivityResultMutation(
  options: UseRecordActivityResultMutationOptions = {},
) {
  const queryClient = useQueryClient();
  return useMutation<
    ActivityResultView,
    unknown,
    { activityId: string; body?: RecordActivityResultRequest }
  >({
    mutationFn: ({ activityId, body }) => recordActivityResultRequest(activityId, body ?? {}),
    onSuccess: (data) => {
      void queryClient.invalidateQueries({ queryKey: CALENDAR_QUERY_KEY });
      void queryClient.invalidateQueries({
        queryKey: ['planning', 'programming'],
      });
      options.onSuccess?.(data);
    },
    onError: options.onError,
  });
}

export interface UseRemoveActivityResultMutationOptions {
  onSuccess?: () => void;
  onError?: (error: unknown) => void;
}

/**
 * Retira un resultado registrado por error (DELETE /activities/{activityId}/result).
 * 404 result_not_found si la actividad no tiene resultado. Invalida la query del
 * calendario: la actividad vuelve a `planned` derivado en la siguiente lectura.
 */
export function useRemoveActivityResultMutation(
  options: UseRemoveActivityResultMutationOptions = {},
) {
  const queryClient = useQueryClient();
  return useMutation<void, unknown, { activityId: string }>({
    mutationFn: ({ activityId }) => removeActivityResultRequest(activityId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: CALENDAR_QUERY_KEY });
      void queryClient.invalidateQueries({
        queryKey: ['planning', 'programming'],
      });
      options.onSuccess?.();
    },
    onError: options.onError,
  });
}
