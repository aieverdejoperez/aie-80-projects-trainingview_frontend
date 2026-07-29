import type { SessionDetailDto } from './session-detail-ui-types';

export const MOCK_STRENGTH_SESSION: SessionDetailDto = {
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

export const MOCK_CYCLING_SESSION: SessionDetailDto = {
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

export const MOCK_RUNNING_SESSION: SessionDetailDto = {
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

export function getMockSessionDetail(sessionId: string | null): SessionDetailDto | undefined {
  if (!sessionId) return undefined;

  const idLower = sessionId.toLowerCase();
  if (idLower.includes('strength') || idLower.includes('fuerza')) {
    return { ...MOCK_STRENGTH_SESSION, sessionId };
  }
  if (idLower.includes('running') || idLower.includes('carrera') || idLower.includes('tirada')) {
    return { ...MOCK_RUNNING_SESSION, sessionId };
  }

  // Default to cycling for cycling sessions
  return { ...MOCK_CYCLING_SESSION, sessionId };
}
export function useSessionTelemetryRange(sessionId?: string) {
  return {
    mutate: (args: unknown, options?: { onSuccess?: (data: unknown) => void }) => {
      options?.onSuccess?.({
        sessionId: sessionId ?? 'mock',
        label: 'Selected Range',
        durationFormatted: '15m 00s',
        startKm: 0,
        endKm: 5,
        avgSpeedKmh: 20,
        avgPowerWatts: 150,
        avgHrBpm: 140,
      });
    },
    isPending: false,
  };
}

export function useSaveLibrarySession() {
  return { mutateAsync: async (...args: unknown[]) => ({ id: 'new-id' }), isPending: false };
}

export function useUpdateSessionBlocks() {
  return { mutateAsync: async (...args: unknown[]) => ({ success: true }), isPending: false };
}

export function useApplyLibrarySession() {
  return {
    mutateAsync: async (...args: unknown[]) => ({ success: true }),
    mutate: (...args: unknown[]) => {},
    isPending: false,
  };
}
import { z } from 'zod';
// `unknown[]` y no `any[]`: el resto del mock ya modela el payload como datos opacos
// (`Record<string, unknown>`, `z.record(z.unknown())`) y un `any` aquí desactivaría el
// chequeo en el único sitio que lo consume.
export type SaveLibrarySessionDto = Record<string, unknown> & { blocks?: unknown[] };
export const SaveLibrarySessionSchema = z.record(z.unknown());
export const SikuIntervalBlockSchema = z.record(z.unknown());
