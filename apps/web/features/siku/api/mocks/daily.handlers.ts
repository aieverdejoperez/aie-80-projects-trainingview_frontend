import { SikuDailyResponseSchema } from '@tv/siku-contracts';
import { http, HttpResponse, bypass } from 'msw';
import dailyRecommendationFx from './fixtures/daily-recommendation.json';

// Mismo fallback que daily.ts / use-siku-stream.ts (puerto dev del servicio).
const SIKU_SERVICE_URL = '';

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
