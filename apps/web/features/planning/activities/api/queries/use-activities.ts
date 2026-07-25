// planning/activities — TanStack Query hooks (catálogo, configurar, programar).
//
// Query: catálogo de actividades planificables. Mutaciones: configurar (POST
// /activities) y programar (POST /activities/{id}/schedule). Envuelven las
// funciones tipadas del contrato activities. Los side effects viven en el
// container vía onSuccess/onError.

'use client';

import { useMutation, useQuery } from '@tanstack/react-query';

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
