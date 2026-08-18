// MSW handlers — TRAIN-LINK · CONFIG (R041, ajustes del coach).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️ El AppApi NO expone hoy train-link/*.
// Estos handlers + el contrato Zod (.strict()) SON la spec ejecutable.
// Contrato: features/train-link/config/api/contracts/config.contract.ts.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import configFx from './fixtures/config.json';

const API = getApiBaseUrl();

export const configHandlers = [
  // GET train-link/config → TrainLinkConfig
  http.get(`${API}/train-link/config`, () => HttpResponse.json(configFx)),

  // PATCH train-link/config → TrainLinkConfig (merge superficial del body).
  http.patch(`${API}/train-link/config`, async ({ request }) => {
    const patch = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json({ ...configFx, ...patch });
  }),
];
