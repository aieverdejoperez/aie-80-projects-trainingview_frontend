// API contract — GET /auth/email-status?email=...
//
// Devuelve el estado del email: available / pending_verification / registered.
// Usado por el form de registro (onBlur) para feedback inmediato sin esperar al
// submit final. Tres colores §2.2 SÍNTESIS.

import { z } from 'zod';

import { apiClient } from '@/lib/api/client';

export const AuthEmailStatusSchema = z
  .object({
    email: z.string().email(),
    status: z.enum(['available', 'pending_verification', 'registered']),
  })
  .strict();
export type AuthEmailStatus = z.infer<typeof AuthEmailStatusSchema>;

export async function authEmailStatusRequest(email: string): Promise<AuthEmailStatus> {
  const response = await apiClient
    .get(`auth/email-status?email=${encodeURIComponent(email)}`)
    .json();
  return AuthEmailStatusSchema.parse(response);
}
