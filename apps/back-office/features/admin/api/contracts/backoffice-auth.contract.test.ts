import { describe, expect, it, vi } from 'vitest';

(vi.mock as unknown as (id: string, factory: () => unknown, options?: unknown) => void)(
  '@shared/api',
  () => ({ apiClient: { post: vi.fn() } }),
  { virtual: true },
);

import {
  BackofficeAuthLoginResponseSchema,
  BackofficePasswordRecoveryResponseSchema,
  BackofficeRecoveryConfirmResponseSchema,
  BackofficeSsoCallbackRequestSchema,
  backofficeSsoCallbackRequest,
} from './backoffice-auth.contract';

describe('BackofficeAuthLoginResponseSchema', () => {
  it('accepts a 2FA challenge payload from the backend', () => {
    expect(
      BackofficeAuthLoginResponseSchema.parse({
        ok: true,
        requires_2fa: true,
        challenge: 'challenge-token',
      }),
    ).toEqual({
      ok: true,
      requires_2fa: true,
      challenge: 'challenge-token',
    });
  });
});

describe('BackofficeSsoCallbackResponseSchema', () => {
  it('accepts the SSO 2FA challenge payload', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ requires_2fa: true, challenge: 'challenge-token' }), {
        status: 200,
      }),
    );

    await expect(
      backofficeSsoCallbackRequest({
        provider: 'google',
        code: 'oauth-code',
        state: 'oauth-state',
        intent: 'login',
      }),
    ).resolves.toEqual({ requires_2fa: true, challenge: 'challenge-token' });
    expect(fetchMock).toHaveBeenCalled();
  });
});
describe('BackofficeSsoCallbackRequestSchema', () => {
  it('requires the login intent in camelCase', () => {
    expect(
      BackofficeSsoCallbackRequestSchema.parse({
        provider: 'google',
        code: 'oauth-code',
        state: 'oauth-state',
        intent: 'login',
      }),
    ).toEqual({
      provider: 'google',
      code: 'oauth-code',
      state: 'oauth-state',
      intent: 'login',
    });
  });

  it('rejects a missing or invalid intent', () => {
    expect(() =>
      BackofficeSsoCallbackRequestSchema.parse({
        provider: 'google',
        code: 'oauth-code',
        state: 'oauth-state',
      }),
    ).toThrow();
    expect(() =>
      BackofficeSsoCallbackRequestSchema.parse({
        provider: 'google',
        code: 'oauth-code',
        state: 'oauth-state',
        intent: 'signup',
      }),
    ).toThrow();
  });
});

describe('backofficeSsoCallbackRequest', () => {
  it('sends intent login to the BFF route', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ errorCode: 'sso_failed', errorMessage: 'failed' }), {
        status: 401,
      }),
    );

    await expect(
      backofficeSsoCallbackRequest({
        provider: 'google',
        code: 'oauth-code',
        state: 'oauth-state',
        intent: 'login',
      }),
    ).resolves.toEqual({ errorCode: 'sso_failed', errorMessage: 'failed' });

    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toEqual({
      provider: 'google',
      code: 'oauth-code',
      state: 'oauth-state',
      intent: 'login',
    });
  });
});
describe('BackofficePasswordRecoveryResponseSchema', () => {
  it('accepts the real backend success payload', () => {
    expect(
      BackofficePasswordRecoveryResponseSchema.parse({
        sent: true,
        cooldownSeconds: 60,
      }),
    ).toEqual({
      sent: true,
      cooldownSeconds: 60,
      verificationToken: undefined,
    });
  });
});

describe('BackofficeRecoveryConfirmResponseSchema', () => {
  it('accepts the real backend success payload', () => {
    expect(BackofficeRecoveryConfirmResponseSchema.parse({ success: true })).toEqual({
      success: true,
    });
  });
});
