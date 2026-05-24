// API contract — POST /api/sessions/save
// Persiste un draft de sesión completo y devuelve el `session_id` final.
//
// Migrado de `lib/api/contracts/r012-siku.contract.ts` en TV-527.

import { z } from 'zod';

import { SessionDraftSchema } from './_shared';

export const SaveSessionRequestSchema = SessionDraftSchema;
export type SaveSessionRequest = z.infer<typeof SaveSessionRequestSchema>;

export const SaveSessionResponseSchema = z.object({
  ok: z.literal(true),
  session_id: z.string(),
});
export type SaveSessionResponse = z.infer<typeof SaveSessionResponseSchema>;
