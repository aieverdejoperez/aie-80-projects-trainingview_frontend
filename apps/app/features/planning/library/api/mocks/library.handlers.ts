// MSW handlers — BIBLIOTECA DE PLANIFICACIÓN (planning · R017).
// Doctrina API-ready: cada componente llama función tipada del contrato; MSW resuelve aquí.
// Cubre el endpoint de features/planning/library/api/contracts/library.contract.ts:
//   GET planning/library?q=&kind=   (FRONTEND-FIRST: no existe en backend)

import { http, HttpResponse } from 'msw';
import libraryFx from './fixtures/library.json';

const API = process.env.NEXT_PUBLIC_API_BASE_URL ?? '/api';

export const libraryHandlers = [
  // GET planning/library → { items: LibraryItem[] } (FRONTEND-FIRST, fixture).
  // Mock transport: devuelve el fixture (no filtra por q/kind; suficiente como spec).
  http.get(`${API}/planning/library`, () => HttpResponse.json(libraryFx)),
];
