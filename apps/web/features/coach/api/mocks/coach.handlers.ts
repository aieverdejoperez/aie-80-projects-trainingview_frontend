// MSW handlers — MÓDULO DE ENTRENADOR (GET coach/roster · GET coach/templates).
//
// POR QUÉ EXISTE ESTE FICHERO. Estos dos mocks vivían dentro de las propias queries, como
// un `catch { return MOCK_ROSTER; }`. Eso no es un mock: es un respaldo silencioso que
// viaja al bundle de producción. Y ahí hizo justo lo que hace un respaldo silencioso —
// la URL de las queries estaba escrita a mano (`/api/v1/coach/roster`) en vez de salir de
// `apiClient`, así que la petición fallaba SIEMPRE, el `catch` se la tragaba, y en beta el
// entrenador veía cuatro atletas inventados creyendo que eran los suyos.
//
// Los endpoints existen de verdad: `backend/src/Apps/AppApi/Endpoints/CoachEndpoints.cs:15`
// y `:87` mapean `/roster` y `/templates`, y sin sesión responden 401 (401 = existe, ver
// CLAUDE.md §6). Con la query ya cableada a `apiClient`, en beta se pega al backend real;
// aquí, en local, contesta MSW.
//
// La base sale de `getApiBaseUrl()` y nunca de `process.env`: en modo proxy, si la base no
// coincide MSW no intercepta (CLAUDE.md §3).

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import { MOCK_ROSTER } from './coach-roster.mock';
import { MOCK_TEMPLATES } from './coach-templates.mock';

const API = getApiBaseUrl();

export const coachHandlers = [
  http.get(`${API}/coach/roster`, () => HttpResponse.json(MOCK_ROSTER)),
  http.get(`${API}/coach/templates`, () => HttpResponse.json(MOCK_TEMPLATES)),
];
