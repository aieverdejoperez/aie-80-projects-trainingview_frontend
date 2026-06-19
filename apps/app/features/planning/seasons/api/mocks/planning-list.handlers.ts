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
// COHERENCIA: la lista incluye `sample-1`, la MISMA temporada que devuelve
// planning-detail.handlers (GET season/:id) → la card de /season/seasons y el detalle
// se refieren al mismo planning. El create echo del body + id determinista.

import { http, HttpResponse } from 'msw';

import planningListFx from './fixtures/planning-list.json';

const API = process.env.NEXT_PUBLIC_API_BASE_URL ?? '/api';

// Timestamp fijo (determinista, sin Date.now) para el planning recién creado.
const CREATED_AT = '2026-06-10T00:00:00.000Z';
// Id determinista del planning creado por el mock (sin Math.random).
const CREATED_ID = 'planning_created_mock';

export const planningListHandlers = [
  // GET season/list → lista resumida de temporadas (cards de /season/seasons).
  // Mock transport: devuelve el fixture de cards tal cual.
  http.get(`${API}/season/list`, () => HttpResponse.json(planningListFx)),

  // POST season/create → crea una temporada (cabecera) y devuelve el Planning resultante.
  // Mock transport: echo del body recibido + id generado determinista + macrocycles vacíos
  // + updated_at fijo. La respuesta encaja con PlanningSchema (= PlanningDetailResponseSchema).
  http.post(`${API}/season/create`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json(
      {
        ...body,
        id: CREATED_ID,
        macrocycles: [],
        updated_at: CREATED_AT,
      },
      { status: 201 },
    );
  }),
];
