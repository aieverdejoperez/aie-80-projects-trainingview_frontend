// planning/seasons — TanStack Query hooks (barrel).
// Doctrina Temporada≠Planificación: hooks de SEASON (lista/alta/acciones) +
// hooks de PLAN (árbol activo, versiones, CRUD granular de ciclos).
export {
  SEASON_LIST_KEY,
  TRAINING_VISIBILITY_KEY,
  useSeasonListQuery,
  useCreateSeasonMutation,
  useUpdateSeasonMutation,
  useDeleteSeasonMutation,
  useDuplicateSeasonMutation,
  useSetSeasonStatusMutation,
  useSeasonVisibilityQuery,
  useSetSeasonVisibilityMutation,
  useCheckSeasonSuffixQuery,
  useRequestSeasonAccessMutation,
  useActivePlanQuery,
  usePlanDetailQuery,
  usePlanVersionsQuery,
  useUpdatePlanMutation,
  useApplyCycleScheduleMutation,
  useCreatePlanMutation,
  useActivatePlanMutation,
  // F2: ciclos granulares
  useCreateMacrocycleMutation,
  useUpdateMacrocycleMutation,
  useDeleteMacrocycleMutation,
  useCreateMesocycleMutation,
  useUpdateMesocycleMutation,
  useDeleteMesocycleMutation,
  useCreateMicrocycleMutation,
  useUpdateMicrocycleMutation,
  useDeleteMicrocycleMutation,
  useCreateSessionPlanMutation,
  useUpdateSessionPlanMutation,
  useDeleteSessionPlanMutation,
} from './use-planning';
export type {
  UseCreateSeasonMutationOptions,
  UseUpdatePlanMutationOptions,
  UseCreatePlanMutationOptions,
  UseActivatePlanMutationOptions,
  UseSeasonActionOptions,
} from './use-planning';
