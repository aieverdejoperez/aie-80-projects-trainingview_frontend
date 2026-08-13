// @vitest-environment node
//
// POST /api/siku/ingest/load (§9 — ingesta propia de carga): auth HS256 real, validación
// Zod del snapshot (AthleteLoadIngestSchema: no todo null), y respuesta 202 fire-and-forget.
// La persistencia es no-op sin SIKU_DATABASE_URL (getPool() === null) — el 202 no espera
// a la BD. Mismo patrón de token/auth que daily-route.test.ts (nada mockeado salvo consola).
//
// vi.resetModules() por test: rate-limit memoiza estado a nivel de módulo — cada caso
// arranca con una instancia limpia del servicio.

import { createHmac } from 'node:crypto';
import type { AthleteLoad } from '@tv/siku/schemas';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const SECRET = 'test-signing-key-at-least-32-chars-long!!';
const NAME_ID = 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier';

function b64url(input: string): string {
  return Buffer.from(input).toString('base64url');
}

function makeToken(userId: string): string {
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64url(
    JSON.stringify({
      [NAME_ID]: userId,
      iss: 'trainingview-api',
      aud: 'trainingview-client',
      nbf: now - 60,
      exp: now + 900,
    }),
  );
  const signature = createHmac('sha256', SECRET).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${signature}`;
}

const VALID_LOAD: AthleteLoad = {
  tsb: -13,
  ctl: 62,
  atl: 75,
  ramp_rate: 4.2,
  sessions_7d: 5,
  tss_7d: 420,
  last_session: {
    date: '2026-07-04',
    sport: 'swimming',
    tss: 80,
    duration_min: 60,
  },
};

function ingestRequest(body: unknown, token?: string): Request {
  return new Request('http://localhost:3300/api/siku/ingest/load', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

/** Instancia limpia del route (rate-limit resetea sus buckets en memoria). */
async function loadRoute() {
  vi.resetModules();
  const route = await import('../../../../siku-service/app/api/siku/ingest/load/route');
  return { POST: route.POST };
}

const ORIGINAL_ENV = { ...process.env };

beforeEach(() => {
  process.env.SIKU_JWT_SECRET = SECRET;
  Reflect.deleteProperty(process.env, 'SIKU_DATABASE_URL');
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
  vi.restoreAllMocks();
});

describe('POST /api/siku/ingest/load — auth', () => {
  it('401 sin Authorization', async () => {
    const { POST } = await loadRoute();
    const response = await POST(ingestRequest(VALID_LOAD));
    expect(response.status).toBe(401);
  });

  it('503 sin SIKU_JWT_SECRET (fail closed — error de despliegue, no del cliente)', async () => {
    Reflect.deleteProperty(process.env, 'SIKU_JWT_SECRET');
    const { POST } = await loadRoute();
    const response = await POST(ingestRequest(VALID_LOAD, makeToken('user-1')));
    expect(response.status).toBe(503);
  });
});

describe('POST /api/siku/ingest/load — validación del snapshot', () => {
  it('400 con body no-JSON', async () => {
    const { POST } = await loadRoute();
    const response = await POST(ingestRequest('{ no json', makeToken('user-1')));
    expect(response.status).toBe(400);
  });

  it('400 con snapshot completamente vacío (refine: no todo null)', async () => {
    const { POST } = await loadRoute();
    const empty = {
      tsb: null,
      ctl: null,
      atl: null,
      ramp_rate: null,
      sessions_7d: null,
      tss_7d: null,
      last_session: null,
    };
    const response = await POST(ingestRequest(empty, makeToken('user-1')));
    expect(response.status).toBe(400);
    const json = await response.json();
    expect(json.error).toBe('Invalid athlete load');
    expect(Array.isArray(json.issues)).toBe(true);
  });
});

describe('POST /api/siku/ingest/load — camino feliz', () => {
  it('202 accepted con snapshot válido (persistencia no-op sin BD)', async () => {
    const { POST } = await loadRoute();
    const response = await POST(ingestRequest(VALID_LOAD, makeToken('user-1')));
    expect(response.status).toBe(202);
    expect(await response.json()).toEqual({ accepted: true });
  });
});
