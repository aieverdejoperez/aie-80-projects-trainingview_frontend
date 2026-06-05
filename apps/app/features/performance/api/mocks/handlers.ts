// MSW handlers — performance · dominio Performance (R016).
// Doctrina API-ready: cada componente llama función tipada del contrato; MSW resuelve aquí.
// Cubre GET performance/summary (ver features/performance/api/contracts/performance.contract.ts).
//
// FRONTEND-FIRST: el backend (AppApi) aún no implementa esta ruta; este mock es la
// spec ejecutable que permite trabajar al frontend sin backend (NEXT_PUBLIC_MOCK_API=true).

import { http, HttpResponse } from 'msw';
import performanceFx from './fixtures/performance.json';

const API = process.env.NEXT_PUBLIC_API_BASE_URL ?? '/api';

export const performanceHandlers = [
  // GET performance/summary?sport&period → PerformanceSummaryResponse
  // Mock transport: devuelve el fixture (no filtra por sport/period; suficiente como spec).
  http.get(`${API}/performance/summary`, () => HttpResponse.json(performanceFx)),
];
