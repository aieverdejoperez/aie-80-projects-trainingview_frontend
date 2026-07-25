'use client';

// Hooks TanStack Query de las zonas de intensidad (user-profile).
//
// Capa de consumo: envuelve las fns del contrato `zones.contract` /
// `sport-profiles.contract`. Los hooks quedan PUROS (network + estado); los efectos
// de UI (feedback de guardado, mensajes de error) viven en el componente que los usa.
//
// Detalle que evita un refetch: el PUT devuelve el SET COMPLETO de zonas ya persistido
// (ver Z1 en zones.contract.ts), así que `onSuccess` SIEMBRA la caché con la respuesta
// del servidor en lugar de invalidar. Lo que se pinta tras guardar es lo que hay en la
// base de datos, no un optimismo local — que era justo el bug: el usuario creía haber
// guardado y el cambio moría en estado de React.

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  type UpdateSportZoneInput,
  type UserIntensityZone,
  type UserSportProfile,
  getSportZones,
  getUserSportProfiles,
  updateSportZone,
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

export interface UseUpdateSportZoneMutationOptions {
  onSuccess?: (zones: UserIntensityZone[], vars: UpdateSportZoneInput) => void;
  onError?: (error: unknown, vars: UpdateSportZoneInput) => void;
}

/** PUT una zona → devuelve (y cachea) el set completo persistido. */
export function useUpdateSportZoneMutation(options: UseUpdateSportZoneMutationOptions = {}) {
  const queryClient = useQueryClient();

  return useMutation<UserIntensityZone[], unknown, UpdateSportZoneInput>({
    mutationFn: updateSportZone,
    onSuccess: (zones, vars) => {
      queryClient.setQueryData(sportZonesQueryKey(vars.sportProfileId), zones);
      options.onSuccess?.(zones, vars);
    },
    onError: (error, vars) => options.onError?.(error, vars),
  });
}
