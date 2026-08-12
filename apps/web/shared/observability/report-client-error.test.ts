import { type MockInstance, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { EventPayload } from '@/shared/analytics';
import { flush, registerAdapter } from '@/shared/analytics';

import { CLIENT_ERROR_ENDPOINT, reportClientError, resetClientErrorThrottle } from './index';

function captureEvents(): EventPayload[] {
  const seen: EventPayload[] = [];
  registerAdapter((batch) => seen.push(...batch));
  return seen;
}

describe('reportClientError', () => {
  let beacon: ReturnType<typeof vi.fn>;
  let consoleError: MockInstance;

  beforeEach(() => {
    flush(); // drena la cola de tests anteriores (el setup global ya quitó los adapters)
    resetClientErrorThrottle();
    beacon = vi.fn(() => true);
    Object.defineProperty(navigator, 'sendBeacon', {
      value: beacon,
      configurable: true,
    });
    consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    window.history.replaceState({}, '', '/es/planning/calendar?token=secreto');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('emite app.error.boundary (y NUNCA auth.login.error)', () => {
    const seen = captureEvents();
    const error = Object.assign(new Error('boom en el calendario'), {
      digest: 'abc123',
    });

    reportClientError({ error, scope: 'root', app: 'web' });
    flush();

    expect(seen).toHaveLength(1);
    expect(seen[0]?.id).toBe('app.error.boundary');
    expect(seen[0]?.props).toMatchObject({
      scope: 'root',
      app: 'web',
      name: 'Error',
      message: 'boom en el calendario',
      digest: 'abc123',
      route: '/es/planning/calendar',
    });
  });

  it('loguea en consola también en producción, sin volcar el objeto crudo', () => {
    vi.stubEnv('NODE_ENV', 'production');

    reportClientError({ error: new Error('fallo de red'), scope: 'root' });

    expect(consoleError).toHaveBeenCalledTimes(1);
    const call = consoleError.mock.calls[0] ?? [];
    expect(call).toHaveLength(1); // solo la línea saneada, nunca el objeto Error
    expect(String(call[0])).toContain('[tv-error] root Error: fallo de red');
  });

  it('manda el reporte al endpoint del servidor', () => {
    reportClientError({ error: new Error('boom'), scope: 'root' });

    expect(beacon).toHaveBeenCalledTimes(1);
    expect(beacon.mock.calls[0]?.[0]).toBe(CLIENT_ERROR_ENDPOINT);
  });

  it('no incluye el query string de la ruta en el reporte (puede llevar un magic-link)', () => {
    const seen = captureEvents();
    reportClientError({ error: new Error('x'), scope: 'root' });
    flush();

    // El reporte que construye el boundary va sin query string.
    expect(JSON.stringify(seen[0]?.props)).not.toContain('secreto');
    // Ojo: `ctx.route` de la analítica SÍ arrastra el query string para todos los
    // eventos (shared/analytics/context.ts) — leak preexistente, fuera de esta rama.
    expect(beacon.mock.calls[0]?.[0]).toBe(CLIENT_ERROR_ENDPOINT);
  });

  it('corta a 40 reportes distintos por carga de página', () => {
    for (let i = 0; i < 50; i += 1) {
      reportClientError({ error: new Error(`boom ${i}`), scope: 'root' });
    }
    expect(beacon).toHaveBeenCalledTimes(40);
  });

  // El mismo endpoint fallando en bucle (un refetch cada 30 s contra una ruta que
  // no existe) tiene que dejar UNA línea. Si no, el log útil se ahoga en su propia
  // repetición y además agota la cuota que necesita el siguiente error distinto.
  it('deduplica el mismo fallo repetido y no gasta cuota con él', () => {
    for (let i = 0; i < 10; i += 1) {
      reportClientError({
        error: new Error('Request failed'),
        scope: 'api',
        http: {
          status: 404,
          method: 'GET',
          endpoint: 'https://api.test/api/v1/planning/library',
        },
      });
    }
    expect(beacon).toHaveBeenCalledTimes(1);

    // Otro endpoint distinto sí pasa: el dedupe no es un tope global.
    reportClientError({
      error: new Error('Request failed'),
      scope: 'api',
      http: {
        status: 500,
        method: 'GET',
        endpoint: 'https://api.test/api/v1/activities/calendar',
      },
    });
    expect(beacon).toHaveBeenCalledTimes(2);
  });

  it('guarda el contexto HTTP del fallo sin el query string del endpoint', () => {
    vi.stubEnv('NODE_ENV', 'production');

    const report = reportClientError({
      error: new Error('Request failed'),
      scope: 'api',
      http: {
        status: 404,
        method: 'get',
        endpoint: 'https://api.test/api/v1/planning/library?token=secreto',
        code: 'not_found',
      },
    });

    expect(report).toMatchObject({
      scope: 'api',
      status: 404,
      method: 'GET',
      endpoint: '/api/v1/planning/library',
      code: 'not_found',
    });
    expect(JSON.stringify(report)).not.toContain('secreto');
    expect(String(consoleError.mock.calls[0]?.[0])).toContain('GET /api/v1/planning/library → 404');
  });

  it('anota la queryKey de react-query para localizar la pantalla', () => {
    const report = reportClientError({
      error: new Error('boom'),
      scope: 'query',
      queryKey: ['planning', 'calendar', { seasonId: 'abc' }],
    });

    expect(report?.queryKey).toContain('planning');
    expect(report?.queryKey).toContain('calendar');
  });

  it('nunca lanza aunque el canal falle', () => {
    Object.defineProperty(navigator, 'sendBeacon', {
      value: () => {
        throw new Error('beacon roto');
      },
      configurable: true,
    });
    expect(() => reportClientError({ error: 'string suelto', scope: 'segment' })).not.toThrow();
  });
});
