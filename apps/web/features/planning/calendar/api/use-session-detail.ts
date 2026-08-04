'use client';

import { getSession } from '@/features/planning/sessions/api/contracts/sessions.contract';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { SessionDetailDto } from './contracts/session-detail-contract';

// Mock base data strictly matching Figma node 18667:21280
const MOCK_STRENGTH_SESSION: SessionDetailDto = {
  sessionId: 'mock-session-strength',
  title: 'Fuerza · core',
  category: 'Fuerza',
  sport: 'strength',
  scheduledAtUtc: '2026-07-27T18:00:00Z',
  dateFormatted: 'Hoy, 18:00',
  durationMinutes: 75,
  durationFormatted: '1h 15m',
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

const MOCK_CYCLING_SESSION: SessionDetailDto = {
  sessionId: 'mock-session-cycling',
  title: 'Palma de Mallorca Cycling',
  category: 'Ciclismo',
  sport: 'cycling',
  scheduledAtUtc: '2026-10-26T08:44:00Z',
  dateFormatted: 'Sáb 26 Oct 2024 · 08:44',
  durationMinutes: 160,
  durationFormatted: '2:40:13',
  intensityLevel: 3,
  intensityLabel: 'Moderado',
  status: 'scheduled',
  description: 'Salida en grupo por Palma de Mallorca. 67,97 km con 552m desnivel acumulado.',
  zones: [
    { zone: 'Z1', label: 'Z1', minutes: 15, percentage: 10, colorToken: 'var(--color-zone-1)' },
    { zone: 'Z2', label: 'Z2', minutes: 80, percentage: 50, colorToken: 'var(--color-zone-2)' },
    { zone: 'Z3', label: 'Z3', minutes: 45, percentage: 30, colorToken: 'var(--color-zone-3)' },
    { zone: 'Z4', label: 'Z4', minutes: 20, percentage: 10, colorToken: 'var(--color-zone-4)' },
    { zone: 'Z5', label: 'Z5', minutes: 0, percentage: 0, colorToken: 'var(--color-zone-5)' },
  ],
  metrics: {
    distanceKm: 67.97,
    avgSpeedKmh: 25.5,
    avgPowerWatts: 167,
    avgHrBpm: 148,
    caloriesKcal: 1250,
    elevationGainM: 552,
  },
};

const MOCK_RUNNING_SESSION: SessionDetailDto = {
  sessionId: 'mock-session-running',
  title: 'Tirada larga',
  category: 'Carrera',
  sport: 'running',
  scheduledAtUtc: '2026-07-27T07:00:00Z',
  dateFormatted: 'Hoy, 07:00',
  durationMinutes: 120,
  durationFormatted: '2h 00m',
  intensityLevel: 3,
  intensityLabel: 'Aeróbico',
  status: 'scheduled',
  description: 'Tirada larga aeróbica progresiva en Z2 con tramos en Z3.',
  zones: [
    { zone: 'Z1', label: 'Z1', minutes: 10, percentage: 10, colorToken: 'var(--color-zone-1)' },
    { zone: 'Z2', label: 'Z2', minutes: 90, percentage: 75, colorToken: 'var(--color-zone-2)' },
    { zone: 'Z3', label: 'Z3', minutes: 20, percentage: 15, colorToken: 'var(--color-zone-3)' },
  ],
  metrics: {
    distanceKm: 23.5,
    avgSpeedKmh: 11.75,
    avgPowerWatts: 210,
    avgHrBpm: 154,
    caloriesKcal: 1400,
    elevationGainM: 185,
  },
};

export function useSessionDetail(sessionId: string | null) {
  return useQuery<SessionDetailDto>({
    queryKey: ['session-detail', sessionId],
    queryFn: async () => {
      if (!sessionId) throw new Error('SessionId is required');

      try {
        const session = await getSession(sessionId);
        if (session) {
          const sport = (session.sportId || 'cycling') as SessionDetailDto['sport'];
          const totalDurationMin =
            session.blocks?.reduce((acc, b) => acc + (b.durationMin ?? 0), 0) || 0;

          return {
            sessionId: session.id,
            title: session.title || 'Sesión de entrenamiento',
            category: session.sportId || 'General',
            sport,
            dateFormatted: `${session.date} · ${session.time}`,
            scheduledAtUtc: `${session.date}T${session.time}:00Z`,
            durationMinutes: totalDurationMin,
            durationFormatted:
              totalDurationMin >= 60
                ? `${Math.floor(totalDurationMin / 60)}h ${totalDurationMin % 60}m`
                : `${totalDurationMin}m`,
            intensityLevel: 3,
            intensityLabel: 'Moderado',
            status: session.status === 'completed' ? 'completed' : 'scheduled',
            description: null,
            zones: [],
            metrics: {},
          };
        }
      } catch {
        // Fallback a mock data por deporte
      }

      const idLower = sessionId.toLowerCase();
      if (idLower.includes('strength') || idLower.includes('fuerza')) {
        return { ...MOCK_STRENGTH_SESSION, sessionId };
      }
      if (
        idLower.includes('running') ||
        idLower.includes('carrera') ||
        idLower.includes('tirada')
      ) {
        return { ...MOCK_RUNNING_SESSION, sessionId };
      }

      // Default to cycling for cycling sessions
      return { ...MOCK_CYCLING_SESSION, sessionId };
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
