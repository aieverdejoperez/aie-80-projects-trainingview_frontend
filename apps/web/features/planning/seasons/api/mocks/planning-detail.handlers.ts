// MSW handlers — temporada DETALLE (temporada completa).
// Doctrina API-ready: cada componente llama función tipada del contrato; MSW resuelve aquí.
// Cubre GET/PATCH season/:id (ver features/planning/seasons/api/contracts/planning-detail.contract.ts).
//
// FRONTEND-FIRST: AppApi NO expone hoy season/:id (solo activities/* + visibility).
// Este mock + el contrato Zod son la spec ejecutable que implementará el backend.
//
// REAL (Pedro): exponer en backend como /season/* (no /planning); transport-mock
// de referencia TV-712 a actualizar.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import { findSeason } from './_seasons-store';
import planningDetailFx from './fixtures/planning-detail.json';

const API = getApiBaseUrl();

export const planningDetailHandlers = [
  // GET season/:id → Planning completo (temporada + macros + mesos + micros + días + sesiones)
  // Si la temporada se creó en esta sesión (store stateful), se devuelve tal cual;
  // si no (p.ej. demo por URL directa), se cae al fixture inyectando el id solicitado.
  http.get(`${API}/season/:id`, ({ params }) => {
    const id = String(params.id);
    const found = findSeason(id);
    // List stubs pre-seeded in the store lack macrocycles; only use the store
    // entry if it's a full detail object (created via addSeason or PATCH).
    const isFullDetail = found && 'macrocycles' in found;
    return HttpResponse.json(isFullDetail ? found : { ...planningDetailFx, id });
  }),

  // PATCH season/:id → guarda el árbol editado y devuelve el planning resultante.
  // Mock transport: refleja el body recibido (echo) con el id de la URL y un updated_at fresco.
  http.patch(`${API}/season/:id`, async ({ params, request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json({
      ...body,
      id: params.id,
      updated_at: new Date().toISOString(),
    });
  }),
];
