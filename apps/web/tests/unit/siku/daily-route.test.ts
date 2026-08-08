// @vitest-environment node
//
// GET /api/siku/daily (S2 — SIKU_SPEC.md §4.2): auth, degradación tipada sin
// ANTHROPIC_API_KEY (503, misma decisión que /stream — Revision Log v1.11), camino
// fresco T1 → caché diaria ('cached' en la 2ª request del día) y mapeo de errores
// (DailyGenerationError → 502; ProviderRequestError → 503). La generación LLM se
// mockea (@tv/siku/daily); todo lo demás (auth HS256 real, rate-limit, caché en
// memoria, persistencia no-op sin BD) es el código de producción.
//
// vi.resetModules() por test: anthropic-client, rate-limit y daily-cache memoizan
// estado a nivel de módulo — cada caso arranca con una instancia limpia del servicio.

import { createHmac } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Cada test hace `vi.resetModules()` y REIMPORTA el grafo entero del route (ver
// loadRoute): el coste de transform/import ronda el timeout por defecto (5 s) y
// lo supera cuando la suite corre en paralelo con carga alta → fallo flaky del
// primer caso ("401 sin Authorization", el que paga el import en frío). El
// timeout amplio es de infraestructura: no relaja ninguna aserción.
vi.setConfig({ testTimeout: 30_000 });

vi.mock('@tv/siku/daily', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tv/siku/daily')>();
  return { ...actual, runDailyRecommendation: vi.fn() };
});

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

function dailyRequest(token?: string): Request {
  return new Request('http://localhost:3300/api/siku/daily', {
    method: 'GET',
    headers: token ? { authorization: `Bearer ${token}` } : {},
  });
}

const RUN_RESULT = {
  recommendation: {
    message: 'Hoy toca rodaje suave en Z2.',
    basis: 'TSB -13 (fatiga moderada)',
    ctaApply: 'Añadir sesión Z2 de 45min',
    ctaWhy: 'Tu TSB está en -13.',
  },
  model: 'claude-haiku-4-5-20251001',
  escalated: false,
  inputTokens: 120,
  outputTokens: 60,
  latencyMs: 15,
  systemPrompt: 'system prompt S2 de prueba',
};

/** Instancia limpia del route + el mock de generación de esta instancia. */
async function loadRoute() {
  vi.resetModules();
  const daily = await import('@tv/siku/daily');
  const route = await import('../../../../siku-service/app/api/siku/daily/route');
  const runMock = vi.mocked(daily.runDailyRecommendation);
  // El vi.fn() del factory sobrevive a resetModules — limpiar contadores/implementación
  // para que cada test cuente SOLO sus llamadas.
  runMock.mockReset();
  return { GET: route.GET, runMock };
}

const ORIGINAL_ENV = { ...process.env };

beforeEach(() => {
  process.env.SIKU_JWT_SECRET = SECRET;
  process.env.ANTHROPIC_API_KEY = 'test-key';
  Reflect.deleteProperty(process.env, 'SIKU_DATABASE_URL');
  Reflect.deleteProperty(process.env, 'SIKU_APPAPI_BASE_URL');
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
  vi.restoreAllMocks();
});

describe('GET /api/siku/daily — auth y configuración', () => {
  it('401 sin Authorization', async () => {
    const { GET } = await loadRoute();
    const response = await GET(dailyRequest());
    expect(response.status).toBe(401);
  });

  it('503 sin SIKU_JWT_SECRET (fail closed — error de despliegue, no del cliente)', async () => {
    Reflect.deleteProperty(process.env, 'SIKU_JWT_SECRET');
    const { GET } = await loadRoute();
    const response = await GET(dailyRequest(makeToken('user-1')));
    expect(response.status).toBe(503);
  });

  it('503 tipado sin ANTHROPIC_API_KEY (beta hoy — decisión v1.11, mismo patrón que /stream)', async () => {
    Reflect.deleteProperty(process.env, 'ANTHROPIC_API_KEY');
    const { GET, runMock } = await loadRoute();
    const response = await GET(dailyRequest(makeToken('user-1')));
    expect(response.status).toBe(503);
    expect((await response.json()).error).toContain('ANTHROPIC_API_KEY');
    expect(runMock).not.toHaveBeenCalled();
  });
});

describe('GET /api/siku/daily — camino fresco + caché diaria (§4.2)', () => {
  it('1ª request del día: model_tier T1, shape del contrato, y turn_id presente', async () => {
    const { GET, runMock } = await loadRoute();
    runMock.mockResolvedValue(RUN_RESULT);

    const response = await GET(dailyRequest(makeToken('user-1')));
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('private, no-store');

    const body = await response.json();
    expect(body).toMatchObject({
      ...RUN_RESULT.recommendation,
      model_tier: 'T1',
    });
    expect(typeof body.turn_id).toBe('string');
    expect(typeof body.generated_at).toBe('string');
    expect(runMock).toHaveBeenCalledTimes(1);
  });

  it('2ª request del mismo día: servida de caché (model_tier cached, mismo turn_id, 0 llamadas extra)', async () => {
    const { GET, runMock } = await loadRoute();
    runMock.mockResolvedValue(RUN_RESULT);

    const first = await (await GET(dailyRequest(makeToken('user-1')))).json();
    const second = await (await GET(dailyRequest(makeToken('user-1')))).json();

    expect(second.model_tier).toBe('cached');
    expect(second.turn_id).toBe(first.turn_id);
    expect(second.message).toBe(first.message);
    expect(runMock).toHaveBeenCalledTimes(1);
  });

  it('la caché es por usuario: user-2 genera la suya', async () => {
    const { GET, runMock } = await loadRoute();
    runMock.mockResolvedValue(RUN_RESULT);

    await GET(dailyRequest(makeToken('user-1')));
    await GET(dailyRequest(makeToken('user-2')));
    expect(runMock).toHaveBeenCalledTimes(2);
  });

  it('429 con Retry-After a partir de la request 21 del día (§11)', async () => {
    const { GET, runMock } = await loadRoute();
    runMock.mockResolvedValue(RUN_RESULT);

    let last: Response | null = null;
    for (let i = 0; i < 21; i++) {
      last = await GET(dailyRequest(makeToken('user-1')));
    }
    expect(last?.status).toBe(429);
    expect(last?.headers.get('retry-after')).toBeTruthy();
  });
});

describe('GET /api/siku/daily — mapeo de errores de generación', () => {
  it('DailyGenerationError (agotó fallback chain §5) → 502', async () => {
    const { GET, runMock } = await loadRoute();
    const { DailyGenerationError } = await import('@tv/siku/daily');
    runMock.mockRejectedValue(new DailyGenerationError('sin recomendación válida'));

    const response = await GET(dailyRequest(makeToken('user-1')));
    expect(response.status).toBe(502);
  });

  it('ProviderRequestError overloaded → 503 (no disponible temporalmente)', async () => {
    const { GET, runMock } = await loadRoute();
    const { ProviderRequestError } = await import('@tv/siku/providers');
    runMock.mockRejectedValue(new ProviderRequestError('overloaded', 'Anthropic 529'));

    const response = await GET(dailyRequest(makeToken('user-1')));
    expect(response.status).toBe(503);
  });

  it('tras un fallo NO se cachea nada: el siguiente intento vuelve a generar', async () => {
    const { GET, runMock } = await loadRoute();
    const { ProviderRequestError } = await import('@tv/siku/providers');
    runMock.mockRejectedValueOnce(new ProviderRequestError('overloaded', 'Anthropic 529'));
    runMock.mockResolvedValue(RUN_RESULT);

    expect((await GET(dailyRequest(makeToken('user-1')))).status).toBe(503);
    const retry = await GET(dailyRequest(makeToken('user-1')));
    expect(retry.status).toBe(200);
    expect((await retry.json()).model_tier).toBe('T1');
  });
});
