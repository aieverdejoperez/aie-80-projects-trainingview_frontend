// planning/seasons — TanStack Query hooks (periodización / temporadas).
//
// Solo se exponen hooks para las funciones tipadas que el contrato YA define:
//   - getPlanningDetail  → usePlanningDetailQuery
//   - updatePlanning     → useUpdatePlanningMutation
//
// NOTA: planning-list.contract.ts y planning-create.contract.ts hoy exportan
// únicamente schemas/tipos Zod (PlanningListResponseSchema, PlanningCreateRequestSchema),
// SIN función de llamada tipada. Por eso no hay usePlanningListQuery ni
// useCreatePlanningMutation: no hay nada que envolver. Cuando el contrato añada
// `getPlanningList` / `createPlanning`, se añaden aquí siguiendo este mismo patrón.

'use client';

import { useMutation, useQuery } from '@tanstack/react-query';

import {
  type PlanningDetailResponse,
  type PlanningUpdateRequest,
  getPlanningDetail,
  updatePlanning,
} from '../contracts/planning-detail.contract';

export function usePlanningDetailQuery(id: string) {
  return useQuery<PlanningDetailResponse>({
    queryKey: ['planning', 'seasons', 'detail', id],
    queryFn: () => getPlanningDetail(id),
    staleTime: 30 * 1000,
    enabled: Boolean(id),
  });
}

export interface UseUpdatePlanningMutationOptions {
  onSuccess?: (data: PlanningDetailResponse) => void;
  onError?: (error: unknown) => void;
}

export function useUpdatePlanningMutation(options: UseUpdatePlanningMutationOptions = {}) {
  return useMutation<PlanningDetailResponse, unknown, { id: string; body: PlanningUpdateRequest }>({
    mutationFn: ({ id, body }) => updatePlanning(id, body),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}
