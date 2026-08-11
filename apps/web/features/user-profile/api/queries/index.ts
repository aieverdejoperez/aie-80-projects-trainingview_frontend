// Barrel de queries del feature user-profile.
//
// Capa de consumo TanStack Query (queries + mutations) que envuelve los contracts.
// Vertical slicing TV-526 / TV-527.

export {
  useSportProfilesQuery,
  useSportZonesQuery,
  SPORT_PROFILES_QUERY_KEY,
  sportZonesQueryKey,
  useReplaceSportZonesMutation,
} from './use-sport-zones';
export * from './use-user-profile';
