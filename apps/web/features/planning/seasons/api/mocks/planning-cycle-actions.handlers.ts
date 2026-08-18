// MSW handlers — CRUD granular de ciclos de temporada (F2 editor jerárquico).
// Doctrina API-ready: cada función de contrato llama apiClient; MSW resuelve aquí.
// Cubre (ver planning-cycle-actions.contract.ts — base `plan/:planId`, doctrina
// Temporada≠Planificación: el árbol es de la PLANIFICACIÓN):
//   POST/PATCH/DELETE plan/:planId/macrocycle[/:macroId]
//   POST/PATCH/DELETE plan/:planId/macrocycle/:macroId/mesocycle[/:mesoId]
//   POST/PATCH/DELETE plan/:planId/macrocycle/:macroId/mesocycle/:mesoId/microcycle[/:microId]
//
// STATEFUL: cada mutación actualiza el árbol del plan en _seasons-store.ts para que
// el GET plan/:planId subsiguiente devuelva el estado actualizado (como un backend real).
// FRONTEND-FIRST: Pedro implementa estos endpoints contra la spec de los contratos.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import {
  addMacro,
  addMeso,
  addMicro,
  deleteMacro,
  deleteMeso,
  deleteMicro,
  updateMacro,
  updateMeso,
  updateMicro,
} from './_seasons-store';

const API = getApiBaseUrl();

export const planningCycleActionsHandlers = [
  // ── MACROCYCLE ────────────────────────────────────────────────────────────

  http.post(`${API}/plan/:planId/macrocycle`, async ({ params, request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    const macro = addMacro(String(params.planId), body);
    return HttpResponse.json(macro, { status: 201 });
  }),

  http.patch(`${API}/plan/:planId/macrocycle/:macroId`, async ({ params, request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    const updated = updateMacro(String(params.planId), String(params.macroId), body);
    return HttpResponse.json(
      updated ?? {
        id: params.macroId,
        mesocycles: [],
        objectives: [],
        ...body,
      },
    );
  }),

  http.delete(`${API}/plan/:planId/macrocycle/:macroId`, ({ params }) => {
    deleteMacro(String(params.planId), String(params.macroId));
    return HttpResponse.json({ ok: true });
  }),

  // ── MESOCYCLE ─────────────────────────────────────────────────────────────

  http.post(`${API}/plan/:planId/macrocycle/:macroId/mesocycle`, async ({ params, request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    const meso = addMeso(String(params.planId), String(params.macroId), body);
    return HttpResponse.json(meso ?? { id: 'meso_fallback', microcycles: [], ...body }, {
      status: 201,
    });
  }),

  http.patch(
    `${API}/plan/:planId/macrocycle/:macroId/mesocycle/:mesoId`,
    async ({ params, request }) => {
      const body = (await request.json()) as Record<string, unknown>;
      const updated = updateMeso(
        String(params.planId),
        String(params.macroId),
        String(params.mesoId),
        body,
      );
      return HttpResponse.json(
        updated ?? {
          id: params.mesoId,
          microcycles: [],
          objectives: [],
          ...body,
        },
      );
    },
  ),

  http.delete(`${API}/plan/:planId/macrocycle/:macroId/mesocycle/:mesoId`, ({ params }) => {
    deleteMeso(String(params.planId), String(params.macroId), String(params.mesoId));
    return HttpResponse.json({ ok: true });
  }),

  // ── MICROCYCLE ────────────────────────────────────────────────────────────

  http.post(
    `${API}/plan/:planId/macrocycle/:macroId/mesocycle/:mesoId/microcycle`,
    async ({ params, request }) => {
      const body = (await request.json()) as Record<string, unknown>;
      const micro = addMicro(
        String(params.planId),
        String(params.macroId),
        String(params.mesoId),
        body,
      );
      return HttpResponse.json(micro ?? { id: 'micro_fallback', days: [], notes: '', ...body }, {
        status: 201,
      });
    },
  ),

  http.patch(
    `${API}/plan/:planId/macrocycle/:macroId/mesocycle/:mesoId/microcycle/:microId`,
    async ({ params, request }) => {
      const body = (await request.json()) as Record<string, unknown>;
      const updated = updateMicro(
        String(params.planId),
        String(params.macroId),
        String(params.mesoId),
        String(params.microId),
        body,
      );
      return HttpResponse.json(
        updated ?? {
          id: params.microId,
          days: [],
          notes: '',
          focus: 'volume',
          ...body,
        },
      );
    },
  ),

  http.delete(
    `${API}/plan/:planId/macrocycle/:macroId/mesocycle/:mesoId/microcycle/:microId`,
    ({ params }) => {
      deleteMicro(
        String(params.planId),
        String(params.macroId),
        String(params.mesoId),
        String(params.microId),
      );
      return HttpResponse.json({ ok: true });
    },
  ),
];
