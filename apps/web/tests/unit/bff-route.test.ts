import { POST } from '@/app/bff/[...path]/route';
import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

describe('BFF proxy', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    process.env.API_INTERNAL_ORIGIN = undefined;
  });

  it('does not forward Expect when proxying a request body', async () => {
    process.env.API_INTERNAL_ORIGIN = 'http://backend.internal:8080';
    const upstreamFetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 201,
        headers: { 'content-type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', upstreamFetch);

    const request = new NextRequest('http://localhost:3100/bff/api/v1/activities', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        expect: '100-continue',
      },
      body: JSON.stringify({ name: 'Session' }),
    });

    const response = await POST(request, {
      params: Promise.resolve({ path: ['api', 'v1', 'activities'] }),
    });

    expect(response.status).toBe(201);
    expect(upstreamFetch).toHaveBeenCalledOnce();
    const [, init] = upstreamFetch.mock.calls[0] as [string, RequestInit];
    expect(new Headers(init.headers).has('expect')).toBe(false);
    expect(await response.json()).toEqual({ ok: true });
  });
});
