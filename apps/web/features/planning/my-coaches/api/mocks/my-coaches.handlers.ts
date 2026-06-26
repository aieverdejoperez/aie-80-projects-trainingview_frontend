// MSW handlers — MIS COACHES (planning · R014).
// Doctrina API-ready: cada componente llama función tipada del contrato; MSW resuelve aquí.
// Cubre el endpoint de features/planning/my-coaches/api/contracts/my-coaches.contract.ts:
//   GET planning/my-coaches   (FRONTEND-FIRST: no existe en backend)

import { http, HttpResponse } from 'msw';
import myCoachesFx from './fixtures/my-coaches.json';

const API = process.env.NEXT_PUBLIC_API_BASE_URL ?? '/api';

export const myCoachesHandlers = [
  // GET planning/my-coaches → { coaches: Coach[] } (FRONTEND-FIRST, fixture).
  http.get(`${API}/planning/my-coaches`, () => HttpResponse.json(myCoachesFx)),
];
