// API contract — POST /auth/magic-verify (callback del magic-link de LOGIN, TV-131/TV-512).
//
// Flujo: el email lleva un link `…/auth/login/magic-link/verify/{token}`. El FE
// canjea el token contra el backend; éste valida, setea las cookies httpOnly de
// sesión (refreshToken NO viaja en el body) y devuelve la MISMA sesión que login
// (AuthSessionResponse). Si el token es inválido/caducado responde 400/410.
//
// snake_case en el request; la response reutiliza el schema de sesión canónico de
// login (AuthLoginResponseSchema → AuthSessionResponse) para no duplicar contrato.

import { normalizeApiError } from '@/lib/api/api-error';
import { apiClient } from '@/lib/api/client';

import { z } from 'zod';

import { type AuthLoginResponse, AuthLoginResponseSchema } from './_shared';

// ═══════════════════════════════════════════════════════════════════════════
// POST /auth/magic-verify — canjea el token del email por una sesión.
// ═══════════════════════════════════════════════════════════════════════════

export const AuthMagicVerifyRequestSchema = z.object({
  token: z.string().min(1),
});
export type AuthMagicVerifyRequest = z.infer<typeof AuthMagicVerifyRequestSchema>;

// Response = la MISMA sesión que login. Reutilizamos el schema canónico (union
// sesión | reto 2FA, normalizado al tipo de salida snake_case de login).
export { AuthLoginResponseSchema as AuthMagicVerifyResponseSchema };
export type AuthMagicVerifyResponse = AuthLoginResponse;

export async function magicVerifyRequest(
  body: AuthMagicVerifyRequest,
): Promise<AuthMagicVerifyResponse> {
  const parsed = AuthMagicVerifyRequestSchema.parse(body);
  try {
    const response = await apiClient.post('auth/magic-verify', { json: parsed }).json();
    return AuthLoginResponseSchema.parse(response);
  } catch (error) {
    throw await normalizeApiError(error);
  }
}
