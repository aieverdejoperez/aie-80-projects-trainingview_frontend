'use client';

import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { getTrainingActivity, listTrainingActivities } from '../contracts/activity-read.contract';
import {
  getTrainingPlanification,
  listTrainingPlanifications,
} from '../contracts/planification-read.contract';
import { getTrainingSeason, listTrainingSeasons } from '../contracts/season-read.contract';
import type { TrainingListParams, TrainingReadScope } from '../contracts/training-scope.contract';

const PAGE_SIZE = 12;
export function shouldRetryTrainingQuery(failureCount: number, error: unknown): boolean {
  const candidate = error as { status?: number; response?: Response };
  const status = candidate.status ?? candidate.response?.status;
  if (status && [400, 401, 404, 409].includes(status)) return false;
  return failureCount < 2;
}

export function useTrainingSeasonsQuery(
  params: Omit<TrainingListParams, 'cursor'>,
  enabled = true,
) {
  return useInfiniteQuery({
    queryKey: ['training-explorer', 'season', params],
    queryFn: ({ pageParam }) =>
      listTrainingSeasons({ ...params, cursor: pageParam, limit: PAGE_SIZE }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.next_cursor ?? undefined,
    retry: shouldRetryTrainingQuery,
    enabled,
  });
}

export function useTrainingPlanificationsQuery(
  params: Omit<TrainingListParams, 'cursor'> & { seasonId?: string },
  enabled = true,
) {
  return useInfiniteQuery({
    queryKey: ['training-explorer', 'planification', params],
    queryFn: ({ pageParam }) =>
      listTrainingPlanifications({
        ...params,
        cursor: pageParam,
        limit: PAGE_SIZE,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.next_cursor ?? undefined,
    retry: shouldRetryTrainingQuery,
    enabled,
  });
}

export function useTrainingActivitiesQuery(
  params: Omit<TrainingListParams, 'cursor'> & {
    seasonId?: string;
    planificationId?: string;
  },
  enabled = true,
) {
  return useInfiniteQuery({
    queryKey: ['training-explorer', 'activity', params],
    queryFn: ({ pageParam }) =>
      listTrainingActivities({
        ...params,
        cursor: pageParam,
        limit: PAGE_SIZE,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.next_cursor ?? undefined,
    retry: shouldRetryTrainingQuery,
    enabled,
  });
}

export function useTrainingSeasonQuery(id: string, scope: TrainingReadScope) {
  return useQuery({
    queryKey: ['training-explorer', 'season', 'detail', id, scope],
    queryFn: () => getTrainingSeason(id, scope),
    retry: shouldRetryTrainingQuery,
    enabled: Boolean(id),
  });
}

export function useTrainingPlanificationQuery(id: string, scope: TrainingReadScope) {
  return useQuery({
    queryKey: ['training-explorer', 'planification', 'detail', id, scope],
    queryFn: () => getTrainingPlanification(id, scope),
    retry: shouldRetryTrainingQuery,
    enabled: Boolean(id),
  });
}

export function useTrainingActivityQuery(id: string, scope: TrainingReadScope) {
  return useQuery({
    queryKey: ['training-explorer', 'activity', 'detail', id, scope],
    queryFn: () => getTrainingActivity(id, scope),
    retry: shouldRetryTrainingQuery,
    enabled: Boolean(id),
  });
}
