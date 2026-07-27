'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { SessionDetailDto } from './contracts/session-detail-contract';

// Mock data strictly matching Figma node 18667:21280
const MOCK_SESSION_DETAIL: SessionDetailDto = {
  sessionId: 'mock-session-18667-21280',
  title: 'Fuerza · core',
  category: 'Fuerza',
  sport: 'strength',
  scheduledAtUtc: '2026-07-27T18:00:00Z',
  dateFormatted: 'Hoy, 18:00',
  durationMinutes: 90,
  durationFormatted: '1h 30m',
  intensityLevel: 3,
  intensityLabel: 'Moderado',
  status: 'scheduled',
  description:
    'Circuito de core: 4 vueltas de 45s trabajo x 15s descanso. Planchas, russian twists, dead bugs.',
  zones: [
    { zone: 'Z1', label: 'Z1', minutes: 10, percentage: 11.1, colorToken: 'var(--color-zone-1)' },
    { zone: 'Z2', label: 'Z2', minutes: 50, percentage: 55.6, colorToken: 'var(--color-zone-2)' },
    { zone: 'Z3', label: 'Z3', minutes: 30, percentage: 33.3, colorToken: 'var(--color-zone-3)' },
    { zone: 'Z4', label: 'Z4', minutes: 0, percentage: 0, colorToken: 'var(--color-zone-4)' },
    { zone: 'Z5', label: 'Z5', minutes: 0, percentage: 0, colorToken: 'var(--color-zone-5)' },
  ],
  metrics: {
    distanceKm: 0,
    avgSpeedKmh: 0,
    avgPowerWatts: 185,
    avgHrBpm: 138,
    caloriesKcal: 420,
    elevationGainM: 0,
  },
};

export function useSessionDetail(sessionId: string | null) {
  return useQuery<SessionDetailDto>({
    queryKey: ['session-detail', sessionId],
    queryFn: async () => {
      if (!sessionId) throw new Error('SessionId is required');

      // Intentar llamar al backend C# si existe endpoint
      try {
        const res = await fetch(`/api/v1/sessions/${sessionId}`);
        if (res.ok) {
          return await res.json();
        }
      } catch {
        // Fallback a mock data de Figma si aún no está desplegado en .NET
      }

      return MOCK_SESSION_DETAIL;
    },
    enabled: Boolean(sessionId),
  });
}

export function useCompleteSession() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (sessionId: string) => {
      try {
        const res = await fetch(`/api/v1/sessions/${sessionId}/complete`, {
          method: 'POST',
        });
        if (res.ok) return await res.json();
      } catch {
        // Fallback simulado
      }
      return { success: true, sessionId };
    },
    onSuccess: (_, sessionId) => {
      queryClient.invalidateQueries({ queryKey: ['session-detail', sessionId] });
      queryClient.invalidateQueries({ queryKey: ['calendar-range'] });
    },
  });
}
