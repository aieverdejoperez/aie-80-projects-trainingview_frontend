// Web adapter: delegates to existing Railway API contracts via ky HTTP client.
// Drop-in implementation of AuthRepository for the Next.js app.

import type { AuthRepository } from '@tv/data';
import type {
  AuthCurrentUser,
  AuthLoginRequest,
  AuthLoginResponse,
  AuthMagicLinkRequest,
  AuthRecoveryRequest,
  AuthRegisterRequest,
} from '@tv/types/auth';
import ky from 'ky';

const API_BASE = process.env['NEXT_PUBLIC_API_URL'] ?? '';

const client = ky.create({ prefixUrl: API_BASE, credentials: 'include', retry: 0 });

export const webAuthAdapter: AuthRepository = {
  login: (input: AuthLoginRequest): Promise<AuthLoginResponse> =>
    client.post('api/v1/auth/login', { json: input }).json(),

  logout: (): Promise<void> =>
    client.post('api/v1/auth/logout').then(() => undefined),

  register: (input: AuthRegisterRequest): Promise<void> =>
    client.post('api/v1/auth/register', { json: input }).then(() => undefined),

  getCurrentUser: (): Promise<AuthCurrentUser> =>
    client.get('api/v1/auth/me').json(),

  sendMagicLink: (input: AuthMagicLinkRequest): Promise<void> =>
    client.post('api/v1/auth/magic-link', { json: input }).then(() => undefined),

  sendRecoveryEmail: (input: AuthRecoveryRequest): Promise<void> =>
    client.post('api/v1/auth/recovery', { json: input }).then(() => undefined),

  verifyTwoFa: (challengeToken: string, code: string): Promise<AuthLoginResponse> =>
    client.post('api/v1/auth/2fa/verify', { json: { challengeToken, code } }).json(),
};
