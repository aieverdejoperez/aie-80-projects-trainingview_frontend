// MSW handlers — TRAIN-LINK · PAYMENTS (R039, pagos + saldo).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️ El AppApi NO expone hoy train-link/*.
// Estos handlers + el contrato Zod (.strict()) SON la spec ejecutable.
// Los pagos del fixture referencian contractId reales de train-link/contracts.
// Contrato: features/train-link/payments/api/contracts/payments.contract.ts.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import paymentsFx from './fixtures/payments.json';

const API = getApiBaseUrl();

export const paymentsHandlers = [
  // GET train-link/payments → { payments[], balanceCents }
  http.get(`${API}/train-link/payments`, () => HttpResponse.json(paymentsFx)),
];
