// API contract - ASISTENTE DE SESIONES (generación de una sesión a partir de un prompt).
//
// Ruta:
//   POST training-sessions/assistant/generate
//
// La respuesta devuelve el id de la sesión generada para que la UI pueda navegar a su
// editor. Hoy la pantalla vuelve al listado porque ese enrutado aún no está cableado.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

export const GenerateSessionRequestSchema = z.object({
  /** Texto libre del usuario describiendo la sesión que quiere. */
  prompt: z.string().min(1),
  /** Temporada en cuyo contexto se genera la sesión. */
  seasonSlug: z.string().min(1),
  /**
   * Distribución de carga objetivo del mesociclo activo, si la hay.
   * Se envía al asistente para que avise si la sesión pedida lo rompe.
   */
  targetLoadDistribution: z
    .object({
      n: z.number(),
      c: z.number(),
      m: z.number(),
    })
    .optional(),
  /**
   * Zonas topológicas del atleta para que la IA entienda el perfil fisiológico
   * y sea capaz de inferir ritmos (paces) a partir de intenciones de zonas, o viceversa.
   */
  topologicalBands: z
    .array(
      z.object({
        label: z.string(),
        unit: z.enum(['w', 'bpm', 'pace', 'speed']),
        value_min: z.number().nullable(),
        value_max: z.number().nullable(),
      }),
    )
    .optional(),
});

export type GenerateSessionRequest = z.infer<typeof GenerateSessionRequestSchema>;

export const GenerateSessionResponseSchema = z
  .object({
    sessionId: z.string(),
  })
  .strict();

export type GenerateSessionResponse = z.infer<typeof GenerateSessionResponseSchema>;

export async function generateSessionFromPrompt(
  body: GenerateSessionRequest,
): Promise<GenerateSessionResponse> {
  const response = await apiClient
    .post('training-sessions/assistant/generate', {
      json: GenerateSessionRequestSchema.parse(body),
    })
    .json();

  return GenerateSessionResponseSchema.parse(response);
}
