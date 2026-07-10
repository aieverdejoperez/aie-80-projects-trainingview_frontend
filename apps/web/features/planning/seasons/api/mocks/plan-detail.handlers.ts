// MSW handlers — PLANIFICACIÓN detalle (árbol completo de periodización).
// Doctrina API-ready: cada componente llama función tipada del contrato; MSW resuelve aquí.
// Cubre GET/PATCH plan/:planId (ver plan-detail.contract.ts).
//
// Doctrina Temporada≠Planificación: el árbol es del PLAN (antes GET season/:id).
// FRONTEND-FIRST: AppApi NO expone hoy plan/*. Este mock + el contrato Zod son
// la spec ejecutable que implementará Pedro (módulo TrainingPlanning).

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import { getPlan, updatePlanTree } from './_seasons-store';
import planDetailFx from './fixtures/plan-detail.json';

const API = getApiBaseUrl();

export const planDetailHandlers = [
  // GET plan/:planId → Planning completo (plan + macros + mesos + micros + días + sesiones).
  // El store se pre-seedea con la maestra de sample-1 (+ Plan B) y se actualiza en
  // cada CRUD, por lo que siempre refleja el estado actual. Para ids no conocidos
  // se cae al fixture inyectando el id solicitado (deep-link tolerante).
  http.get(`${API}/plan/:planId`, ({ params }) => {
    const planId = String(params.planId);
    const plan = getPlan(planId);
    if (plan) return HttpResponse.json(plan);
    return HttpResponse.json({ ...planDetailFx, id: planId });
  }),

  // PATCH plan/:planId → guarda el árbol editado y devuelve el plan resultante.
  http.patch(`${API}/plan/:planId`, async ({ params, request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json(updatePlanTree(String(params.planId), body));
  }),
];
