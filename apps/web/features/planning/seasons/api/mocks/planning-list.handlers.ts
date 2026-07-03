// MSW handlers — temporada LISTA + CREATE (cards de /season/seasons + alta de cabecera).
// Doctrina API-ready: cada componente llama función tipada del contrato; MSW resuelve aquí.
// Cubre:
//   GET  season/list   → { plannings: PlanningSummary[] } (ver planning-list.contract.ts)
//   POST season/create → Temporada creada (ver planning-create.contract.ts; respuesta = PlanningSchema)
//
// FRONTEND-FIRST: AppApi NO expone hoy season/list ni season/create (solo activities/*).
// Este mock + los contratos Zod son la spec ejecutable que implementará el backend.
//
// REAL (Pedro): exponer en backend como /season/* (no /planning); transport-mock
// de referencia TV-712 a actualizar.
//
// ESTADO "vacío + stateful" (Carles 2026-06-19): la lista arranca VACÍA (coach sin
// temporadas → estado vacío del Figma 17152:26256) y se va llenando con lo que crea
// POST season/create. El store en memoria vive en `_seasons-store.ts` (compartido con
// el handler de detalle para que la temporada creada también se pueda abrir).

import { http, HttpResponse } from 'msw';

import { getApiBaseUrl } from '@/lib/api/base-url';
import { addSeason, listSeasons } from './_seasons-store';

const API = getApiBaseUrl();

export const planningListHandlers = [
  // GET season/list → lista resumida de temporadas (cards de /season/seasons).
  // Arranca vacía → el board muestra el estado vacío. Tras crear, devuelve las creadas.
  http.get(`${API}/season/list`, () => HttpResponse.json({ plannings: listSeasons() })),

  // POST season/create → crea una temporada (cabecera) y devuelve el Planning resultante.
  // Echo del body + id determinista + macrocycles vacíos + updated_at; persiste en el
  // store en memoria para que aparezca en el board (invalidación de la lista) y el detalle.
  http.post(`${API}/season/create`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json(addSeason(body), { status: 201 });
  }),
];
