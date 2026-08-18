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
import {
  activatePlan,
  addPlan,
  athleteActivePlan,
  ensureActivePlan,
  listPlans,
  planSummary,
} from './_seasons-store';

const API = getApiBaseUrl();

/** Sujeto de la petición (`lib/coaching/subject.ts` lo pone en la query). */
function readSubjectParams(request: Request) {
  const url = new URL(request.url);
  return {
    athleteId: url.searchParams.get('athleteId'),
    groupId: url.searchParams.get('groupId'),
  };
}

export const planVersionsHandlers = [
  // GET season/:seasonId/plan/list → resúmenes de todas las versiones (sin árbol).
  http.get(`${API}/season/:seasonId/plan/list`, ({ params, request }) => {
    const seasonId = String(params.seasonId);
    const { athleteId, groupId } = readSubjectParams(request);
    // Un grupo no tiene "sus" versiones mientras no exista la agregación: lista vacía
    // antes que las del entrenador disfrazadas de las del grupo.
    if (groupId) return HttpResponse.json({ plannings: [] });
    if (athleteId) {
      return HttpResponse.json({
        plannings: [planSummary(athleteActivePlan(seasonId, athleteId))],
      });
    }
    return HttpResponse.json({
      plannings: listPlans(seasonId).map(planSummary),
    });
  }),

  // GET season/:seasonId/plan/active → árbol completo de la versión ACTIVA.
  // Si la temporada aún no tiene plan (seed de lista), crea la maestra vacía
  // con el marco de la temporada — igual que el backend en el alta.
  // Con `athleteId` sirve el árbol derivado de ese atleta (mock, ver _seasons-store).
  http.get(`${API}/season/:seasonId/plan/active`, ({ params, request }) => {
    const seasonId = String(params.seasonId);
    const { athleteId, groupId } = readSubjectParams(request);
    if (groupId) {
      return HttpResponse.json(
        { error: 'group_plan_not_supported' },
        // 501: el endpoint existe, la agregación por grupo no. Un 200 con el plan del
        // entrenador sería la respuesta mentirosa que este paso viene a eliminar.
        { status: 501 },
      );
    }
    if (athleteId) return HttpResponse.json(athleteActivePlan(seasonId, athleteId));
    return HttpResponse.json(ensureActivePlan(seasonId));
  }),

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
