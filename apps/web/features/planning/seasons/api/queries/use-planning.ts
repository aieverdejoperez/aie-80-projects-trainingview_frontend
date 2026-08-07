// planning/seasons — TanStack Query hooks (Temporada + Planificación).
//
// Doctrina Temporada≠Planificación (SEASON_PLANNING_MODEL.md): hooks de SEASON
// (lista/alta/acciones — el "qué y cuándo") y hooks de PLAN (árbol versionado —
// el "cómo"), uno por función tipada del contrato:
//   - getSeasonList     → useSeasonListQuery        (cards + selector top-nav)
//   - createSeason      → useCreateSeasonMutation   (modal "Nueva temporada")
//   - deleteSeason      → useDeleteSeasonMutation   (acción de fila)
//   - duplicateSeason   → useDuplicateSeasonMutation
//   - setSeasonStatus   → useSetSeasonStatusMutation
//   - getActivePlan     → useActivePlanQuery        (board: plan activo de la temporada)
//   - getPlanDetail     → usePlanDetailQuery        (versión concreta, plan/[hash] F3)
//   - updatePlan        → useUpdatePlanMutation
//   - getPlanVersions   → usePlanVersionsQuery      (selector de versiones F4)
//   - createPlan        → useCreatePlanMutation     (nueva versión / Plan B)
//   - activatePlan      → useActivatePlanMutation
//   + CRUD granular de ciclos (macro/meso/micro) sobre el plan.

'use client';

import { SELF, type Subject, subjectKey } from '@/lib/coaching/subject';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { CALENDAR_QUERY_KEY } from '../../../activities/api/queries/use-activities';

import {
  type PlanDetailResponse,
  type PlanUpdateRequest,
  getPlanDetail,
  updatePlan,
} from '../contracts/plan-detail.contract';
import {
  type ActivatePlanResponse,
  type ActivePlanResponse,
  type PlanCreateRequest,
  type PlanCreateResponse,
  type PlanVersionListResponse,
  activatePlan,
  createPlan,
  getActivePlan,
  getPlanVersions,
} from '../contracts/plan-versions.contract';
import {
  type CreateMacrocycleRequest,
  type CreateMesocycleRequest,
  type CreateMicrocycleRequest,
  type CreateSessionPlanRequest,
  type CycleScheduleBulkRequest,
  type UpdateMacrocycleRequest,
  type UpdateMesocycleRequest,
  type UpdateMicrocycleRequest,
  type UpdateSessionPlanRequest,
  applyCycleSchedule,
  createMacrocycle,
  createMesocycle,
  createMicrocycle,
  createSessionPlan,
  deleteMacrocycle,
  deleteMesocycle,
  deleteMicrocycle,
  deleteSessionPlan,
  updateMacrocycle,
  updateMesocycle,
  updateMicrocycle,
  updateSessionPlan,
} from '../contracts/planning-cycle-actions.contract';
import {
  type DeleteSeasonResponse,
  type DuplicateSeasonResponse,
  type SetSeasonStatusRequest,
  type SetSeasonStatusResponse,
  type UpdateSeasonRequest,
  deleteSeason,
  duplicateSeason,
  setSeasonStatus,
  updateSeason,
} from '../contracts/season-actions.contract';
import {
  type SeasonCreateRequest,
  type SeasonCreateResponse,
  createSeason,
} from '../contracts/season-create.contract';
import { type SeasonListResponse, getSeasonList } from '../contracts/season-list.contract';
import {
  type SeasonVisibilityResponse,
  getSeasonVisibility,
  setSeasonVisibility,
} from '../contracts/season-visibility.contract';

import {
  type PlanificationVisibilityResponse,
  getPlanificationVisibility,
  setPlanificationVisibility,
} from '../contracts/planification-visibility.contract';

// ─── Query keys ───────────────────────────────────────────────────────────────

/** Query key raíz del listado de temporadas (para invalidar tras una acción). */
export const SEASON_LIST_KEY = ['season', 'list'] as const;
function seasonListKey(userId: string) {
  return [...SEASON_LIST_KEY, userId] as const;
}

// ── Claves y SUJETO ───────────────────────────────────────────────────────────
// El sujeto (`lib/coaching/subject.ts`) es el ÚLTIMO segmento de la clave, nunca uno
// intermedio. Así el prefijo sin sujeto —`['season', id, 'plan', 'active']`— sigue
// siendo un prefijo válido y una invalidación tras guardar refresca el plan de TODOS
// los sujetos cacheados, no solo el que se está mirando. Si el sujeto fuera un
// segmento intermedio, cada invalidación tendría que enumerar atletas.
//
// Y al revés: la clave de LECTURA lleva siempre el sujeto. Sin él, pulsar otro atleta
// en el carril devolvería la caché del anterior — el plan de una persona bajo el
// nombre de otra, sin red de por medio que delatara nada.

/** Prefijo del plan ACTIVO de una temporada (para invalidar todos sus sujetos). */
function activePlanKeyPrefix(seasonId: string) {
  return ['season', seasonId, 'plan', 'active'] as const;
}

/** Plan ACTIVO de una temporada para un sujeto (el board /season/<slug>/plan). */
function activePlanKey(seasonId: string, subject: Subject = SELF) {
  return [...activePlanKeyPrefix(seasonId), subjectKey(subject)] as const;
}

/** Prefijo de las versiones de plan de una temporada. */
function planVersionsKeyPrefix(seasonId: string) {
  return ['season', seasonId, 'plan', 'list'] as const;
}

/** Versiones de plan de una temporada para un sujeto (selector F4). */
function planVersionsKey(seasonId: string, subject: Subject = SELF) {
  return [...planVersionsKeyPrefix(seasonId), subjectKey(subject)] as const;
}

/** Detalle de una versión concreta por su id (el sujeto cierra la clave). */
function planDetailKey(planId: string, subject: Subject = SELF) {
  return ['plan', planId, subjectKey(subject)] as const;
}

/** Prefijo del detalle de una versión (para invalidar todos sus sujetos). */
function planDetailKeyPrefix(planId: string) {
  return ['plan', planId] as const;
}

// ─── SEASON — lista / alta / acciones ─────────────────────────────────────────

export function useSeasonListQuery(userId: string | null = null) {
  return useQuery<SeasonListResponse>({
    queryKey: userId ? seasonListKey(userId) : [...SEASON_LIST_KEY, 'anonymous'],
    queryFn: getSeasonList,
    staleTime: 30 * 1000,
    // El endpoint identifica al usuario por la sesión autenticada; no es
    // necesario consultar auth/me antes de cargar sus temporadas.
    enabled: true,
  });
}

export interface UseCreateSeasonMutationOptions {
  onSuccess?: (data: SeasonCreateResponse) => void;
  onError?: (error: unknown) => void;
}

// Alta de temporada (modal "Nueva temporada"). El backend/mock auto-crea la
// planificación maestra (active_planning_id); el container navega con el id
// del Season devuelto e invalida el listado.
export function useCreateSeasonMutation(options: UseCreateSeasonMutationOptions = {}) {
  const queryClient = useQueryClient();
  return useMutation<SeasonCreateResponse, unknown, SeasonCreateRequest>({
    mutationFn: (body) => createSeason(body),
    onSuccess: (data) => {
      void queryClient.invalidateQueries({ queryKey: SEASON_LIST_KEY });
      options.onSuccess?.(data);
    },
    onError: options.onError,
  });
}

// Acciones de fila del listado. Cada mutación invalida el listado al terminar;
// el onError/onSuccess lo cablea el container para feedback visible (§6.0.5).

export interface UseSeasonActionOptions {
  onSuccess?: () => void;
  onError?: (error: unknown) => void;
}

export function useDeleteSeasonMutation(options: UseSeasonActionOptions = {}) {
  const queryClient = useQueryClient();
  return useMutation<DeleteSeasonResponse, unknown, string>({
    mutationFn: (id) => deleteSeason(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SEASON_LIST_KEY });
      options.onSuccess?.();
    },
    onError: options.onError,
  });
}

export function useDuplicateSeasonMutation(options: UseSeasonActionOptions = {}) {
  const queryClient = useQueryClient();
  return useMutation<DuplicateSeasonResponse, unknown, string>({
    mutationFn: (id) => duplicateSeason(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SEASON_LIST_KEY });
      options.onSuccess?.();
    },
    onError: options.onError,
  });
}

export function useSetSeasonStatusMutation(options: UseSeasonActionOptions = {}) {
  const queryClient = useQueryClient();
  return useMutation<
    SetSeasonStatusResponse,
    unknown,
    { id: string; status: SetSeasonStatusRequest['status'] }
  >({
    mutationFn: ({ id, status }) => setSeasonStatus(id, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SEASON_LIST_KEY });
      options.onSuccess?.();
    },
    onError: options.onError,
  });
}

export function useUpdateSeasonMutation(options: UseSeasonActionOptions = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: UpdateSeasonRequest }) => updateSeason(id, body),
    onSuccess: (data) => {
      void queryClient.invalidateQueries({ queryKey: SEASON_LIST_KEY });
      void queryClient.invalidateQueries({ queryKey: activePlanKeyPrefix(data.id) });
      options.onSuccess?.();
    },
    onError: options.onError,
  });
}

// ─── PLAN — árbol activo / versiones ──────────────────────────────────────────

// Plan ACTIVO de la temporada: lo que muestra el board sin hash de plan (99%).
// `subject` por defecto `SELF` — quien no lo pasa pide lo suyo, igual que siempre.
export function useActivePlanQuery(seasonId: string, subject: Subject = SELF) {
  return useQuery<ActivePlanResponse>({
    queryKey: activePlanKey(seasonId, subject),
    queryFn: () => getActivePlan(seasonId, subject),
    staleTime: 30 * 1000,
    enabled: Boolean(seasonId),
  });
}

// Versión concreta por id (ruta plan/<hash4>, F3; comparador de versiones F4).
export function usePlanDetailQuery(planId: string, subject: Subject = SELF) {
  return useQuery<PlanDetailResponse>({
    queryKey: planDetailKey(planId, subject),
    queryFn: () => getPlanDetail(planId, subject),
    staleTime: 30 * 1000,
    enabled: Boolean(planId),
  });
}

export function usePlanVersionsQuery(seasonId: string, subject: Subject = SELF) {
  return useQuery<PlanVersionListResponse>({
    queryKey: planVersionsKey(seasonId, subject),
    queryFn: () => getPlanVersions(seasonId, subject),
    staleTime: 30 * 1000,
    enabled: Boolean(seasonId),
  });
}

export interface UseUpdatePlanMutationOptions {
  /** Temporada dueña del plan — si viene, invalida la lista de versiones (selector). */
  seasonId?: string;
  onSuccess?: (data: PlanDetailResponse) => void;
  onError?: (error: unknown) => void;
}

export function useUpdatePlanMutation(options: UseUpdatePlanMutationOptions = {}) {
  const queryClient = useQueryClient();
  return useMutation<PlanDetailResponse, unknown, { planId: string; body: PlanUpdateRequest }>({
    mutationFn: ({ planId, body }) => {
      if (!planId) {
        throw new Error('No planId provided for updatePlan');
      }
      return updatePlan(planId, body);
    },
    onSuccess: (data, { planId }) => {
      void queryClient.invalidateQueries({ queryKey: planDetailKeyPrefix(planId) });
      if (options.seasonId) {
        void queryClient.invalidateQueries({
          queryKey: activePlanKeyPrefix(options.seasonId),
        });
        void queryClient.invalidateQueries({
          queryKey: planVersionsKeyPrefix(options.seasonId),
        });
      }
      options.onSuccess?.(data);
    },
    onError: options.onError,
  });
}

export interface UseCreatePlanMutationOptions {
  seasonId: string;
  onSuccess?: (data: PlanCreateResponse) => void;
  onError?: (error: unknown) => void;
}

export function useCreatePlanMutation(options: UseCreatePlanMutationOptions) {
  const queryClient = useQueryClient();
  return useMutation<PlanCreateResponse, unknown, PlanCreateRequest>({
    mutationFn: (body) => {
      if (!options.seasonId) {
        throw new Error('No seasonId provided for createPlan');
      }
      return createPlan(options.seasonId, body);
    },
    onSuccess: (data) => {
      void queryClient.invalidateQueries({
        queryKey: planVersionsKeyPrefix(options.seasonId),
      });
      options.onSuccess?.(data);
    },
    onError: options.onError,
  });
}

export interface UseActivatePlanMutationOptions {
  seasonId: string;
  onSuccess?: (data: ActivatePlanResponse) => void;
  onError?: (error: unknown) => void;
}

export function useActivatePlanMutation(options: UseActivatePlanMutationOptions) {
  const queryClient = useQueryClient();
  return useMutation<ActivatePlanResponse, unknown, string>({
    mutationFn: (planId) => {
      if (!options.seasonId || !planId) {
        throw new Error('No seasonId or planId provided for activatePlan');
      }
      return activatePlan(planId);
    },
    onSuccess: (data) => {
      // Cambia el árbol que muestra el board + la lista de versiones + el
      // active_planning_id de la card del listado.
      void queryClient.invalidateQueries({
        queryKey: activePlanKeyPrefix(options.seasonId),
      });
      void queryClient.invalidateQueries({
        queryKey: planVersionsKeyPrefix(options.seasonId),
      });
      void queryClient.invalidateQueries({ queryKey: SEASON_LIST_KEY });
      options.onSuccess?.(data);
    },
    onError: options.onError,
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Hooks F2 — CRUD granular de ciclos (Macro / Meso / Micro) sobre un PLAN.
// Cada mutación invalida el detalle del plan afectado Y el plan activo de su
// temporada (el board consume useActivePlanQuery) para refrescar sin recargar.
// ─────────────────────────────────────────────────────────────────────────────

interface UseCycleActionOptions<TData> {
  planId: string;
  /** Temporada dueña del plan — invalida el query del plan activo del board. */
  seasonId?: string;
  onSuccess?: (data: TData) => void;
  onError?: (error: unknown) => void;
}

function useInvalidatePlan(planId: string, seasonId?: string) {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: planDetailKey(planId) });
    void queryClient.invalidateQueries({ queryKey: planDetailKeyPrefix(planId) });
    void queryClient.invalidateQueries({ queryKey: [CALENDAR_QUERY_KEY] });
    void queryClient.invalidateQueries({ queryKey: ['planning', 'activities'] });
    if (seasonId) {
      void queryClient.invalidateQueries({ queryKey: activePlanKeyPrefix(seasonId) });
    }
  };
}

export function useApplyCycleScheduleMutation(options: UseCycleActionOptions<PlanDetailResponse>) {
  const invalidate = useInvalidatePlan(options.planId, options.seasonId);
  return useMutation({
    mutationFn: (body: CycleScheduleBulkRequest) => applyCycleSchedule(options.planId, body),
    onSuccess: (data) => {
      invalidate();
      options.onSuccess?.(data);
    },
    onError: options.onError,
  });
}

// ─── Macrocycle ──────────────────────────────────────────────────────────────

export function useCreateMacrocycleMutation(
  options: UseCycleActionOptions<
    ReturnType<typeof createMacrocycle> extends Promise<infer T> ? T : never
  >,
) {
  const invalidate = useInvalidatePlan(options.planId, options.seasonId);
  return useMutation({
    mutationFn: ({ body }: { body: CreateMacrocycleRequest }) =>
      createMacrocycle(options.planId, body),
    onSuccess: (data) => {
      invalidate();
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
  const invalidate = useInvalidatePlan(options.planId, options.seasonId);
  return useMutation({
    mutationFn: ({ macroId, body }: { macroId: string; body: UpdateMacrocycleRequest }) =>
      updateMacrocycle(options.planId, macroId, body),
    onSuccess: (data) => {
      invalidate();
      options.onSuccess?.(data);
    },
    onError: options.onError,
  });
}

export function useDeleteMacrocycleMutation(options: UseCycleActionOptions<{ ok: true }>) {
  const invalidate = useInvalidatePlan(options.planId, options.seasonId);
  return useMutation({
    mutationFn: ({ macroId }: { macroId: string }) => deleteMacrocycle(options.planId, macroId),
    onSuccess: (data) => {
      invalidate();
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
  const invalidate = useInvalidatePlan(options.planId, options.seasonId);
  return useMutation({
    mutationFn: ({ macroId, body }: { macroId: string; body: CreateMesocycleRequest }) =>
      createMesocycle(options.planId, macroId, body),
    onSuccess: (data) => {
      invalidate();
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
  const invalidate = useInvalidatePlan(options.planId, options.seasonId);
  return useMutation({
    mutationFn: ({
      macroId,
      mesoId,
      body,
    }: { macroId: string; mesoId: string; body: UpdateMesocycleRequest }) =>
      updateMesocycle(options.planId, macroId, mesoId, body),
    onSuccess: (data) => {
      invalidate();
      options.onSuccess?.(data);
    },
    onError: options.onError,
  });
}

export function useDeleteMesocycleMutation(options: UseCycleActionOptions<{ ok: true }>) {
  const invalidate = useInvalidatePlan(options.planId, options.seasonId);
  return useMutation({
    mutationFn: ({ macroId, mesoId }: { macroId: string; mesoId: string }) =>
      deleteMesocycle(options.planId, macroId, mesoId),
    onSuccess: (data) => {
      invalidate();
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
  const invalidate = useInvalidatePlan(options.planId, options.seasonId);
  return useMutation({
    mutationFn: ({
      macroId,
      mesoId,
      body,
    }: { macroId: string; mesoId: string; body: CreateMicrocycleRequest }) =>
      createMicrocycle(options.planId, macroId, mesoId, body),
    onSuccess: (data) => {
      invalidate();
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
  const invalidate = useInvalidatePlan(options.planId, options.seasonId);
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
    }) => updateMicrocycle(options.planId, macroId, mesoId, microId, body),
    onSuccess: (data) => {
      invalidate();
      options.onSuccess?.(data);
    },
    onError: options.onError,
  });
}

export function useDeleteMicrocycleMutation(options: UseCycleActionOptions<{ ok: true }>) {
  const invalidate = useInvalidatePlan(options.planId, options.seasonId);
  return useMutation({
    mutationFn: ({
      macroId,
      mesoId,
      microId,
    }: { macroId: string; mesoId: string; microId: string }) =>
      deleteMicrocycle(options.planId, macroId, mesoId, microId),
    onSuccess: (data) => {
      invalidate();
      options.onSuccess?.(data);
    },
    onError: options.onError,
  });
}

// SessionPlan

type SessionPlanLocation = {
  macroId: string;
  mesoId: string;
  microId: string;
};

export function useCreateSessionPlanMutation(
  options: UseCycleActionOptions<
    ReturnType<typeof createSessionPlan> extends Promise<infer T> ? T : never
  >,
) {
  const invalidate = useInvalidatePlan(options.planId, options.seasonId);
  return useMutation({
    mutationFn: ({
      macroId,
      mesoId,
      microId,
      body,
    }: SessionPlanLocation & { body: CreateSessionPlanRequest }) =>
      createSessionPlan(options.planId, macroId, mesoId, microId, body),
    onSuccess: (data) => {
      invalidate();
      options.onSuccess?.(data);
    },
    onError: options.onError,
  });
}

export function useUpdateSessionPlanMutation(
  options: UseCycleActionOptions<
    ReturnType<typeof updateSessionPlan> extends Promise<infer T> ? T : never
  >,
) {
  const invalidate = useInvalidatePlan(options.planId, options.seasonId);
  return useMutation({
    mutationFn: ({
      macroId,
      mesoId,
      microId,
      sessionPlanId,
      body,
    }: SessionPlanLocation & {
      sessionPlanId: string;
      body: UpdateSessionPlanRequest;
    }) => updateSessionPlan(options.planId, macroId, mesoId, microId, sessionPlanId, body),
    onSuccess: (data) => {
      invalidate();
      options.onSuccess?.(data);
    },
    onError: options.onError,
  });
}

export function useDeleteSessionPlanMutation(options: UseCycleActionOptions<{ ok: true }>) {
  const invalidate = useInvalidatePlan(options.planId, options.seasonId);
  return useMutation({
    mutationFn: ({
      macroId,
      mesoId,
      microId,
      sessionPlanId,
    }: SessionPlanLocation & { sessionPlanId: string }) =>
      deleteSessionPlan(options.planId, macroId, mesoId, microId, sessionPlanId),
    onSuccess: (data) => {
      invalidate();
      options.onSuccess?.(data);
    },
    onError: options.onError,
  });
}

export const TRAINING_VISIBILITY_KEY = ['training', 'visibility'] as const;
function seasonVisibilityKey(seasonId: string) {
  return [...TRAINING_VISIBILITY_KEY, seasonId] as const;
}

const planificationVisibilityKey = (planificationId: string) =>
  [...TRAINING_VISIBILITY_KEY, 'planification', planificationId] as const;

export function usePlanificationVisibilityQuery(planificationId: string) {
  return useQuery<PlanificationVisibilityResponse>({
    queryKey: planificationVisibilityKey(planificationId),
    queryFn: () => getPlanificationVisibility(planificationId),
    staleTime: 30 * 1000,
    enabled: Boolean(planificationId),
  });
}

export function useSetPlanificationVisibilityMutation(options: {
  planificationId: string;
  onSuccess?: (data: PlanificationVisibilityResponse) => void;
  onError?: (error: unknown) => void;
}) {
  const queryClient = useQueryClient();
  return useMutation<PlanificationVisibilityResponse, unknown, boolean | null>({
    mutationFn: (isPublic) => setPlanificationVisibility(options.planificationId, isPublic),
    onSuccess: (data) => {
      queryClient.setQueryData(planificationVisibilityKey(options.planificationId), data);
      void queryClient.invalidateQueries({ queryKey: TRAINING_VISIBILITY_KEY });
      options.onSuccess?.(data);
    },
    onError: options.onError,
  });
}

export function useSeasonVisibilityQuery(seasonId: string) {
  return useQuery<SeasonVisibilityResponse>({
    queryKey: seasonVisibilityKey(seasonId),
    queryFn: () => getSeasonVisibility(seasonId),
    staleTime: 30 * 1000,
    enabled: Boolean(seasonId),
  });
}

export function useSetSeasonVisibilityMutation(options: {
  seasonId: string;
  onSuccess?: (data: SeasonVisibilityResponse) => void;
  onError?: (error: unknown) => void;
}) {
  const queryClient = useQueryClient();
  return useMutation<SeasonVisibilityResponse, unknown, boolean>({
    mutationFn: (isPublic) => setSeasonVisibility(options.seasonId, isPublic),
    onSuccess: (data) => {
      queryClient.setQueryData(seasonVisibilityKey(options.seasonId), data);
      void queryClient.invalidateQueries({ queryKey: TRAINING_VISIBILITY_KEY });
      options.onSuccess?.(data);
    },
    onError: options.onError,
  });
}
