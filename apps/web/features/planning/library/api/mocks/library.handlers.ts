// MSW handlers — BIBLIOTECA DE PLANIFICACIÓN (planning · R017).
// Doctrina API-ready: cada componente llama función tipada del contrato; MSW resuelve aquí.
// Cubre el endpoint de features/planning/library/api/contracts/library.contract.ts:
//   GET planning/library?q=&kind=   (FRONTEND-FIRST: no existe en backend)

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import librarySessionsFx from './fixtures/library-sessions.json';
import libraryFx from './fixtures/library.json';

const API = getApiBaseUrl();

export const libraryHandlers = [
  // GET planning/library/sessions → { sessions: LibrarySession[] } (FRONTEND-FIRST).
  // Va ANTES que el listado: `planning/library` sin anclar capturaría también esta ruta.
  http.get(`${API}/planning/library/sessions`, () => HttpResponse.json(librarySessionsFx)),

  // GET planning/library → { items: LibraryItem[] } (FRONTEND-FIRST, fixture).
  // Mock transport: devuelve el fixture (no filtra por q/kind; suficiente como spec).
  http.get(`${API}/planning/library`, () => HttpResponse.json(libraryFx)),
];
