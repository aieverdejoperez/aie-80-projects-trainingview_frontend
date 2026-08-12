// MSW handlers — acciones de TEMPORADA (borrar / duplicar / estado).
// Doctrina API-ready: cada componente llama función tipada del contrato; MSW resuelve aquí.
// Cubre (ver season-actions.contract.ts):
//   DELETE season/:id            → { ok: true } (borra temporada + planes, cascada)
//   POST   season/:id/duplicate  → Season duplicado (planes clonados)
//   PATCH  season/:id/status     → Season con el status actualizado
//
// FRONTEND-FIRST: AppApi NO expone hoy estas acciones. Este mock + los contratos
// Zod son la spec ejecutable para Pedro (módulo TrainingPlanning, PostgreSQL):
// implementar contra la misma shape SIN cambiar el contrato. Casing snake_case.
//
// STATEFUL: opera sobre _seasons-store.ts (el GET season/list posterior refleja
// el borrado/duplicado/estado, igual que un backend real).

import { http, HttpResponse } from 'msw';

import { getApiBaseUrl } from '@/lib/api/base-url';
import { deleteSeason, duplicateSeason, findSeason, setSeasonStatus } from './_seasons-store';

const API = getApiBaseUrl();

export const seasonActionsHandlers = [
  // DELETE season/:id → borra la temporada (y sus planificaciones, cascada).
  http.delete(`${API}/season/:id`, ({ params }) => {
    deleteSeason(String(params.id));
    return HttpResponse.json({ ok: true });
  }),

  // POST season/:id/duplicate → clona la temporada y devuelve el Season nuevo.
  http.post(`${API}/season/:id/duplicate`, ({ params }) => {
    const copy = duplicateSeason(String(params.id));
    if (!copy) return HttpResponse.json({ error: 'season_not_found' }, { status: 404 });
    return HttpResponse.json(copy, { status: 201 });
  }),

  // PATCH season/:id/status → cambio rápido de estado desde la card.
  http.patch(`${API}/season/:id/status`, async ({ params, request }) => {
    const body = (await request.json()) as { status: string };
    const updated = setSeasonStatus(String(params.id), body.status);
    if (updated) return HttpResponse.json(updated);
    // Id no seedeado: echo tolerante para no romper el flujo de la card.
    return HttpResponse.json({
      ...findSeason(String(params.id)),
      id: params.id,
      ...body,
    });
  }),
];
