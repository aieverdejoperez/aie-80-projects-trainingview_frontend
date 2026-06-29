// MSW handlers — CRUD granular de ciclos de temporada (F2 editor jerárquico).
// Doctrina API-ready: cada función de contrato llama apiClient; MSW resuelve aquí.
// Cubre (ver planning-cycle-actions.contract.ts):
//   POST/PATCH/DELETE season/:id/macrocycle[/:macroId]
//   POST/PATCH/DELETE season/:id/macrocycle/:macroId/mesocycle[/:mesoId]
//   POST/PATCH/DELETE season/:id/macrocycle/:macroId/mesocycle/:mesoId/microcycle[/:microId]
//
// FRONTEND-FIRST: Pedro implementa estos endpoints contra la spec de los contratos.
// Cada mock devuelve el ciclo creado/editado con un id determinista, o { ok: true }
// en el caso del borrado. El frontend invalida el query de detalle tras cada mutación.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';

const API = getApiBaseUrl();

let macroCounter = 1;
let mesoCounter = 1;
let microCounter = 1;

// ─────────────────────────────────────────────────────────────────────────────
// MACROCYCLE
// ─────────────────────────────────────────────────────────────────────────────

export const planningCycleActionsHandlers = [
  // POST season/:id/macrocycle — crea un macrociclo
  http.post(`${API}/season/:id/macrocycle`, async ({ params, request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json(
      {
        id: `macro_mock_${macroCounter++}`,
        type: 'annual',
        mesocycles: [],
        objectives: '',
        ...body,
        planning_id: params.id,
      },
      { status: 201 },
    );
  }),

  // PATCH season/:id/macrocycle/:macroId — edita un macrociclo
  http.patch(`${API}/season/:id/macrocycle/:macroId`, async ({ params, request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json({
      id: params.macroId,
      type: 'annual',
      mesocycles: [],
      objectives: '',
      name: 'Macrociclo',
      start_date: '2026-01-01',
      end_date: '2026-12-31',
      ...body,
    });
  }),

  // DELETE season/:id/macrocycle/:macroId — borra un macrociclo
  http.delete(`${API}/season/:id/macrocycle/:macroId`, () => HttpResponse.json({ ok: true })),

  // ─────────────────────────────────────────────────────────────────────────────
  // MESOCYCLE
  // ─────────────────────────────────────────────────────────────────────────────

  // POST season/:id/macrocycle/:macroId/mesocycle
  http.post(`${API}/season/:id/macrocycle/:macroId/mesocycle`, async ({ params, request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json(
      {
        id: `meso_mock_${mesoCounter++}`,
        microcycles: [],
        objectives: [],
        ...body,
        macro_id: params.macroId,
      },
      { status: 201 },
    );
  }),

  // PATCH season/:id/macrocycle/:macroId/mesocycle/:mesoId
  http.patch(
    `${API}/season/:id/macrocycle/:macroId/mesocycle/:mesoId`,
    async ({ params, request }) => {
      const body = (await request.json()) as Record<string, unknown>;
      return HttpResponse.json({
        id: params.mesoId,
        microcycles: [],
        objectives: [],
        name: 'Mesociclo',
        type: 'preparation_general',
        start_date: '2026-01-01',
        end_date: '2026-03-31',
        ...body,
      });
    },
  ),

  // DELETE season/:id/macrocycle/:macroId/mesocycle/:mesoId
  http.delete(`${API}/season/:id/macrocycle/:macroId/mesocycle/:mesoId`, () =>
    HttpResponse.json({ ok: true }),
  ),

  // ─────────────────────────────────────────────────────────────────────────────
  // MICROCYCLE
  // ─────────────────────────────────────────────────────────────────────────────

  // POST season/:id/macrocycle/:macroId/mesocycle/:mesoId/microcycle
  http.post(
    `${API}/season/:id/macrocycle/:macroId/mesocycle/:mesoId/microcycle`,
    async ({ params, request }) => {
      const body = (await request.json()) as Record<string, unknown>;
      return HttpResponse.json(
        {
          id: `micro_mock_${microCounter++}`,
          days: [],
          notes: '',
          ...body,
          meso_id: params.mesoId,
        },
        { status: 201 },
      );
    },
  ),

  // PATCH season/:id/macrocycle/:macroId/mesocycle/:mesoId/microcycle/:microId
  http.patch(
    `${API}/season/:id/macrocycle/:macroId/mesocycle/:mesoId/microcycle/:microId`,
    async ({ params, request }) => {
      const body = (await request.json()) as Record<string, unknown>;
      return HttpResponse.json({
        id: params.microId,
        days: [],
        notes: '',
        name: 'Microciclo',
        focus: 'volume',
        start_date: '2026-01-01',
        end_date: '2026-01-07',
        ...body,
      });
    },
  ),

  // DELETE season/:id/macrocycle/:macroId/mesocycle/:mesoId/microcycle/:microId
  http.delete(`${API}/season/:id/macrocycle/:macroId/mesocycle/:mesoId/microcycle/:microId`, () =>
    HttpResponse.json({ ok: true }),
  ),
];
