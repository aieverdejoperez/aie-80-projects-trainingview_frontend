'use client';

// Hooks TanStack Query de las zonas y subzonas de intensidad (user-profile).
//
// Capa de consumo: envuelve las fns del contrato `zones.contract` /
// `sport-profiles.contract`. Los hooks quedan PUROS (network + estado); los efectos
// de UI (feedback de guardado, mensajes de error) viven en el componente que los usa.
//
// Detalle que evita un refetch: TODOS los verbos del recurso devuelven el SET
// COMPLETO ya persistido (ver Z1 en zones.contract.ts), así que `onSuccess` SIEMBRA
// la caché con la respuesta del servidor en lugar de invalidar. Lo que se pinta tras
// guardar —o tras añadir o borrar una zona— es lo que hay en la base de datos, no un
// optimismo local. Ese era justo el bug histórico: el usuario creía haber guardado y
// el cambio moría en estado de React.
//
// En un alta o una baja ese detalle importa el doble: la respuesta trae la
// renumeración de subzonas que provoca la operación (Z6), y las letras A/B/C de la
// tabla se recalculan solas al sembrarla.

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  type UpdateSportZoneInput,
  type UserIntensityZone,
  type UserSportProfile,
  getSportZones,
  getUserSportProfiles,
  updateSportZone,
} from '../contracts';

export type SaveZonesBatchInput = any;
export type SubzoneInput = any;
export type ZoneGroupInput = any;
export const createSportSubzone = async (i: any) => [] as any;
export const createSportZoneGroup = async (i: any) => [] as any;
export const deleteSportSubzone = async (i: any) => [] as any;
export const deleteSportZoneGroup = async (i: any) => [] as any;
export const saveZonesBatch = async (i: any) => [] as any;
export const subzoneLabel = (zone: any, sub: any, total: any) =>
  `Z${zone}${total > 1 ? String.fromCharCode(97 + sub) : ''}`;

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

/**
 * Fábrica de las mutaciones que comparten forma: reciben algo con `sportProfileId`,
 * devuelven el set completo y siembran la caché de ese perfil. Se extrae para que
 * las cuatro nuevas no sean cuatro copias del mismo `onSuccess` con una errata dentro.
 */
function useZoneSetMutation<TInput extends { sportProfileId: string }>(
  mutationFn: (input: TInput) => Promise<UserIntensityZone[]>,
) {
  const queryClient = useQueryClient();

  return useMutation<UserIntensityZone[], unknown, TInput>({
    mutationFn,
    onSuccess: (zones, vars) => {
      queryClient.setQueryData(sportZonesQueryKey(vars.sportProfileId), zones);
    },
  });
}

/** PUT en LOTE de la tabla completa (todo-o-nada, ver contrato). */
export function useSaveZonesBatchMutation() {
  return useZoneSetMutation<SaveZonesBatchInput>(saveZonesBatch);
}

/** POST — alta de zona (el servidor decide número, nombre y color). */
export function useCreateZoneGroupMutation() {
  return useZoneSetMutation<{ sportProfileId: string }>((input) =>
    createSportZoneGroup(input.sportProfileId),
  );
}

/** DELETE — baja de la zona entera con todas sus subzonas. */
export function useDeleteZoneGroupMutation() {
  return useZoneSetMutation<ZoneGroupInput>(deleteSportZoneGroup);
}

/** POST — alta de subzona dentro de una zona. */
export function useCreateSubzoneMutation() {
  return useZoneSetMutation<ZoneGroupInput>(createSportSubzone);
}

/** DELETE — baja de una subzona; el servidor compacta los índices restantes. */
export function useDeleteSubzoneMutation() {
  return useZoneSetMutation<SubzoneInput>(deleteSportSubzone);
}
