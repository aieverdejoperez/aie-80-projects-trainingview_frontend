'use client';

import { useSeasonVisibilityQuery, useSetSeasonVisibilityMutation } from '../api/queries';

export function useSeasonVisibilityController(seasonId: string) {
  const query = useSeasonVisibilityQuery(seasonId);
  const mutation = useSetSeasonVisibilityMutation({ seasonId });
  const visibility = query.data ?? { isPublic: false };

  return {
    visibility,
    visibilityLoading: query.isPending,
    visibilityError: mutation.isError,
    visibilityChanging: mutation.isPending,
    visibilitySaved: mutation.isSuccess,
    onToggleVisibility: () => {
      if (mutation.isPending) return;
      mutation.mutate(!visibility.isPublic);
    },
  };
}
