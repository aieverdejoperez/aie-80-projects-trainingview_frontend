// MSW handlers — acciones del listado de temporadas (board de coach, F1).
// Doctrina API-ready: cada componente llama función tipada del contrato; MSW resuelve aquí.
// Cubre (ver features/planning/seasons/api/contracts/planning-actions.contract.ts):
//   DELETE planning/:id            → { ok: true }
//   POST   planning/:id/duplicate  → Planning duplicado (PlanningSchema)
//   PATCH  planning/:id/status     → Planning con el status actualizado
//
// FRONTEND-FIRST: AppApi NO expone hoy estas acciones de planning (solo activities/*).
// Este mock + los contratos Zod son la spec ejecutable que implementará el backend.
//
// REAL (Pedro): implementar estas 3 acciones en el módulo de Planning del AppApi —
//   · DELETE planning/{id}            → borrado real de la temporada (cascada del árbol).
//   · POST   planning/{id}/duplicate  → clona la temporada (nuevo id + nombre "… (copia)").
//   · PATCH  planning/{id}/status     → cambio de estado (activa/borrador/completada/archivada).
// Sustituir el mock transport-only por la implementación contra PostgreSQL SIN cambiar
// el contrato. Casing snake_case (acordado en el feature planning/seasons).

import { http, HttpResponse } from 'msw';

import planningDetailFx from './fixtures/planning-detail.json';

const API = process.env.NEXT_PUBLIC_API_BASE_URL ?? '/api';

// Id determinista del planning duplicado (sin Math.random: el mock es reproducible).
const DUPLICATED_ID = 'planning_duplicated_mock';

export const planningActionsHandlers = [
  // DELETE planning/:id → borra la temporada. Devuelve { ok: true } (200).
  http.delete(`${API}/planning/:id`, () => HttpResponse.json({ ok: true })),

  // POST planning/:id/duplicate → clona la temporada y devuelve el Planning resultante.
  // Mock transport: devuelve el fixture de detalle con id nuevo y nombre "… (copia)".
  http.post(`${API}/planning/:id/duplicate`, () =>
    HttpResponse.json(
      {
        ...planningDetailFx,
        id: DUPLICATED_ID,
        name: `${planningDetailFx.name} (copia)`,
      },
      { status: 201 },
    ),
  ),

  // PATCH planning/:id/status → cambio rápido de estado. Echo del fixture con el id de
  // la URL y el status recibido (la card refleja el nuevo estado sin recargar el árbol).
  http.patch(`${API}/planning/:id/status`, async ({ params, request }) => {
    const body = (await request.json()) as { status: string };
    return HttpResponse.json({
      ...planningDetailFx,
      id: params.id,
      status: body.status,
    });
  }),
];
