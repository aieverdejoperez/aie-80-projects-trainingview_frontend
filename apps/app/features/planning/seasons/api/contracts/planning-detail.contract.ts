// API contract — GET/PATCH /api/season/:id
//
// Detalle COMPLETO de un planning/temporada: la jerarquía entera de
// periodización (Planning → Macrocycle → Mesocycle → Microcycle → Day →
// Session). Es la shape que hoy consume la UI desde DATOS LOCALES
// (`lib/data/planning-store.ts`, clave localStorage `tv:planning:v1`):
// `state.active` es exactamente un `Planning` con todos sus macrocycles
// anidados. Este contrato cubre ese hueco que NO cubren
// planning-list (resumen de cards) ni planning-create (solo cabecera).
//
// ── FRONTEND-FIRST (gap backend) ──────────────────────────────────────
// AppApi NO expone hoy endpoints de planning-detalle. La superficie real
// de AppApi para este dominio es solo `activities/*` (calendario, ver
// calendar-view.contract.ts) + visibility/contracts de usuario. Por tanto
// este contrato es la SPEC EJECUTABLE: el backend (Pedro) implementará
// contra el shape definido aquí (mock transport-only primero, real después
// en el módulo de Planning). Casing camelCase del host .NET; aquí el modelo
// jerárquico reutiliza `PlanningSchema` de `_shared.ts` (NO se duplica).
//
// Rutas (alineadas con planning-list / planning-create, prefijo `season/`):
//   GET   season/:id  → PlanningSchema (temporada + mesos + micros + días)
//   PATCH season/:id  → PlanningSchema (guarda la edición del árbol)
//
// REAL (Pedro): exponer en backend como /season/* (no /planning); transport-mock
// de referencia TV-712 a actualizar.

import { apiClient } from '@/lib/api/client';
import type { z } from 'zod';

import { PlanningSchema } from './_shared';

// ─── GET season/:id ───────────────────────────────────────────────────
// La respuesta es el planning COMPLETO con toda su jerarquía anidada.
export const PlanningDetailResponseSchema = PlanningSchema;
export type PlanningDetailResponse = z.infer<typeof PlanningDetailResponseSchema>;

export async function getPlanningDetail(id: string): Promise<PlanningDetailResponse> {
  const response = await apiClient.get(`season/${id}`).json();
  return PlanningDetailResponseSchema.parse(response);
}

// ─── PATCH season/:id ─────────────────────────────────────────────────
// La UI guarda el árbol editado (el editor muta `active` y persiste). El
// body es el planning completo SIN los campos derivados/servidor (`id`
// viaja en la URL; `updated_at` lo fija el backend). El resto del árbol
// —macrocycles con sus mesos/micros/días/sesiones— viaja completo.
export const PlanningUpdateRequestSchema = PlanningSchema.omit({
  id: true,
  updated_at: true,
});
export type PlanningUpdateRequest = z.infer<typeof PlanningUpdateRequestSchema>;

export async function updatePlanning(
  id: string,
  body: PlanningUpdateRequest,
): Promise<PlanningDetailResponse> {
  const response = await apiClient.patch(`season/${id}`, { json: body }).json();
  return PlanningDetailResponseSchema.parse(response);
}
