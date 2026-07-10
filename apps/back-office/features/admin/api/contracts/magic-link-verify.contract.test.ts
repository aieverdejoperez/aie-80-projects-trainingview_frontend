import { describe, expect, it, vi } from 'vitest';

(vi.mock as unknown as (id: string, factory: () => unknown, options?: unknown) => void)(
  '@shared/api',
  () => ({ apiClient: { post: vi.fn() } }),
  { virtual: true },
);

import {
  BackofficeMagicLinkVerifyRequestSchema,
  BackofficeMagicLinkVerifyResponseSchema,
} from './magic-link-verify.contract';

describe('BackofficeMagicLinkVerifyRequestSchema', () => {
  it('trims the token payload', () => {
    expect(BackofficeMagicLinkVerifyRequestSchema.parse({ token: '  mock-token  ' })).toEqual({
      token: 'mock-token',
    });
  });
});

describe('BackofficeMagicLinkVerifyResponseSchema', () => {
  it('accepts a backoffice auth session response in camelCase', () => {
    expect(
      BackofficeMagicLinkVerifyResponseSchema.parse({
        userId: '00000000-0000-4000-8000-000000000001',
        sessionId: '00000000-0000-4000-8000-000000000002',
        accessToken: 'token',
        accessTokenExpiresAt: '2099-12-31T23:59:59.000Z',
        refreshTokenExpiresAt: '2099-12-31T23:59:59.000Z',
      }),
    ).toEqual({
      userId: '00000000-0000-4000-8000-000000000001',
      sessionId: '00000000-0000-4000-8000-000000000002',
      accessToken: 'token',
      accessTokenExpiresAt: '2099-12-31T23:59:59.000Z',
      refreshTokenExpiresAt: '2099-12-31T23:59:59.000Z',
    });
  });

  it('normalizes a backoffice auth session response in snake_case', () => {
    expect(
      BackofficeMagicLinkVerifyResponseSchema.parse({
        userId: '00000000-0000-4000-8000-000000000001',
        sessionId: '00000000-0000-4000-8000-000000000002',
        access_token: 'token',
        access_token_expires_at: '2099-12-31T23:59:59.000Z',
        refresh_token_expires_at: '2099-12-31T23:59:59.000Z',
      }),
    ).toEqual({
      userId: '00000000-0000-4000-8000-000000000001',
      sessionId: '00000000-0000-4000-8000-000000000002',
      accessToken: 'token',
      accessTokenExpiresAt: '2099-12-31T23:59:59.000Z',
      refreshTokenExpiresAt: '2099-12-31T23:59:59.000Z',
    });
  });

  it('accepts the backend error response in camelCase', () => {
    expect(
      BackofficeMagicLinkVerifyResponseSchema.parse({
        errorCode: 'invalid_magic_link',
        errorMessage: 'Acceso no valido.',
      }),
    ).toEqual({
      errorCode: 'invalid_magic_link',
      errorMessage: 'Acceso no valido.',
    });
  });

  it('normalizes the backend error response from snake_case', () => {
    expect(
      BackofficeMagicLinkVerifyResponseSchema.parse({
        error_code: 'invalid_magic_link',
        error_message: 'Acceso no valido.',
      }),
    ).toEqual({
      errorCode: 'invalid_magic_link',
      errorMessage: 'Acceso no valido.',
    });
  });
});
