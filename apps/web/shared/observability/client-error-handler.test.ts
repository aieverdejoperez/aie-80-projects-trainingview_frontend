import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { RATE_LIMIT_PER_IP, handleClientErrorReport, resetRateLimit } from './client-error-handler';

function post(body: unknown, ip = '1.2.3.4'): Request {
  return new Request('http://localhost/api/client-error', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'cf-connecting-ip': ip },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

const validReport = {
  scope: 'root',
  app: 'web',
  name: 'TypeError',
  message: 'Cannot read properties of undefined',
  digest: 'abc123',
  route: '/es/home',
  stack: 'TypeError: boom\n  at Home (home.tsx:12:3)',
  sessionId: 'a1b2c3',
  deviceId: 'd4e5f6',
};

describe('handleClientErrorReport', () => {
  beforeEach(() => {
    resetRateLimit();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('acepta un reporte válido y lo escribe en el log del servidor', async () => {
    const res = await handleClientErrorReport(post(validReport));

    expect(res.status).toBe(204);
    expect(console.error).toHaveBeenCalledTimes(1);
    const line = String(vi.mocked(console.error).mock.calls[0]?.[0]);
    expect(line).toContain('[client-error]');
    expect(line).toContain('"digest":"abc123"');
    expect(line).toContain('"route":"/es/home"');
  });

  it('re-sanea server-side: no se fía del payload del cliente', async () => {
    await handleClientErrorReport(
      post({
        ...validReport,
        message: 'fallo con carles@trainingview.es',
        route: '/es/auth/callback?token=secreto',
      }),
    );

    const line = String(vi.mocked(console.error).mock.calls[0]?.[0]);
    expect(line).not.toContain('carles@trainingview.es');
    expect(line).not.toContain('secreto');
    expect(line).toContain('[email]');
  });

  it('rechaza un cuerpo que no cumple el contrato', async () => {
    const res = await handleClientErrorReport(post({ scope: 'otro', app: 'web' }));
    expect(res.status).toBe(400);
    expect(console.error).not.toHaveBeenCalled();
  });

  it('rechaza JSON inválido', async () => {
    expect((await handleClientErrorReport(post('{no-json'))).status).toBe(400);
  });

  it('rechaza cuerpos por encima del tope de tamaño', async () => {
    const res = await handleClientErrorReport(
      post({ ...validReport, message: 'x'.repeat(20_000) }),
    );
    expect(res.status).toBe(400);
  });

  it('aplica rate limit por IP', async () => {
    for (let i = 0; i < RATE_LIMIT_PER_IP; i += 1) {
      expect((await handleClientErrorReport(post(validReport))).status).toBe(204);
    }
    const blocked = await handleClientErrorReport(post(validReport));
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get('retry-after')).toBe('60');

    // Otra IP sigue teniendo cuota propia.
    expect((await handleClientErrorReport(post(validReport, '9.9.9.9'))).status).toBe(204);
  });
});
