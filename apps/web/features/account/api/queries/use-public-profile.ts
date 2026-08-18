// Query hooks — perfil público por handle (R021 /u/[handle]).

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { followUser, getPublicProfile, unfollowUser } from '../contracts/public-profile.contract';

export const publicProfileQueryKey = (handle: string) => ['users', 'by-handle', handle] as const;

export function usePublicProfileQuery(handle: string) {
  return useQuery({
    queryKey: publicProfileQueryKey(handle),
    queryFn: () => getPublicProfile(handle),
    enabled: Boolean(handle),
    staleTime: 60 * 1000,
  });
}

export function useFollowMutation(handle: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => followUser(handle),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: publicProfileQueryKey(handle),
      }),
  });
}

export function useUnfollowMutation(handle: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => unfollowUser(handle),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: publicProfileQueryKey(handle),
      }),
  });
}
