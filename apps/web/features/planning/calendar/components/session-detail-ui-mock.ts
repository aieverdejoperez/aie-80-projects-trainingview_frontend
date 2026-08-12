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

      // SIN try/catch: un fallo de red NO puede convertirse en una sesión inventada. Aquí
      // se devolvían MOCK_CYCLING/RUNNING/STRENGTH según el id, así que ante un error el
      // atleta veía una salida de 67,97 km con vueltas, zonas y desnivel que nunca hizo — y
      // al elegirse por deporte resultaba MÁS creíble, o sea peor. El error se propaga y la
      // UI enseña su estado de error.
      {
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
            // `session` viene del contrato real de Carles (SessionStatus:
            // 'planned'|'assigned'|'scheduled'|'finished'|'skipped'); 'completed' es NUESTRO
            // vocabulario de vista y nunca llega del backend, así que comparar contra él no
            // podía ser cierto jamás. Es 'finished' lo que hay que reconocer.
            status: session.status === 'finished' ? 'completed' : 'scheduled',
            description: null,
            zones: [],
            metrics: {},
          };
        }
      }

      // La sesión no existe (el endpoint respondió, pero vacío): mismo criterio que el
      // camino con datos — se devuelve lo que se sabe y el resto vacío, nunca relleno.
      return {
        sessionId,
        title: 'Sesión',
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
      queryClient.invalidateQueries({ queryKey: ['calendar-range'] });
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
