// API contract — GET /auth/me (R07 + cualquier ruta protegida).
//
// Migrado de `lib/api/contracts/auth.contract.ts` en TV-527.

import { apiClient } from '@/lib/api/client';

import { type AuthCurrentUser, AuthCurrentUserResponseSchema } from './_shared';

export async function currentUserRequest(): Promise<AuthCurrentUser> {
  const response = await apiClient.get('auth/me').json();
  return AuthCurrentUserResponseSchema.parse(response);
}
