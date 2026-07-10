// API contract: Backoffice auth REAL (BackofficeApi · AuthEndpoints.cs).
//
// ENDURECIDO strict-by-default (réplica del patrón de referencia
// apps/web/features/account/api/contracts/profile.contract.ts).
//
// ── Verdad del backend (read-only review) ───────────────────────────────────
//   REAL-BE · POST /api/v1/backoffice/auth/login → AuthSessionResponse (200) =
//     { userId, sessionId, accessToken, accessTokenExpiresAt, refreshTokenExpiresAt }
//     5 campos, todos requeridos, camelCase. refreshToken va en cookie httpOnly
//     (no en body). 403 Forbid si el rol no tiene backoffice access.
//     Fuente: backend/src/Apps/BackofficeApi/Endpoints/IdentityAccess/AuthEndpoints.cs.
//   REAL-BE · GET /api/v1/backoffice/me → UserAccessView (200) =
//     { userId, username, email, emailVerified, accountStatus, assignments[],
//       isSuperAdmin, hasBackofficeAccess }
//     Fuente: IdentityAccessMeEndpoints.cs + Access/Shared/UserAccessView.cs.
//   NOTA: accessTokenExpiresAt/refreshTokenExpiresAt son DateTimeOffset → ISO string.
//     Se valida con .min(1) (no .datetime()) por tolerancia al formato de serialización.

import {
  type AdminLoginRequest,
  AdminLoginRequestSchema,
} from '@/features/admin/api/contracts/auth-admin.contract';
import { apiClient } from '@shared/api';
import { z } from 'zod';

// TV-758: el login y logout pasan por /api/admin/session (server-side)
// para que tv_admin_sid se emita como cookie HttpOnly infalsificable.
const SESSION_ROUTE = '/api/admin/session';

export const BackofficeAuthSessionResponseSchema = z
  .object({
    userId: z.string().uuid(),
    sessionId: z.string().uuid(),
    accessToken: z.string().min(1),
    accessTokenExpiresAt: z.string().min(1),
    refreshTokenExpiresAt: z.string().min(1),
  })
  .strict();
export type BackofficeAuthSessionResponse = z.infer<typeof BackofficeAuthSessionResponseSchema>;

export const BackofficeAuthErrorResponseSchema = z
  .object({
    errorCode: z.string().min(1),
    errorMessage: z.string().min(1),
  })
  .strict();
export type BackofficeAuthErrorResponse = z.infer<typeof BackofficeAuthErrorResponseSchema>;

export const BackofficeAuthLoginResponseSchema = z.union([
  BackofficeAuthSessionResponseSchema,
  BackofficeAuthErrorResponseSchema,
]);
export type BackofficeAuthLoginResponse = z.infer<typeof BackofficeAuthLoginResponseSchema>;

const BackofficeRoleAssignmentSchema = z
  .object({
    roleCode: z.string().min(1),
    isVerified: z.boolean(),
    isActive: z.boolean(),
  })
  .strict();

export const BackofficeMeResponseSchema = z
  .object({
    userId: z.string().uuid(),
    username: z.string().min(1),
    email: z.string().email(),
    emailVerified: z.boolean(),
    accountStatus: z.string().min(1),
    assignments: z.array(BackofficeRoleAssignmentSchema),
    isSuperAdmin: z.boolean(),
    hasBackofficeAccess: z.boolean(),
  })
  .strict();
export type BackofficeMeResponse = z.infer<typeof BackofficeMeResponseSchema>;

export async function backofficeLoginRequest(
  body: AdminLoginRequest,
): Promise<BackofficeAuthLoginResponse> {
  const parsed = AdminLoginRequestSchema.parse(body);
  // TV-758: va por /api/admin/session (same-origin) para que el handler
  // server-side emita tv_admin_sid HttpOnly. Misma forma de respuesta que antes.
  const response = await fetch(SESSION_ROUTE, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(parsed),
  });
  const data = await response.json().catch(() => null);
  return BackofficeAuthLoginResponseSchema.parse(data);
}

export async function backofficeMeRequest(): Promise<BackofficeMeResponse> {
  const response = await apiClient.get('backoffice/me', { throwHttpErrors: false }).json();
  return BackofficeMeResponseSchema.parse(response);
}

export async function backofficeLogoutRequest(): Promise<void> {
  // TV-758: DELETE /api/admin/session expira tv_admin_sid HttpOnly + proxea logout al BE.
  // clearAccessToken() lo llama el callsite (session-store.ts o login-form.tsx).
  await fetch(SESSION_ROUTE, {
    method: 'DELETE',
    credentials: 'include',
  }).catch(() => undefined);
}
