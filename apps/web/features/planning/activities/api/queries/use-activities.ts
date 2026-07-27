// planning/activities — TanStack Query hooks (catálogo, configurar, programar,
// resultado).
//
// Query: catálogo de actividades planificables. Mutaciones: configurar (POST
// /activities), programar (POST /activities/{id}/schedule) y resultado de
// actividad (POST/DELETE /activities/{activityId}/result, R12/TV-863). Envuelven
// las funciones tipadas del contrato. Los side effects viven en el container vía
// onSuccess/onError.

'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  type ActivitiesCatalogResponse,
  type ActivityView,
  type ConfigureActivityRequest,
  type ScheduleActivityRequest,
  type ScheduleActivityResponse,
  configureActivityRequest,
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

export interface UseConfigureActivityMutationOptions {
  onSuccess?: (data: ActivityView) => void;
  onError?: (error: unknown) => void;
}

export function useConfigureActivityMutation(options: UseConfigureActivityMutationOptions = {}) {
  return useMutation<ActivityView, unknown, ConfigureActivityRequest>({
    mutationFn: (input) => configureActivityRequest(input),
    onSuccess: options.onSuccess,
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
      options.onSuccess?.();
    },
    onError: options.onError,
  });
}
