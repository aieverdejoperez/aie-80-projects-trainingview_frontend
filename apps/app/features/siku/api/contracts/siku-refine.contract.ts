// API contract — POST /api/siku/refine
// Ajusta los bloques de una sesión existente con un prompt adicional.
//
// Migrado de `lib/api/contracts/r012-siku.contract.ts` en TV-527.
// ENDURECIDO strict-by-default (ver findings en `_shared.ts`). FRONTEND-FIRST:
// el backend no expone esta ruta; el contrato + mock son la spec ejecutable.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

import { SessionBlockSchema } from './_shared';
import { SikuGenerateResponseSchema } from './siku-generate.contract';

export const SikuRefineRequestSchema = z
  .object({
    draft_id: z.string().min(1),
    prompt: z.string().min(3).max(2000),
    current_blocks: z.array(SessionBlockSchema),
  })
  .strict();
export type SikuRefineRequest = z.infer<typeof SikuRefineRequestSchema>;

// La forma de la respuesta de refine es idéntica a la de generate.
export const SikuRefineResponseSchema = SikuGenerateResponseSchema;
export type SikuRefineResponse = z.infer<typeof SikuRefineResponseSchema>;

/**
 * POST siku/refine — ajusta los bloques de una sesión existente con un prompt.
 * Valida la request out-bound y parsea la respuesta IA con el schema strict.
 */
export async function postSikuRefine(body: SikuRefineRequest): Promise<SikuRefineResponse> {
  const parsed = SikuRefineRequestSchema.parse(body);
  const response = await apiClient.post('siku/refine', { json: parsed }).json();
  return SikuRefineResponseSchema.parse(response);
}
