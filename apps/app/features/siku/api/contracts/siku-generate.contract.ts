// API contract — POST /api/siku/generate
// Genera bloques de sesión desde un prompt natural (SIKU Session Editor).
//
// Migrado de `lib/api/contracts/r012-siku.contract.ts` en TV-527.
// ENDURECIDO strict-by-default (ver findings en `_shared.ts`). FRONTEND-FIRST:
// el backend no expone esta ruta; el contrato + mock son la spec ejecutable.

import { z } from 'zod';

import { SessionBlockSchema, SportSchema } from './_shared';

export const SikuGenerateRequestSchema = z
  .object({
    athlete_id: z.string().min(1),
    sport_id: SportSchema,
    specific_sport_id: z.string().optional(),
    prompt: z.string().min(3).max(2000),
    intensity_profile_id: z.string().optional(),
    material_profile_id: z.string().optional(),
  })
  .strict();
export type SikuGenerateRequest = z.infer<typeof SikuGenerateRequestSchema>;

export const SikuGenerateResponseSchema = z
  .object({
    reply: z.string(),
    blocks: z.array(SessionBlockSchema),
    total_distance_m: z.number().int().min(0),
    total_duration_min: z.number().int().min(0),
    warning: z.string().optional(),
  })
  .strict();
export type SikuGenerateResponse = z.infer<typeof SikuGenerateResponseSchema>;
