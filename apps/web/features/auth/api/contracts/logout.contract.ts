// API contract — POST /auth/logout (R06, R07).
//
// Migrado de `lib/api/contracts/auth.contract.ts` en TV-527.

import { apiClient } from '@/lib/api/client';

export async function logoutRequest(): Promise<void> {
  await apiClient.post('auth/logout');
}
