// planning/seasons — TanStack Query hooks (periodización / temporadas).
//
// Hooks expuestos (uno por función tipada del contrato):
//   - getPlanningList     → usePlanningListQuery       (listado / board de coach)
//   - getPlanningDetail   → usePlanningDetailQuery     (detalle, otra fase)
//   - createSeason        → useCreateSeasonMutation    (alta mínima de temporada)
//   - updatePlanning      → useUpdatePlanningMutation  (guarda el árbol, otra fase)
//   - deletePlanning      → useDeletePlanningMutation  (acción de fila)
//   - duplicatePlanning   → useDuplicatePlanningMutation (acción de fila)
//   - setPlanningStatus   → useSetPlanningStatusMutation (archivar/activar fila)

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
  type PlanningCreateRequest,
  type PlanningCreateResponse,
  createSeason,
} from '../contracts/planning-create.contract';
import {
  type CreateMacrocycleRequest,
  type CreateMesocycleRequest,
  type CreateMicrocycleRequest,
  type UpdateMacrocycleRequest,
  type UpdateMesocycleRequest,
  type UpdateMicrocycleRequest,
  createMacrocycle,
  createMesocycle,
  createMicrocycle,
  deleteMacrocycle,
  deleteMesocycle,
  deleteMicrocycle,
  updateMacrocycle,
  updateMesocycle,
  updateMicrocycle,
} from '../contracts/planning-cycle-actions.contract';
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

// ─── Alta de temporada (modal "Nueva temporada", F2-mínimo) ─────────────────
// Crea la cabecera de la temporada (POST season/create) e invalida el listado al
// terminar para que la nueva temporada aparezca. El container usa el id devuelto
// para navegar a la temporada recién creada.

export interface UseCreateSeasonMutationOptions {
  onSuccess?: (data: PlanningCreateResponse) => void;
  onError?: (error: unknown) => void;
}

export function useCreateSeasonMutation(options: UseCreateSeasonMutationOptions = {}) {
  const queryClient = useQueryClient();
  return useMutation<PlanningCreateResponse, unknown, PlanningCreateRequest>({
    mutationFn: (body) => createSeason(body),
    onSuccess: (data) => {
      void queryClient.invalidateQueries({ queryKey: PLANNING_LIST_KEY });
      options.onSuccess?.(data);
    },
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

// ─────────────────────────────────────────────────────────────────────────────
// Hooks F2 — CRUD granular de ciclos (Macro / Meso / Micro)
// Cada mutación invalida el query de detalle del planning afectado para que el
// editor refleje el árbol actualizado sin recargar la página.
// ─────────────────────────────────────────────────────────────────────────────

function planningDetailKey(planningId: string) {
  return ['planning', 'seasons', 'detail', planningId] as const;
}

interface UseCycleActionOptions<TData> {
  planningId: string;
  onSuccess?: (data: TData) => void;
  onError?: (error: unknown) => void;
}

// ─── Macrocycle ──────────────────────────────────────────────────────────────

export function useCreateMacrocycleMutation(
  options: UseCycleActionOptions<
    ReturnType<typeof createMacrocycle> extends Promise<infer T> ? T : never
  >,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ body }: { body: CreateMacrocycleRequest }) =>
      createMacrocycle(options.planningId, body),
    onSuccess: (data) => {
      void queryClient.invalidateQueries({
        queryKey: planningDetailKey(options.planningId),
      });
      options.onSuccess?.(data);
    },
    onError: options.onError,
  });
}

export function useUpdateMacrocycleMutation(
  options: UseCycleActionOptions<
    ReturnType<typeof updateMacrocycle> extends Promise<infer T> ? T : never
  >,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ macroId, body }: { macroId: string; body: UpdateMacrocycleRequest }) =>
      updateMacrocycle(options.planningId, macroId, body),
    onSuccess: (data) => {
      void queryClient.invalidateQueries({
        queryKey: planningDetailKey(options.planningId),
      });
      options.onSuccess?.(data);
    },
    onError: options.onError,
  });
}

export function useDeleteMacrocycleMutation(options: UseCycleActionOptions<{ ok: true }>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ macroId }: { macroId: string }) => deleteMacrocycle(options.planningId, macroId),
    onSuccess: (data) => {
      void queryClient.invalidateQueries({
        queryKey: planningDetailKey(options.planningId),
      });
      options.onSuccess?.(data);
    },
    onError: options.onError,
  });
}

// ─── Mesocycle ───────────────────────────────────────────────────────────────

export function useCreateMesocycleMutation(
  options: UseCycleActionOptions<
    ReturnType<typeof createMesocycle> extends Promise<infer T> ? T : never
  >,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ macroId, body }: { macroId: string; body: CreateMesocycleRequest }) =>
      createMesocycle(options.planningId, macroId, body),
    onSuccess: (data) => {
      void queryClient.invalidateQueries({
        queryKey: planningDetailKey(options.planningId),
      });
      options.onSuccess?.(data);
    },
    onError: options.onError,
  });
}

export function useUpdateMesocycleMutation(
  options: UseCycleActionOptions<
    ReturnType<typeof updateMesocycle> extends Promise<infer T> ? T : never
  >,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      macroId,
      mesoId,
      body,
    }: { macroId: string; mesoId: string; body: UpdateMesocycleRequest }) =>
      updateMesocycle(options.planningId, macroId, mesoId, body),
    onSuccess: (data) => {
      void queryClient.invalidateQueries({
        queryKey: planningDetailKey(options.planningId),
      });
      options.onSuccess?.(data);
    },
    onError: options.onError,
  });
}

export function useDeleteMesocycleMutation(options: UseCycleActionOptions<{ ok: true }>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ macroId, mesoId }: { macroId: string; mesoId: string }) =>
      deleteMesocycle(options.planningId, macroId, mesoId),
    onSuccess: (data) => {
      void queryClient.invalidateQueries({
        queryKey: planningDetailKey(options.planningId),
      });
      options.onSuccess?.(data);
    },
    onError: options.onError,
  });
}

// ─── Microcycle ──────────────────────────────────────────────────────────────

export function useCreateMicrocycleMutation(
  options: UseCycleActionOptions<
    ReturnType<typeof createMicrocycle> extends Promise<infer T> ? T : never
  >,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      macroId,
      mesoId,
      body,
    }: { macroId: string; mesoId: string; body: CreateMicrocycleRequest }) =>
      createMicrocycle(options.planningId, macroId, mesoId, body),
    onSuccess: (data) => {
      void queryClient.invalidateQueries({
        queryKey: planningDetailKey(options.planningId),
      });
      options.onSuccess?.(data);
    },
    onError: options.onError,
  });
}

export function useUpdateMicrocycleMutation(
  options: UseCycleActionOptions<
    ReturnType<typeof updateMicrocycle> extends Promise<infer T> ? T : never
  >,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      macroId,
      mesoId,
      microId,
      body,
    }: {
      macroId: string;
      mesoId: string;
      microId: string;
      body: UpdateMicrocycleRequest;
    }) => updateMicrocycle(options.planningId, macroId, mesoId, microId, body),
    onSuccess: (data) => {
      void queryClient.invalidateQueries({
        queryKey: planningDetailKey(options.planningId),
      });
      options.onSuccess?.(data);
    },
    onError: options.onError,
  });
}

export function useDeleteMicrocycleMutation(options: UseCycleActionOptions<{ ok: true }>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      macroId,
      mesoId,
      microId,
    }: { macroId: string; mesoId: string; microId: string }) =>
      deleteMicrocycle(options.planningId, macroId, mesoId, microId),
    onSuccess: (data) => {
      void queryClient.invalidateQueries({
        queryKey: planningDetailKey(options.planningId),
      });
      options.onSuccess?.(data);
    },
    onError: options.onError,
  });
}
