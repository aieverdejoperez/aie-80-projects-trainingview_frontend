// MSW handlers — VERSIONES de planificación de una temporada.
// Doctrina API-ready: cada componente llama función tipada del contrato; MSW resuelve aquí.
// Cubre (ver plan-versions.contract.ts):
//   GET  season/:seasonId/plan/list    → { plannings: PlanVersionSummary[] }
//   POST season/:seasonId/plan/create  → Planning (nueva versión, inactiva)
//   GET  season/:seasonId/plan/active  → Planning (árbol completo de la activa)
//   POST plan/:planId/activate         → Planning (recién activada; desactiva la anterior)
//
// FRONTEND-FIRST: AppApi NO expone hoy estos endpoints. Este mock + el contrato
// Zod son la spec ejecutable para Pedro. STATEFUL sobre _seasons-store.ts: la
// temporada sample-1 arranca con 2 versiones (maestra activa + Plan B contingencia).

import { http, HttpResponse } from 'msw';

import { getApiBaseUrl } from '@/lib/api/base-url';
import { activatePlan, addPlan, ensureActivePlan, listPlans, planSummary } from './_seasons-store';

const API = getApiBaseUrl();

export const planVersionsHandlers = [
  // GET season/:seasonId/plan/list → resúmenes de todas las versiones (sin árbol).
  http.get(`${API}/season/:seasonId/plan/list`, ({ params }) =>
    HttpResponse.json({
      plannings: listPlans(String(params.seasonId)).map(planSummary),
    }),
  ),

  // GET season/:seasonId/plan/active → árbol completo de la versión ACTIVA.
  // Si la temporada aún no tiene plan (seed de lista), crea la maestra vacía
  // con el marco de la temporada — igual que el backend en el alta.
  http.get(`${API}/season/:seasonId/plan/active`, ({ params }) =>
    HttpResponse.json(ensureActivePlan(String(params.seasonId))),
  ),

  // POST season/:seasonId/plan/create → nueva versión (inactiva hasta activarla).
  http.post(`${API}/season/:seasonId/plan/create`, async ({ params, request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json(addPlan(String(params.seasonId), body), {
      status: 201,
    });
  }),

  // POST plan/:planId/activate → activa esta versión y desactiva sus hermanas.
  http.post(`${API}/plan/:planId/activate`, ({ params }) => {
    const plan = activatePlan(String(params.planId));
    if (!plan) return HttpResponse.json({ error: 'plan_not_found' }, { status: 404 });
    return HttpResponse.json(plan);
  }),
];
