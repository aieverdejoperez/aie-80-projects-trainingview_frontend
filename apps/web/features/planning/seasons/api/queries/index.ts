// planning/seasons — TanStack Query hooks (barrel).
export {
  PLANNING_LIST_KEY,
  usePlanningListQuery,
  usePlanningDetailQuery,
  useCreateSeasonMutation,
  useUpdatePlanningMutation,
  useDeletePlanningMutation,
  useDuplicatePlanningMutation,
  useSetPlanningStatusMutation,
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
} from './use-planning';
export type {
  UseCreateSeasonMutationOptions,
  UseUpdatePlanningMutationOptions,
  UseSeasonActionOptions,
} from './use-planning';
