// planning/seasons — TanStack Query hooks (periodización / temporadas).
//
// Hooks expuestos (uno por función tipada del contrato):
//   - getPlanningList     → usePlanningListQuery       (listado / board de coach)
//   - getPlanningDetail   → usePlanningDetailQuery     (detalle, otra fase)
//   - updatePlanning      → useUpdatePlanningMutation  (guarda el árbol, otra fase)
//   - deletePlanning      → useDeletePlanningMutation  (acción de fila)
//   - duplicatePlanning   → useDuplicatePlanningMutation (acción de fila)
//   - setPlanningStatus   → useSetPlanningStatusMutation (archivar/activar fila)
//
// NOTA: planning-create.contract.ts sigue siendo schema-only (sin fn de llamada);
// el alta de cabecera se cableará cuando el editor exponga createPlanning.

'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  type DeletePlanningResponse,
  type DuplicatePlanningResponse,
  type SetPlanningStatusRequest,
  type SetPlanningStatusResponse,
  deletePlanning,
  duplicatePlanning,
  setPlanningStatus,
} from '../contracts/planning-actions.contract';
import {
  type PlanningDetailResponse,
  type PlanningUpdateRequest,
  getPlanningDetail,
  updatePlanning,
} from '../contracts/planning-detail.contract';
import { type PlanningListResponse, getPlanningList } from '../contracts/planning-list.contract';

/** Query key raíz del listado de temporadas (para invalidar tras una acción). */
export const PLANNING_LIST_KEY = ['planning', 'seasons', 'list'] as const;

export function usePlanningListQuery() {
  return useQuery<PlanningListResponse>({
    queryKey: PLANNING_LIST_KEY,
    queryFn: getPlanningList,
    staleTime: 30 * 1000,
  });
}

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

// ─── Acciones de fila del listado (board de coach, F1b) ──────────────────────
// Cada mutación invalida el listado al terminar para refrescar la tabla. El
// `onError`/`onSuccess` lo cablea el container para feedback visible (regla §6.0.5).

export interface UseSeasonActionOptions {
  onSuccess?: () => void;
  onError?: (error: unknown) => void;
}

export function useDeletePlanningMutation(options: UseSeasonActionOptions = {}) {
  const queryClient = useQueryClient();
  return useMutation<DeletePlanningResponse, unknown, string>({
    mutationFn: (id) => deletePlanning(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: PLANNING_LIST_KEY });
      options.onSuccess?.();
    },
    onError: options.onError,
  });
}

export function useDuplicatePlanningMutation(options: UseSeasonActionOptions = {}) {
  const queryClient = useQueryClient();
  return useMutation<DuplicatePlanningResponse, unknown, string>({
    mutationFn: (id) => duplicatePlanning(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: PLANNING_LIST_KEY });
      options.onSuccess?.();
    },
    onError: options.onError,
  });
}

export function useSetPlanningStatusMutation(options: UseSeasonActionOptions = {}) {
  const queryClient = useQueryClient();
  return useMutation<
    SetPlanningStatusResponse,
    unknown,
    { id: string; status: SetPlanningStatusRequest['status'] }
  >({
    mutationFn: ({ id, status }) => setPlanningStatus(id, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: PLANNING_LIST_KEY });
      options.onSuccess?.();
    },
    onError: options.onError,
  });
}
