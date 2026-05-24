// API contract — POST /api/siku/refine
// Ajusta los bloques de una sesión existente con un prompt adicional.
//
// Migrado de `lib/api/contracts/r012-siku.contract.ts` en TV-527.

import { z } from 'zod';

import { SessionBlockSchema } from './_shared';
import { SikuGenerateResponseSchema } from './siku-generate.contract';

export const SikuRefineRequestSchema = z.object({
  draft_id: z.string(),
  prompt: z.string().min(3).max(2000),
  current_blocks: z.array(SessionBlockSchema),
});
export type SikuRefineRequest = z.infer<typeof SikuRefineRequestSchema>;

// La forma de la respuesta de refine es idéntica a la de generate.
export const SikuRefineResponseSchema = SikuGenerateResponseSchema;
export type SikuRefineResponse = z.infer<typeof SikuRefineResponseSchema>;
