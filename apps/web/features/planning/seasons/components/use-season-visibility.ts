'use client';

import { useSeasonVisibilityQuery, useSetSeasonVisibilityMutation } from '../api/queries';

export function useSeasonVisibilityController(seasonId: string) {
  const query = useSeasonVisibilityQuery(seasonId);
  const mutation = useSetSeasonVisibilityMutation({ seasonId });
  const visibility = query.data;

  return {
    visibility,
    visibilityLoading: query.isPending,
    visibilityError: query.isError || mutation.isError,
    visibilityChanging: mutation.isPending,
    visibilitySaved: mutation.isSuccess,
    onToggleVisibility: () => {
      if (!visibility || mutation.isPending) return;
      mutation.mutate(!visibility.isPublic);
    },
  };
}
