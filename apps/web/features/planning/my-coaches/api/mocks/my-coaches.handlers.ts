// MSW handlers — MIS COACHES (planning · R014).
// Doctrina API-ready: cada componente llama función tipada del contrato; MSW resuelve aquí.
// Cubre el endpoint de features/planning/my-coaches/api/contracts/my-coaches.contract.ts:
//   GET planning/my-coaches   (FRONTEND-FIRST: no existe en backend)

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import myCoachesFx from './fixtures/my-coaches.json';

const API = getApiBaseUrl();

export const myCoachesHandlers = [
  // GET planning/my-coaches → { coaches: Coach[] } (FRONTEND-FIRST, fixture).
  http.get(`${API}/planning/my-coaches`, () => HttpResponse.json(myCoachesFx)),
];
