// MSW handlers — TEMPORADAS lista + alta (cards de /season/plan + modal nueva).
// Doctrina API-ready: cada componente llama función tipada del contrato; MSW resuelve aquí.
// Cubre:
//   GET  season/list   → { seasons: SeasonListItem[] } (ver season-list.contract.ts)
//   POST season/create → Season creado, con planificación maestra auto-creada
//                        (ver season-create.contract.ts; respuesta = SeasonSchema)
//
// FRONTEND-FIRST: AppApi NO expone hoy season/* (solo activities/*). Este mock +
// los contratos Zod son la spec ejecutable que implementará Pedro (TrainingPlanning).
//
// Pre-seed: season-list.json (5 temporadas, 2 activas — diseño Figma 16059-8602).
// El store en memoria vive en `_seasons-store.ts`, compartido con los handlers de
// plan para que una temporada creada tenga su plan activo abrible al instante.

import { http, HttpResponse } from 'msw';

import { getApiBaseUrl } from '@/lib/api/base-url';
import { addSeason, listSeasons } from './_seasons-store';

const API = getApiBaseUrl();

export const seasonListHandlers = [
  // GET season/list → lista resumida de temporadas (cards + selector del top-nav).
  http.get(`${API}/season/list`, () => HttpResponse.json({ seasons: listSeasons() })),

  // POST season/create → crea la temporada Y su planificación maestra vacía
  // (active_planning_id apunta a ella), igual que hará el backend real.
  http.post(`${API}/season/create`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json(addSeason(body), { status: 201 });
  }),
];
