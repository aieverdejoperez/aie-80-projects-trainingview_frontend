// MSW handlers — acciones del listado de temporadas (board de coach, F1).
// Doctrina API-ready: cada componente llama función tipada del contrato; MSW resuelve aquí.
// Cubre (ver features/planning/seasons/api/contracts/planning-actions.contract.ts):
//   DELETE season/:id            → { ok: true }
//   POST   season/:id/duplicate  → Planning duplicado (PlanningSchema)
//   PATCH  season/:id/status     → Planning con el status actualizado
//
// FRONTEND-FIRST: AppApi NO expone hoy estas acciones de temporada (solo activities/*).
// Este mock + los contratos Zod son la spec ejecutable que implementará el backend.
//
// REAL (Pedro): exponer en backend como /season/* (no /planning); transport-mock
// de referencia TV-712 a actualizar. Implementar estas 3 acciones en el módulo de
// temporada del AppApi —
//   · DELETE season/{id}            → borrado real de la temporada (cascada del árbol).
//   · POST   season/{id}/duplicate  → clona la temporada (nuevo id + nombre "… (copia)").
//   · PATCH  season/{id}/status     → cambio de estado (activa/borrador/completada/archivada).
// Sustituir el mock transport-only por la implementación contra PostgreSQL SIN cambiar
// el contrato. Casing snake_case (acordado en el feature planning/seasons).

import { http, HttpResponse } from 'msw';

import { getApiBaseUrl } from '@/lib/api/base-url';
import planningDetailFx from './fixtures/planning-detail.json';

const API = getApiBaseUrl();

// Id determinista del planning duplicado (sin Math.random: el mock es reproducible).
const DUPLICATED_ID = 'planning_duplicated_mock';

export const planningActionsHandlers = [
  // DELETE season/:id → borra la temporada. Devuelve { ok: true } (200).
  http.delete(`${API}/season/:id`, () => HttpResponse.json({ ok: true })),

  // POST season/:id/duplicate → clona la temporada y devuelve el Planning resultante.
  // Mock transport: devuelve el fixture de detalle con id nuevo y nombre "… (copia)".
  http.post(`${API}/season/:id/duplicate`, () =>
    HttpResponse.json(
      {
        ...planningDetailFx,
        id: DUPLICATED_ID,
        name: `${planningDetailFx.name} (copia)`,
      },
      { status: 201 },
    ),
  ),

  // PATCH season/:id/status → cambio rápido de estado. Echo del fixture con el id de
  // la URL y el status recibido (la card refleja el nuevo estado sin recargar el árbol).
  http.patch(`${API}/season/:id/status`, async ({ params, request }) => {
    const body = (await request.json()) as { status: string };
    return HttpResponse.json({
      ...planningDetailFx,
      id: params.id,
      status: body.status,
    });
  }),
];
