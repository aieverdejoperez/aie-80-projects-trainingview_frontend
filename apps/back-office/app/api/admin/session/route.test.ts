import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { POST } from './route';

const originalOrigin = process.env.ADMIN_API_INTERNAL_ORIGIN;

afterEach(() => {
  vi.restoreAllMocks();
  if (originalOrigin === undefined) process.env.ADMIN_API_INTERNAL_ORIGIN = undefined;
  else process.env.ADMIN_API_INTERNAL_ORIGIN = originalOrigin;
});

function request(body: unknown) {
  return new NextRequest('http://localhost/api/admin/session', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

describe('POST /api/admin/session SSO callback', () => {
  it('forwards the validated intent to the upstream callback', async () => {
    process.env.ADMIN_API_INTERNAL_ORIGIN = 'http://backend.test';
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ errorCode: 'sso_failed', errorMessage: 'failed' }), {
        status: 401,
      }),
    );

    const response = await POST(
      request({
        provider: 'google',
        code: 'oauth-code',
        state: 'oauth-state',
        intent: 'login',
      }),
    );

    expect(response.status).toBe(401);
    expect(fetchMock).toHaveBeenCalledWith(
      'http://backend.test/api/v1/backoffice/auth/sso/callback',
      expect.objectContaining({
        body: JSON.stringify({
          provider: 'google',
          code: 'oauth-code',
          state: 'oauth-state',
          intent: 'login',
        }),
      }),
    );
  });

  it.each([
    { provider: 'google', code: 'oauth-code', state: 'oauth-state' },
    {
      provider: 'google',
      code: 'oauth-code',
      state: 'oauth-state',
      intent: 'signup',
    },
  ])('rejects an absent or invalid intent with 400: %#', async (body) => {
    process.env.ADMIN_API_INTERNAL_ORIGIN = 'http://backend.test';
    const fetchMock = vi.spyOn(globalThis, 'fetch');

    const response = await POST(request(body));

    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
