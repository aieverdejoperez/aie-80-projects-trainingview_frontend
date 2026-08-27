import type { SportCode } from '@/shared/sports-catalog';
import { useQuery } from '@tanstack/react-query';
import { getPerformanceZonesProfile } from '../contracts/physiological-profile.contract';
import type { AthleteZonesProfile } from '../contracts/physiological-profile.contract';

export function usePerformanceZonesProfileQuery(athleteId: string, sportId: string) {
  return useQuery<AthleteZonesProfile>({
    queryKey: ['performance', 'zones-profile', athleteId, sportId],
    queryFn: () => getPerformanceZonesProfile(athleteId, sportId),
    enabled: !!athleteId && !!sportId,
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  });
}
