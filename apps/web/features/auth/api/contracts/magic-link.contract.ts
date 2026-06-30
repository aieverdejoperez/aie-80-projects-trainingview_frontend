// API contract — POST /auth/magic-link (R01.C03).
// Anti-enum: backend devuelve la misma respuesta exista el email o no.
//
// Migrado de `lib/api/contracts/auth.contract.ts` en TV-527.

import { z } from 'zod';

import { normalizeApiError } from '@/lib/api/api-error';
import { apiClient } from '@/lib/api/client';

export const AuthMagicLinkRequestSchema = z.object({
  email: z.string().email(),
});
export type AuthMagicLinkRequest = z.infer<typeof AuthMagicLinkRequestSchema>;

export const AuthMagicLinkResponseSchema = z
  .object({
    sent: z.boolean(),
    expires_at: z.string().datetime({ offset: true }).optional(),
    expiresAt: z.string().datetime({ offset: true }).optional(),
    cooldown_seconds: z.number().int().positive().optional(),
    cooldownSeconds: z.number().int().positive().optional(),
  })
  .transform((response) => {
    const expires_at = response.expires_at ?? response.expiresAt;
    const cooldown_seconds = response.cooldown_seconds ?? response.cooldownSeconds;

    if (!expires_at || !cooldown_seconds) {
      throw new Error('Invalid magic link response');
    }

    return {
      sent: response.sent,
      expires_at,
      cooldown_seconds,
    };
  });
export type AuthMagicLinkResponse = z.infer<typeof AuthMagicLinkResponseSchema>;

export async function magicLinkRequest(body: AuthMagicLinkRequest): Promise<AuthMagicLinkResponse> {
  const parsed = AuthMagicLinkRequestSchema.parse(body);
  try {
    const response = await apiClient.post('auth/magic-link', { json: parsed }).json();
    return AuthMagicLinkResponseSchema.parse(response);
  } catch (error) {
    throw await normalizeApiError(error);
  }
}
