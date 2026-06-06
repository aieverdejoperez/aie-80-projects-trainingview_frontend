// MSW handlers — TRAIN-LINK · NETWORK (R036, descubrir coaches).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️ El AppApi NO expone hoy train-link/*.
// Estos handlers + el contrato Zod (.strict()) SON la spec ejecutable que permite
// desarrollar el marketplace de coaching sin backend.
// Contrato: features/train-link/network/api/contracts/network.contract.ts.

import { http, HttpResponse } from 'msw';
import networkFx from './fixtures/network.json';

const API = process.env.NEXT_PUBLIC_API_BASE_URL ?? '/api';

export const networkHandlers = [
  // GET train-link/network → { coaches[] }
  http.get(`${API}/train-link/network`, () => HttpResponse.json(networkFx)),
];
