// @ts-nocheck
'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  type ReplaceSportZonesInput,
  type UserIntensityZone,
  type UserSportProfile,
  getSportZones,
  getUserSportProfiles,
  replaceSportZones,
} from '../contracts';

export const SPORT_PROFILES_QUERY_KEY = ['user-profile', 'sport-profiles'] as const;

export function sportZonesQueryKey(sportProfileId: string) {
  return ['user-profile', 'sport-zones', sportProfileId] as const;
}

/** GET /users/me/profile → `sports[]` (perfiles deportivos del usuario). */
export function useSportProfilesQuery() {
  return useQuery<UserSportProfile[]>({
    queryKey: SPORT_PROFILES_QUERY_KEY,
    queryFn: getUserSportProfiles,
    staleTime: 5 * 60 * 1000,
  });
}

/** GET zonas del perfil deportivo. Deshabilitada mientras no haya perfil elegido. */
export function useSportZonesQuery(sportProfileId: string | null) {
  return useQuery<UserIntensityZone[]>({
    queryKey: sportZonesQueryKey(sportProfileId ?? '__none__'),
    queryFn: () => getSportZones(sportProfileId as string),
    enabled: Boolean(sportProfileId),
    staleTime: 60 * 1000,
  });
}

/** PUT en LOTE de la tabla completa (todo-o-nada, ver contrato). */
export function useReplaceSportZonesMutation() {
  const queryClient = useQueryClient();

  return useMutation<UserIntensityZone[], unknown, ReplaceSportZonesInput>({
    mutationFn: replaceSportZones,
    onSuccess: (zones, vars) => {
      queryClient.setQueryData(sportZonesQueryKey(vars.sportProfileId), zones);
    },
  });
}
