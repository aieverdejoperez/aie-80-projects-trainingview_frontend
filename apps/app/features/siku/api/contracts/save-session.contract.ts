// API contract — POST /api/sessions/save
// Persiste un draft de sesión completo y devuelve el `session_id` final.
//
// Migrado de `lib/api/contracts/r012-siku.contract.ts` en TV-527.
// ENDURECIDO strict-by-default (ver findings en `_shared.ts`). FRONTEND-FIRST:
// el backend no expone esta ruta; el contrato + mock son la spec ejecutable.
// El request es el `SessionDraftSchema` (ya `.strict()` en `_shared.ts`).

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

import { SessionDraftSchema } from './_shared';

export const SaveSessionRequestSchema = SessionDraftSchema;
export type SaveSessionRequest = z.infer<typeof SaveSessionRequestSchema>;

export const SaveSessionResponseSchema = z
  .object({
    ok: z.literal(true),
    session_id: z.string().min(1),
  })
  .strict();
export type SaveSessionResponse = z.infer<typeof SaveSessionResponseSchema>;

/**
 * POST sessions/save — persiste un draft de sesión completo.
 * Valida el draft out-bound (SessionDraftSchema) y parsea la respuesta strict.
 */
export async function postSaveSession(body: SaveSessionRequest): Promise<SaveSessionResponse> {
  const parsed = SaveSessionRequestSchema.parse(body);
  const response = await apiClient.post('sessions/save', { json: parsed }).json();
  return SaveSessionResponseSchema.parse(response);
}
