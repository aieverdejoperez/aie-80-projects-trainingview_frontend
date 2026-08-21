// MSW handler de GET /api/siku/daily (S2 — SIKU_SPEC.md §4.2). apps/siku-service es
// OTRO ORIGEN: el handler debe registrar la MISMA URL absoluta que fetchea daily.ts
// (nunca asumir same-origin) — mismo patrón que stream/feedback/memory.handlers.ts.
//
// El mock se auto-valida contra el MISMO schema que parsea el cliente
// (SikuDailyResponseSchema) para que un drift de contrato reviente en dev, no en beta.
//
// Escenarios de error/variantes (query param __mock, solo para dev/tests manuales —
// el contrato real llama sin params):
//   ?__mock=rest-day     → ctaApply null (día de descanso, §4.2)
//   ?__mock=missing-key  → 503 (beta sin ANTHROPIC_API_KEY — degradación tipada)
//   ?__mock=rate-limit   → 429 con Retry-After (límite 20/día, §11)

import { env } from '@/lib/env';
import { SikuDailyResponseSchema } from '@tv/siku-contracts';
import { http, HttpResponse, bypass } from 'msw';
import dailyRecommendationFx from './fixtures/daily-recommendation.json';

// Mismo fallback que daily.ts / use-siku-stream.ts (puerto dev del servicio).
const SIKU_SERVICE_URL = env.NEXT_PUBLIC_SIKU_SERVICE_URL || 'http://localhost:3300';

export const sikuDailyHandlers = [
  http.get(`${SIKU_SERVICE_URL}/api/siku/daily`, ({ request }) => {
    const mock = new URL(request.url).searchParams.get('__mock');

    if (mock === 'missing-key') {
      return HttpResponse.json(
        { error: 'ANTHROPIC_API_KEY no está configurada en este entorno.' },
        { status: 503 },
      );
    }
    if (mock === 'rate-limit') {
      return HttpResponse.json(
        { error: 'Rate limit excedido' },
        { status: 429, headers: { 'Retry-After': '3600' } },
      );
    }

    if (mock === 'rest-day') {
      const restDay = {
        ...dailyRecommendationFx,
        message: 'Has acumulado mucha fatiga esta semana (TSB -25). Tómate el día libre.',
        basis: 'TSB -25 (fatiga alta)',
        ctaApply: null,
        ctaWhy: 'Un día extra de recuperación te permitirá asimilar el volumen de ayer.',
      };
      return HttpResponse.json(SikuDailyResponseSchema.parse(restDay));
    }

    // Default: Fetch real API via bypass
    return fetch(bypass(request))
      .then((res) => res)
      .catch(() => HttpResponse.json(SikuDailyResponseSchema.parse(dailyRecommendationFx)));
  }),
];
