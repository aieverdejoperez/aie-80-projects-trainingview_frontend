import { apiClient } from '@/lib/api/client';
import type { TopologicalZone } from '@/shared/athlete-profile/zone-mapping';
import { useQuery } from '@tanstack/react-query';

export interface PlanningAthleteZonesProfile {
  athlete_id: string;
  sport_id: string;
  topological_bands: TopologicalZone[];
}

export function useAthleteZonesQuery(athleteId: string, sportId: string) {
  return useQuery<PlanningAthleteZonesProfile>({
    queryKey: ['planning', 'athlete-zones', athleteId, sportId],
    queryFn: async () => {
      const response = await apiClient
        .get(`performance/athletes/${athleteId}/sports/${sportId}/zones-profile`)
        .json();
      return response as PlanningAthleteZonesProfile;
    },
    enabled: !!athleteId && !!sportId,
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  });
}
