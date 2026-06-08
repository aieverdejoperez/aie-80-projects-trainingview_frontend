// MSW handlers — TRAIN-LINK · CONTRACTS (R038, contratos de coaching).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️ El AppApi NO expone hoy train-link/*.
// Estos handlers + el contrato Zod (.strict()) SON la spec ejecutable.
// Contrato: features/train-link/contracts/api/contracts/contracts.contract.ts.

import { http, HttpResponse } from 'msw';
import contractsFx from './fixtures/contracts.json';

const API = process.env.NEXT_PUBLIC_API_BASE_URL ?? '/api';

export const contractsHandlers = [
  // GET train-link/contracts → { contracts[] }
  http.get(`${API}/train-link/contracts`, () => HttpResponse.json(contractsFx)),
];
