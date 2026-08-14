// API contract: Backoffice magic-link verify.
//
// Frontend-only contract que sigue el login real del Backoffice: al validar el
// token retorna la misma sesión que el login estricto y, ante errores, un
// mensaje genérico sin exponer causa.

import { z } from 'zod';

export const BackofficeMagicLinkVerifyRequestSchema = z
  .object({
    token: z.string().trim().min(1).max(4096),
  })
  .strict();
export type BackofficeMagicLinkVerifyRequest = z.infer<
  typeof BackofficeMagicLinkVerifyRequestSchema
>;

const BackofficeMagicLinkVerifySuccessRawSchema = z
  .object({
    userId: z.string().uuid(),
    sessionId: z.string().uuid(),
    accessToken: z.string().min(1).optional(),
    access_token: z.string().min(1).optional(),
    accessTokenExpiresAt: z.string().min(1).optional(),
    access_token_expires_at: z.string().min(1).optional(),
    refreshTokenExpiresAt: z.string().min(1).optional(),
    refresh_token_expires_at: z.string().min(1).optional(),
  })
  .strict();

const BackofficeMagicLinkVerifyTwoFactorRawSchema = z
  .object({
    ok: z.literal(true).optional(),
    requires_2fa: z.literal(true).optional(),
    requires2fa: z.literal(true).optional(),
    challenge: z.string().min(8),
    email_canonical: z.string().email().optional(),
    emailCanonical: z.string().email().optional(),
  })
  .strict();

const BackofficeMagicLinkVerifyErrorRawSchema = z
  .object({
    errorCode: z.string().min(1).optional(),
    error_code: z.string().min(1).optional(),
    errorMessage: z.string().min(1).optional(),
    error_message: z.string().min(1).optional(),
  })
  .strict();

function normalizeVerifySuccess(
  response: z.infer<typeof BackofficeMagicLinkVerifySuccessRawSchema>,
) {
  const accessToken = response.accessToken ?? response.access_token;
  const accessTokenExpiresAt = response.accessTokenExpiresAt ?? response.access_token_expires_at;
  const refreshTokenExpiresAt = response.refreshTokenExpiresAt ?? response.refresh_token_expires_at;

  if (!accessToken || !accessTokenExpiresAt || !refreshTokenExpiresAt) {
    throw new Error('Invalid magic-link verify response');
  }

  return {
    userId: response.userId,
    sessionId: response.sessionId,
    accessToken,
    accessTokenExpiresAt,
    refreshTokenExpiresAt,
  };
}

function normalizeVerifyTwoFactor(
  response: z.infer<typeof BackofficeMagicLinkVerifyTwoFactorRawSchema>,
) {
  return {
    requires2fa: true as const,
    challenge: response.challenge,
    emailCanonical: response.email_canonical ?? response.emailCanonical,
  };
}

function normalizeVerifyError(response: z.infer<typeof BackofficeMagicLinkVerifyErrorRawSchema>) {
  const errorCode = response.errorCode ?? response.error_code;
  const errorMessage = response.errorMessage ?? response.error_message;

  if (!errorCode || !errorMessage) {
    throw new Error('Invalid magic-link verify error response');
  }

  return {
    errorCode,
    errorMessage,
  };
}

export const BackofficeMagicLinkVerifyResponseSchema = z.union([
  BackofficeMagicLinkVerifySuccessRawSchema.transform(normalizeVerifySuccess),
  BackofficeMagicLinkVerifyTwoFactorRawSchema.transform(normalizeVerifyTwoFactor),
  BackofficeMagicLinkVerifyErrorRawSchema.transform(normalizeVerifyError),
]);
export type BackofficeMagicLinkVerifyResponse = z.infer<
  typeof BackofficeMagicLinkVerifyResponseSchema
>;

export async function backofficeMagicLinkVerifyRequest(
  body: BackofficeMagicLinkVerifyRequest,
): Promise<BackofficeMagicLinkVerifyResponse> {
  const parsed = BackofficeMagicLinkVerifyRequestSchema.parse(body);
  const response = await fetch('/api/admin/session', {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(parsed),
  });

  const data = await response.json().catch(() => null);
  return BackofficeMagicLinkVerifyResponseSchema.parse(data);
}
