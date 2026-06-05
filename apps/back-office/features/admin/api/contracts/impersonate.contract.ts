// API contract: Impersonate read-only 30min (ADR admin-003).
// Token JWT con scope 'view_only' · backend bloquea cualquier mutation con este token.

import { apiClient } from '@shared/api';
import { z } from 'zod';

export const ImpersonateStartRequestSchema = z.object({
  target_user_id: z.string().uuid(),
  reason: z.string().min(20).max(500),
});
export type ImpersonateStartRequest = z.infer<typeof ImpersonateStartRequestSchema>;

const ImpersonateStartSuccessSchema = z.object({
  ok: z.literal(true),
  scoped_token: z.string().min(8),
  expires_at: z.string().datetime(),
  target: z.object({
    id: z.string().uuid(),
    email: z.string().email(),
    name: z.string(),
    role: z.string(),
  }),
});
export type ImpersonateStartSuccess = z.infer<typeof ImpersonateStartSuccessSchema>;

const ImpersonateErrorSchema = z.object({
  ok: z.literal(false),
  code: z.enum([
    'forbidden_target_role', // ej. media_ops impersona a coach
    'forbidden_super_admin', // nadie impersona super_admin
    'step_up_required', // falta 2FA step-up reciente (cookie)
    'reason_too_short', // motivo <20 chars
    'rate_limited',
    'invalid_target', // user no existe o disabled
  ]),
  message: z.string(),
});

export const ImpersonateStartResponseSchema = z.discriminatedUnion('ok', [
  ImpersonateStartSuccessSchema,
  ImpersonateErrorSchema,
]);
export type ImpersonateStartResponse = z.infer<typeof ImpersonateStartResponseSchema>;

export async function impersonateStartRequest(
  body: ImpersonateStartRequest,
): Promise<ImpersonateStartResponse> {
  const parsed = ImpersonateStartRequestSchema.parse(body);
  const response = await apiClient
    .post('backoffice/impersonate/start', {
      json: parsed,
      throwHttpErrors: false,
    })
    .json();
  return ImpersonateStartResponseSchema.parse(response);
}

export async function impersonateEndRequest(): Promise<{ ok: boolean }> {
  const response = (await apiClient
    .post('backoffice/impersonate/end', { throwHttpErrors: false })
    .json()) as { ok: boolean };
  return response;
}
