// ─────────────────────────────────────────────────────────────────────────────
// AVISO: este fichero NO es solo de pruebas. Lo importan tres pestañas del modal de
// detalle de sesión que se sirven en producción, y dos de sus funciones DEVUELVEN ÉXITO
// SIN GUARDAR NADA:
//
//   · `useUpdateSessionBlocks`  → `{ success: true }` sin llamar a nadie.
//     La pestaña SIKU la usa en `persistBlocksToBackend`. El usuario ve «guardado» y al
//     recargar no hay nada. Además manda `sessionId: 'session-active'`, que es un texto
//     de relleno y no el id de ninguna sesión.
//   · `useApplyLibrarySession` → `{ success: true }` sin llamar a nadie.
//     La pestaña «Sesiones» la usa para aplicar una sesión de la biblioteca.
//
// Y por qué siguen aquí en vez de estar cableadas: existen los hooks de verdad en
// `../api/use-update-session-blocks.ts` y `../api/use-apply-library-session.ts`, pero
// pegan contra `PUT /api/v1/sessions/{id}/blocks` y `POST /api/v1/planning/programming/
// apply-session`, y NINGUNO DE LOS DOS EXISTE en el backend (barrido de todos los `Map*`
// de `backend/src/Apps/AppApi/Endpoints`: lo que hay es `POST/GET/PATCH training-sessions`
// y `GET/POST library/sessions`). Enchufarlos hoy solo cambia un éxito falso por un 404
// mudo, que no es mejor.
//
// Lo que hay que hacer, y no se ha hecho aquí porque es una decisión de producto:
// mapear el guardado de bloques al `PATCH training-sessions/{id}` que SÍ existe y que ya
// acepta `blocks` (ver `UpdateSessionRequestSchema`), con el id real de la sesión y con
// la forma `SessionBlockSchema` en vez de la forma de UI (`badgeText`, `zonesList`…).
// ─────────────────────────────────────────────────────────────────────────────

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
    // No llama a nadie: no hay endpoint de análisis por rango en el backend.
    mutate: (_args?: SessionTelemetryRangeArgs) => {
      /* sin backend al que llamar */
    },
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
    // ATENCIÓN: devuelve `{ success: true }` SIN GUARDAR NADA. Ver el aviso de cabecera.
    mutate: (...args: unknown[]) => {
      /* no persiste: no hay endpoint `apply-session` en el backend */
    },
    isPending: false,
  };
}
