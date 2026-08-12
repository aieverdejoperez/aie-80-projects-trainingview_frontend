import { useQuery } from '@tanstack/react-query';
import type { CoachRosterResponse } from '../contracts/coach.contract';

const MOCK_ROSTER: CoachRosterResponse = {
  totalAthletes: 4,
  activeAthletesCount: 4,
  athletes: [
    {
      id: 'c1010101-0000-0000-0000-000000000001',
      athleteId: 'a1010101-0000-0000-0000-000000000001',
      displayName: 'Carlos Mendoza',
      email: 'carlos.mendoza@example.com',
      primarySport: 'Ciclismo de Ruta',
      activePlanName: 'Preparación Quebrantahuesos 2026',
      complianceStatus: 'green',
      complianceRatePercentage: 94,
      lastSessionDate: '2026-08-02',
      contractStatus: 'active',
    },
    {
      id: 'c1010101-0000-0000-0000-000000000002',
      athleteId: 'a1010101-0000-0000-0000-000000000002',
      displayName: 'Lucía Fernández',
      email: 'lucia.f@example.com',
      primarySport: 'Triatlón Olímpico',
      activePlanName: 'Base Aeróbica Triatlón',
      complianceStatus: 'yellow',
      complianceRatePercentage: 75,
      lastSessionDate: '2026-08-01',
      contractStatus: 'active',
    },
    {
      id: 'c1010101-0000-0000-0000-000000000003',
      athleteId: 'a1010101-0000-0000-0000-000000000003',
      displayName: 'Marc Torres',
      email: 'marc.torres@example.com',
      primarySport: 'Running 10K',
      activePlanName: 'Sub-40 10K Maratonina',
      complianceStatus: 'green',
      complianceRatePercentage: 88,
      lastSessionDate: '2026-08-03',
      contractStatus: 'active',
    },
    {
      id: 'c1010101-0000-0000-0000-000000000004',
      athleteId: 'a1010101-0000-0000-0000-000000000004',
      displayName: 'Elena Prieto',
      email: 'elena.prieto@example.com',
      primarySport: 'Trail Running',
      activePlanName: 'Ultra Trail Pirineos',
      complianceStatus: 'red',
      complianceRatePercentage: 42,
      lastSessionDate: '2026-07-28',
      contractStatus: 'active',
    },
  ],
};

export function useCoachRosterQuery() {
  return useQuery<CoachRosterResponse>({
    queryKey: ['coach', 'roster'],
    queryFn: async () => {
      try {
        const response = await fetch('/api/v1/coach/roster', {
          headers: {
            'X-Active-Role': 'coach',
          },
        });
        if (response.ok) {
          return await response.json();
        }
      } catch {
        // Fallback to mock data for offline/dev preview
      }
      return MOCK_ROSTER;
    },
  });
}
