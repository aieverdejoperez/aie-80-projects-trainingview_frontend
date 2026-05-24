// API contract — POST /auth/login (R002.C001 default + R002.C002 error states).
//
// Migrado de `lib/api/contracts/auth.contract.ts` en TV-527.

import { z } from 'zod';

import { normalizeApiError } from '@/lib/api/api-error';
import { apiClient } from '@/lib/api/client';

import {
  AuthInitialIntentSchema,
  type AuthLoginResponse,
  AuthSessionEnvelopeSchema,
  normalizeSessionEnvelope,
} from './_shared';

export const AuthLoginRequestSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  remember: z.boolean().default(false),
  initial_intent: AuthInitialIntentSchema.optional(),
});
export type AuthLoginRequest = z.infer<typeof AuthLoginRequestSchema>;

export const AuthLoginResponseSchema =
  AuthSessionEnvelopeSchema.transform(normalizeSessionEnvelope);
export type { AuthLoginResponse };

export async function loginRequest(body: AuthLoginRequest): Promise<AuthLoginResponse> {
  const parsed = AuthLoginRequestSchema.parse(body);
  try {
    const response = await apiClient
      .post('auth/login', {
        json: {
          email: parsed.email,
          password: parsed.password,
          remember: parsed.remember,
          initialIntent: parsed.initial_intent ?? 'athlete',
        },
      })
      .json();
    return AuthLoginResponseSchema.parse(response);
  } catch (error) {
    throw await normalizeApiError(error);
  }
}
