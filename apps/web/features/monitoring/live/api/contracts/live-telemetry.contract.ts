// API contract — monitoring/live/{pin} (visor público en vivo por PIN).
//
// Endpoint PÚBLICO (sin auth): la app de escritorio Windows publica telemetría
// ~1 Hz contra el backend; el visor solo hace GET + polling.
//
//   GET monitoring/live/{pin}
//     → 200 IntTelemetry (sesión activa)
//     → 404            (no hay sesión activa para ese PIN)
//
// Casing camelCase (tal cual lo emite el backend). El contrato Zod es la spec
// ejecutable del shape; getLiveTelemetry() traduce el 404 a `null` para que el
// visor distinga "sesión no encontrada / finalizada" de un error de red real.

import { apiClient } from '@/lib/api/client';
import { HTTPError } from 'ky';
import { z } from 'zod';

/** Telemetría en vivo de una sesión de entrenamiento monitorizada. */
export const LiveTelemetrySchema = z
  .object({
    power: z.number(),
    heartRate: z.number(),
    cadence: z.number(),
    smO2: z.number(),
    thb: z.number(),
    targetPower: z.number(),
    elapsedSeconds: z.number(),
    intervalIndex: z.number(),
    progress: z.number(),
    isRunning: z.boolean(),
    isPaused: z.boolean(),
  })
  // NO .strict(): el backend puede añadir campos; el visor solo lee los que usa.
  .passthrough();
export type LiveTelemetry = z.infer<typeof LiveTelemetrySchema>;

/**
 * GET monitoring/live/{pin} — telemetría en vivo. Devuelve `null` cuando el
 * backend responde 404 (no hay sesión activa para ese PIN). Cualquier otro
 * error (red, 5xx) se propaga para que la query lo trate como estado de error.
 */
export async function getLiveTelemetry(pin: string): Promise<LiveTelemetry | null> {
  try {
    const response = await apiClient.get(`monitoring/live/${encodeURIComponent(pin)}`).json();
    return LiveTelemetrySchema.parse(response);
  } catch (err) {
    if (err instanceof HTTPError && err.response.status === 404) {
      return null;
    }
    throw err;
  }
}
