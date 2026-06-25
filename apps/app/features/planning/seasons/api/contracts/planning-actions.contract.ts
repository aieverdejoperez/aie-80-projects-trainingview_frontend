// API contract — acciones del listado de temporadas (board de coach, F1).
// Diseño Figma 16059-8602: cada card del listado ofrece borrar, duplicar y
// archivar/cambiar de estado.
//
// ── FRONTEND-FIRST (gap backend) ──────────────────────────────────────
// AppApi NO expone hoy endpoints de planning (solo activities/* + visibility).
// Este contrato + su mock MSW son la SPEC EJECUTABLE: el backend (Pedro)
// implementará contra el shape definido aquí (mock MSW primero en frontend,
// real después en el módulo de Planning). Casing snake_case del feature,
// `.strict()` en request/response.
//
// Rutas (prefijo `season/`, alineadas con list/detail/create):
//   DELETE season/:id            → { ok: true }
//   POST   season/:id/duplicate  → Planning duplicado (PlanningSchema)
//   PATCH  season/:id/status     → Planning con el status actualizado
//
// REAL (Pedro): exponer en backend como /season/* (no /planning); transport-mock
// de referencia TV-712 a actualizar.
//
// NOTA cambio de estado: el `updatePlanning` de planning-detail.contract.ts ya
// admite `status` (es un campo opcional del PlanningSchema), por lo que archivar
// puede hacerse con un PATCH season/:id completo. Para acciones rápidas desde la
// card (sin reenviar todo el árbol) se añade aquí `setPlanningStatus`, un PATCH
// parcial dedicado.
//
// TODO F2/F3: los CRUD granulares de macro/meso/micro/sesión (crear/editar/borrar
// nodos del árbol) NO entran en F1 — se añadirán en sus propios contratos.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

import { PlanningSchema, PlanningStatusSchema } from './_shared';

// ─── DELETE season/:id ────────────────────────────────────────────────
export const DeletePlanningResponseSchema = z.object({ ok: z.literal(true) }).strict();
export type DeletePlanningResponse = z.infer<typeof DeletePlanningResponseSchema>;

export async function deletePlanning(id: string): Promise<DeletePlanningResponse> {
  const response = await apiClient.delete(`season/${id}`).json();
  return DeletePlanningResponseSchema.parse(response);
}

// ─── POST season/:id/duplicate ────────────────────────────────────────
// Devuelve el Planning duplicado completo (nuevo id, árbol clonado). El backend
// genera el id y el nombre ("… (copia)"); el frontend reparsea contra el schema.
export const DuplicatePlanningResponseSchema = PlanningSchema;
export type DuplicatePlanningResponse = z.infer<typeof DuplicatePlanningResponseSchema>;

export async function duplicatePlanning(id: string): Promise<DuplicatePlanningResponse> {
  const response = await apiClient.post(`season/${id}/duplicate`).json();
  return DuplicatePlanningResponseSchema.parse(response);
}

// ─── PATCH season/:id/status ──────────────────────────────────────────
// Cambio rápido de estado desde la card (archivar, activar, marcar completada…)
// sin reenviar el árbol entero. Body mínimo: solo el nuevo status.
export const SetPlanningStatusRequestSchema = z.object({ status: PlanningStatusSchema }).strict();
export type SetPlanningStatusRequest = z.infer<typeof SetPlanningStatusRequestSchema>;

export const SetPlanningStatusResponseSchema = PlanningSchema;
export type SetPlanningStatusResponse = z.infer<typeof SetPlanningStatusResponseSchema>;

export async function setPlanningStatus(
  id: string,
  status: SetPlanningStatusRequest['status'],
): Promise<SetPlanningStatusResponse> {
  const parsed = SetPlanningStatusRequestSchema.parse({ status });
  const response = await apiClient.patch(`season/${id}/status`, { json: parsed }).json();
  return SetPlanningStatusResponseSchema.parse(response);
}
