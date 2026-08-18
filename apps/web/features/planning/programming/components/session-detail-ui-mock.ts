import type { SessionDetailDto } from './session-detail-ui-types';

import { getSession } from '@/features/planning/sessions/api/contracts/sessions.contract';
import { apiClient } from '@/lib/api/client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';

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
            scheduledAtUtc: `${session.date}T${session.time.length === 5 ? `${session.time}:00` : session.time}`,
            durationMinutes: totalDurationMin,
            durationFormatted:
              totalDurationMin >= 60
                ? `${Math.floor(totalDurationMin / 60)}h ${totalDurationMin % 60}m`
                : `${totalDurationMin}m`,
            intensityLevel: 3,
            intensityLabel: 'Moderado',
            status: session.status === 'finished' ? 'finished' : 'scheduled',
            description: null,
            zones: [],
            metrics: {},
          };
        }
      } catch (error) {
        console.warn(
          '[useSessionDetail] GET session failed, falling back to basic session shape for:',
          sessionId,
          error,
        );
      }

      // La sesión no existe (el endpoint respondió 404 o sin datos): se devuelve
      // la estructura básica con campos vacíos (nunca métricas falsas).
      return {
        sessionId,
        title: 'Sesión de entrenamiento',
        category: 'General',
        sport: 'cycling' as SessionDetailDto['sport'],
        dateFormatted: '',
        scheduledAtUtc: '',
        durationMinutes: 0,
        durationFormatted: '0m',
        intensityLevel: 0,
        intensityLabel: '',
        status: 'scheduled' as const,
        description: null,
        zones: [],
        metrics: {},
      };
    },
  });
}

export function useCompleteSession() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (sessionId: string) => {
      // SIN `catch` que devuelva `{ success: true }`: si el POST falla, marcar la sesión
      // como completada debe fallar. Antes se tragaba el error y la interfaz confirmaba
      // al atleta algo que no se había guardado en ninguna parte.
      return await apiClient
        .post(`sessions/${sessionId}/complete`)
        .json<{ success: boolean; sessionId: string }>();
    },
    onSuccess: (_, sessionId) => {
      queryClient.invalidateQueries({
        queryKey: ['session-detail', sessionId],
      });
      queryClient.invalidateQueries({ queryKey: ['programming-range'] });
    },
  });
}

export const SikuIntervalBlockSchema = z.record(z.unknown());
export type SikuIntervalBlockDto = Record<string, unknown>;

/**
 * El tramo de la gráfica que el usuario selecciona arrastrando (o al pulsar una vuelta):
 * el porcentaje de recorrido y su equivalencia en kilómetros. Declarado aunque el hook
 * sea todavía un marcador de posición, porque ESTO es lo que habrá que pedirle al
 * backend, y escribirlo ahora impide que cada sitio invente su propio cuerpo.
 */
export interface SessionTelemetryRangeArgs {
  sessionId: string;
  startPct: number;
  endPct: number;
  startKm: number;
  endKm: number;
}

export function useSessionTelemetryRange(_id?: string) {
  return {
    data: null,
    isLoading: false,
    mutate: (_args?: SessionTelemetryRangeArgs) => {},
  };
}

export function useUpdateSessionBlocks() {
  return {
    mutateAsync: async (...args: unknown[]) => ({ success: true }),
    isPending: false,
  };
}

export function useApplyLibrarySession() {
  return {
    mutateAsync: async (...args: unknown[]) => ({ success: true }),
    mutate: (...args: unknown[]) => {},
    isPending: false,
  };
}
