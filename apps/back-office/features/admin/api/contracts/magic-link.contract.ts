// API contract: Backoffice magic-link request.
//
// FE model en camelCase, con tolerancia de lectura a snake_case durante la
// alineación progresiva contra backend.

import { apiClient } from '@shared/api';
import { z } from 'zod';

export const BackofficeMagicLinkRequestSchema = z
  .object({
    email: z.string().trim().email().max(254),
  })
  .strict();
export type BackofficeMagicLinkRequest = z.infer<typeof BackofficeMagicLinkRequestSchema>;

const BackofficeMagicLinkResponseRawSchema = z
  .object({
    sent: z.boolean(),
    expires_at: z.string().min(1).optional(),
    expiresAt: z.string().min(1).optional(),
    cooldown_seconds: z.number().int().positive().optional(),
    cooldownSeconds: z.number().int().positive().optional(),
    verification_token: z.string().min(1).optional(),
    verificationToken: z.string().min(1).optional(),
  })
  .strict();

export const BackofficeMagicLinkResponseSchema = BackofficeMagicLinkResponseRawSchema.transform(
  (response) => {
    const expiresAt = response.expires_at ?? response.expiresAt;
    const cooldownSeconds = response.cooldown_seconds ?? response.cooldownSeconds;
    const verificationToken = response.verification_token ?? response.verificationToken;

    if (response.sent && (!expiresAt || !cooldownSeconds)) {
      throw new Error('Invalid magic-link response');
    }

    return {
      sent: response.sent,
      expiresAt,
      cooldownSeconds,
      verificationToken,
    };
  },
);
export type BackofficeMagicLinkResponse = z.infer<typeof BackofficeMagicLinkResponseSchema>;

export async function backofficeMagicLinkRequest(
  body: BackofficeMagicLinkRequest,
): Promise<BackofficeMagicLinkResponse> {
  const parsed = BackofficeMagicLinkRequestSchema.parse(body);
  const response = await apiClient
    .post('backoffice/auth/magic-link', {
      json: parsed,
      throwHttpErrors: false,
    })
    .json();
  return BackofficeMagicLinkResponseSchema.parse(response);
}
