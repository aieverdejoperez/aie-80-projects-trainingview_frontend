// API contracts — RESULTADO de actividad (R12 / TV-863).
//
// Ruta de escritura de training.session_results. Subrecurso en singular porque la
// cardinalidad resultado:actividad es 1:1 (índice único desde Init):
//   POST   /api/v1/activities/{activityId}/result → 201 ActivityResultView
//   DELETE /api/v1/activities/{activityId}/result → 204 (la actividad vuelve a
//          `planned` derivado en la siguiente lectura del calendario)
//
// Verdad del backend (tv-be-resultado, ActivityResultEndpoints.cs):
//   RecordActivityResultRequest: rpe, durationMin, distanceM, notes — TODOS opcionales;
//     un cuerpo vacío es válido y significa "la hice".
//   ActivityResultDto: activityId, recordedAtUtc, rpe?, durationMin?, distanceM?,
//     notes?, status. Los opcionales se OMITEN cuando no tienen valor (JsonIgnore
//     WhenWritingNull propiedad a propiedad): por eso aquí son `.optional()` y JAMÁS
//     `.nullable()` — un null serializado es un bug del backend y debe tumbar el parse.
//   status es siempre "completed": eco de la derivación (session_result_id is not null)
//     para que el FE actualice sin refetch completo.
//
// Errores (sobre {errorCode, errorMessage}, switch explícito en el endpoint):
//   activity_not_found · 404 — no existe o es de otro usuario (indistinguibles)
//   result_already_exists · 409 — la actividad ya tiene resultado
//   result_not_found · 404 — DELETE sin resultado previo
//   validation_failed · 400 — rpe fuera de 1-10, durationMin ≤ 0, distanceM < 0,
//     notes > 2000
//
// La LECTURA no tiene endpoint propio: viaja en la proyección del calendario
// (ampliación de DTO declarada en R10-calendario). Sin GET aquí, a propósito.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

// ─── RecordActivityResult — POST /activities/{activityId}/result ───────────────
// Todos los campos opcionales: un resultado sin métricas es válido y significa
// "la hice", que es lo único que la quick action del calendario puede afirmar.

export const RecordActivityResultRequestSchema = z
  .object({
    /** Esfuerzo percibido, catálogo estático 1-10. */
    rpe: z.number().int().min(1).max(10).optional(),
    /** Duración real ejecutada, minutos enteros > 0. */
    durationMin: z.number().int().positive().optional(),
    /** Distancia real en metros, entero no negativo. */
    distanceM: z.number().int().min(0).optional(),
    /** Notas libres del deportista; persiste en raw_input. */
    notes: z.string().max(2000).optional(),
  })
  .strict();
export type RecordActivityResultRequest = z.infer<typeof RecordActivityResultRequestSchema>;

/** Respuesta 201 (ActivityResultDto). Opcionales OMITIDOS, nunca null. */
export const ActivityResultViewSchema = z
  .object({
    activityId: z.string().uuid(),
    /** ISO-8601 UTC (el backend serializa con sufijo Z, precisión de segundos). */
    recordedAtUtc: z.string().datetime({ offset: true }),
    rpe: z.number().int().min(1).max(10).optional(),
    durationMin: z.number().int().positive().optional(),
    distanceM: z.number().int().min(0).optional(),
    notes: z.string().max(2000).optional(),
    /** Eco de la derivación: siempre completed. */
    status: z.literal('completed'),
  })
  .strict();
export type ActivityResultView = z.infer<typeof ActivityResultViewSchema>;

export async function recordActivityResultRequest(
  activityId: string,
  body: RecordActivityResultRequest = {},
): Promise<ActivityResultView> {
  const response = await apiClient.post(`activities/${activityId}/result`, { json: body }).json();
  return ActivityResultViewSchema.parse(response);
}

// ─── RemoveActivityResult — DELETE /activities/{activityId}/result ─────────────
// Retirar un resultado registrado por error. Reversibilidad deliberada: el
// resultado manual es una declaración del deportista, corregible. 204 sin cuerpo.

export async function removeActivityResultRequest(activityId: string): Promise<void> {
  await apiClient.delete(`activities/${activityId}/result`);
}
