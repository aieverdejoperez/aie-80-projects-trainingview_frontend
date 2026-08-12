'use client';

// public-profile-container.tsx — wiring del perfil público. Recibe el handle (de la ruta
// /u/[handle]), cablea usePublicProfileQuery + follow/unfollow. Renderiza la view pura.

import {
  useFollowMutation,
  usePublicProfileQuery,
  useUnfollowMutation,
} from '../api/queries/use-public-profile';
import { PublicProfileView } from './public-profile-view';

export function PublicProfileContainer({ handle }: { handle: string }) {
  const { data: profile, isPending, isError } = usePublicProfileQuery(handle);
  const follow = useFollowMutation(handle);
  const unfollow = useUnfollowMutation(handle);

  const onToggleFollow = () => {
    if (profile?.is_following) {
      unfollow.mutate();
    } else {
      follow.mutate();
    }
  };

  return (
    <PublicProfileView
      profile={profile}
      loading={isPending}
      error={isError}
      pendingFollow={follow.isPending || unfollow.isPending}
      onToggleFollow={onToggleFollow}
    />
  );
}
