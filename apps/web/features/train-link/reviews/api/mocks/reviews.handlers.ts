// MSW handlers — TRAIN-LINK · REVIEWS (R040, reseñas a coaches).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️ El AppApi NO expone hoy train-link/*.
// Estos handlers + el contrato Zod (.strict()) SON la spec ejecutable.
// Contrato: features/train-link/reviews/api/contracts/reviews.contract.ts.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import reviewsFx from './fixtures/reviews.json';

const API = getApiBaseUrl();

export const reviewsHandlers = [
  // GET train-link/reviews → { reviews[] }
  http.get(`${API}/train-link/reviews`, () => HttpResponse.json(reviewsFx)),

  // POST train-link/reviews → Review (athleteName lo resolvería el backend desde la sesión).
  http.post(`${API}/train-link/reviews`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json(
      {
        id: `rev-${Date.now()}`,
        athleteName: 'Tú',
        createdAtUtc: new Date().toISOString(),
        ...body,
      },
      { status: 201 },
    );
  }),
];
