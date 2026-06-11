// MSW handlers — planning LISTA + CREATE (cards de /seasons + alta de cabecera).
// Doctrina API-ready: cada componente llama función tipada del contrato; MSW resuelve aquí.
// Cubre:
//   GET  planning/list   → { plannings: PlanningSummary[] } (ver planning-list.contract.ts)
//   POST planning/create → Planning creado (ver planning-create.contract.ts; respuesta = PlanningSchema)
//
// FRONTEND-FIRST: AppApi NO expone hoy planning/list ni planning/create (solo activities/*).
// Este mock + los contratos Zod son la spec ejecutable que implementará el backend.
//
// COHERENCIA: la lista incluye `sample-1`, la MISMA temporada que devuelve
// planning-detail.handlers (GET planning/:id) → la card de /seasons y el detalle
// se refieren al mismo planning. El create echo del body + id determinista.

import { http, HttpResponse } from 'msw';

import planningListFx from './fixtures/planning-list.json';

const API = process.env.NEXT_PUBLIC_API_BASE_URL ?? '/api';

// Timestamp fijo (determinista, sin Date.now) para el planning recién creado.
const CREATED_AT = '2026-06-10T00:00:00.000Z';
// Id determinista del planning creado por el mock (sin Math.random).
const CREATED_ID = 'planning_created_mock';

export const planningListHandlers = [
  // GET planning/list → lista resumida de plannings (cards de /seasons).
  // Mock transport: devuelve el fixture de cards tal cual.
  http.get(`${API}/planning/list`, () => HttpResponse.json(planningListFx)),

  // POST planning/create → crea un planning (cabecera) y devuelve el Planning resultante.
  // Mock transport: echo del body recibido + id generado determinista + macrocycles vacíos
  // + updated_at fijo. La respuesta encaja con PlanningSchema (= PlanningDetailResponseSchema).
  http.post(`${API}/planning/create`, async ({ request }) => {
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
