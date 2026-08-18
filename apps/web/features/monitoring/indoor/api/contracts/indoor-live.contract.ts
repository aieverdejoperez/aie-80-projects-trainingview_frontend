// API contract — monitoring/indoor/live (pantalla R019 · sesión indoor en vivo).
//
// FRONTEND-FIRST: el backend (AppApi) NO expone esta ruta. El contrato Zod
// (.strict()) + el mock MSW SON la spec ejecutable. Casing camelCase.
//
// ⚠️ Shape PRELIMINAR — validar con diseño Laurent antes de conectar backend real.
//
// Endpoint:
//   GET monitoring/indoor/live → IndoorLiveResponse
//     `live` es null cuando no hay sesión activa (no se omite la clave).

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

/** Métricas en vivo de una sesión indoor (rodillo / cinta). */
export const IndoorLiveMetricsSchema = z
  .object({
    hr: z.number().int().min(0).optional(),
    powerW: z.number().int().min(0).optional(),
    cadenceRpm: z.number().int().min(0).optional(),
    distanceM: z.number().min(0),
    elapsedSec: z.number().int().min(0),
  })
  .strict();
export type IndoorLiveMetrics = z.infer<typeof IndoorLiveMetricsSchema>;

/** Sesión indoor en curso (sessionId opcional hasta que el backend la asigna). */
export const IndoorLiveSchema = z
  .object({
    sessionId: z.string().min(1).optional(),
    metrics: IndoorLiveMetricsSchema,
  })
  .strict();
export type IndoorLive = z.infer<typeof IndoorLiveSchema>;

/** `live` = null cuando no hay sesión activa. */
export const IndoorLiveResponseSchema = z
  .object({
    live: IndoorLiveSchema.nullable(),
  })
  .strict();
export type IndoorLiveResponse = z.infer<typeof IndoorLiveResponseSchema>;

/** GET monitoring/indoor/live — estado en vivo de la sesión indoor. */
export async function getIndoorLive(): Promise<IndoorLiveResponse> {
  const response = await apiClient.get('monitoring/indoor/live').json();
  return IndoorLiveResponseSchema.parse(response);
}
