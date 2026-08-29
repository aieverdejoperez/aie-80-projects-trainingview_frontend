// Query hooks — perfil público por handle (R021 /u/[handle]).

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  followUser,
  getPublicProfile,
  getPublicProfilePosts,
  unfollowUser,
} from '../contracts/public-profile.contract';

export const publicProfileQueryKey = (handle: string) => ['users', 'by-handle', handle] as const;

export function usePublicProfileQuery(handle: string) {
  return useQuery({
    queryKey: publicProfileQueryKey(handle),
    queryFn: () => getPublicProfile(handle),
    enabled: Boolean(handle),
    staleTime: 60 * 1000,
  });
}

/**
 * Las ultimas publicaciones de un perfil.
 *
 * Consulta APARTE de la del perfil, no un campo dentro de el: la cabecera puede pintarse
 * en cuanto llega el perfil, sin esperar a la rejilla. Si fuera un solo endpoint, un
 * fallo al traer las publicaciones dejaria la pantalla entera sin cabecera.
 */
export function usePublicProfilePostsQuery(handle: string) {
  return useQuery({
    queryKey: [...publicProfileQueryKey(handle), 'posts'],
    queryFn: () => getPublicProfilePosts(handle),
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
