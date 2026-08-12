'use client';

import {
  usePlanificationVisibilityQuery,
  useSetPlanificationVisibilityMutation,
} from '../api/queries';

export function usePlanificationVisibilityController(planificationId: string) {
  const query = usePlanificationVisibilityQuery(planificationId);
  const mutation = useSetPlanificationVisibilityMutation({ planificationId });

  return {
    visibility: query.data,
    visibilityLoading: query.isPending,
    visibilityError: query.isError || mutation.isError,
    visibilityChanging: mutation.isPending,
    onSetVisibility: (isPublic: boolean | null) => {
      if (query.data && !mutation.isPending) mutation.mutate(isPublic);
    },
  };
}
