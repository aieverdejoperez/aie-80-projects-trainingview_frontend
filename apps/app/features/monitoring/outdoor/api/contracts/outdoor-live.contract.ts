// API contract — monitoring/outdoor/live (pantalla R018 · sesión outdoor en vivo).
//
// FRONTEND-FIRST: el backend (AppApi) NO expone esta ruta. El contrato Zod
// (.strict()) + el mock MSW SON la spec ejecutable. Casing camelCase.
//
// ⚠️ Shape PRELIMINAR — validar con diseño Laurent antes de conectar backend real.
//
// Endpoint:
//   GET monitoring/outdoor/live → OutdoorLiveResponse
//     `live` es null cuando no hay sesión activa (no se omite la clave).

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

/** Coordenada GPS de la sesión outdoor en curso. */
export const GpsPointSchema = z
  .object({
    lat: z.number(),
    lng: z.number(),
  })
  .strict();
export type GpsPoint = z.infer<typeof GpsPointSchema>;

/** Métricas en vivo de una sesión outdoor. */
export const OutdoorLiveMetricsSchema = z
  .object({
    hr: z.number().int().min(0).optional(),
    paceMinKm: z.number().min(0).optional(),
    speedKmh: z.number().min(0).optional(),
    powerW: z.number().int().min(0).optional(),
    distanceM: z.number().min(0),
    elapsedSec: z.number().int().min(0),
    gps: GpsPointSchema.optional(),
  })
  .strict();
export type OutdoorLiveMetrics = z.infer<typeof OutdoorLiveMetricsSchema>;

/** Sesión outdoor en curso (sessionId opcional hasta que el backend la asigna). */
export const OutdoorLiveSchema = z
  .object({
    sessionId: z.string().min(1).optional(),
    metrics: OutdoorLiveMetricsSchema,
  })
  .strict();
export type OutdoorLive = z.infer<typeof OutdoorLiveSchema>;

/** `live` = null cuando no hay sesión activa. */
export const OutdoorLiveResponseSchema = z
  .object({
    live: OutdoorLiveSchema.nullable(),
  })
  .strict();
export type OutdoorLiveResponse = z.infer<typeof OutdoorLiveResponseSchema>;

/** GET monitoring/outdoor/live — estado en vivo de la sesión outdoor. */
export async function getOutdoorLive(): Promise<OutdoorLiveResponse> {
  const response = await apiClient.get('monitoring/outdoor/live').json();
  return OutdoorLiveResponseSchema.parse(response);
}
