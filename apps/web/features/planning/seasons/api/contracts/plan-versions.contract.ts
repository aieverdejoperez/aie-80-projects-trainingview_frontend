// API contract — VERSIONES de planificación de una temporada.
//
// Doctrina Temporada≠Planificación (SEASON_PLANNING_MODEL.md §3.3): una
// temporada tiene N planificaciones VERSIONADAS, UNA activa (el backend
// persiste cuál — fuente de verdad multi-dispositivo). Ninguna plataforma
// líder versiona el plan — esto es diferenciador y alimenta el flywheel de
// SIKU (re-plan conversacional = nueva versión). El "tipo" de versión
// (maestra/re-plan/contingencia) se retiró del dominio (TV-706, 2026-07-15):
// es semántica FE/SIKU, no dato persistido.
//
// AppApi y el mock MSW implementan este contrato de TrainingPlanning.
//
// Rutas:
//   GET  season/:seasonId/plan/list    → { plannings: PlanVersionSummary[] }
//   POST season/:seasonId/plan/create  → Planning (nueva versión; opcionalmente
//                                        copia de otra vía copy_from_plan_id)
//   GET  season/:seasonId/plan/active  → Planning (árbol completo de la ACTIVA)
//   POST plan/:planId/activate         → Planning (la recién activada; el
//                                        backend desactiva la anterior)

import { apiClient } from '@/lib/api/client';
import { SELF, type Subject, subjectSearchParams } from '@/lib/coaching/subject';
import { HTTPError } from 'ky';
import { z } from 'zod';

import { PlanningSchema } from './_shared';

/**
 * Opciones de red con el sujeto (`lib/coaching/subject.ts`) ya traducido a query.
 *
 * Devuelve `undefined` —no `{ searchParams: {} }`— cuando el sujeto es `self`: así la
 * petición del caso de siempre queda literalmente igual que antes, sin `?` de más que
 * pudiera romper una caché HTTP o un matcher de MSW mal anclado.
 */
function subjectOptions(subject: Subject): { searchParams: Record<string, string> } | undefined {
  const searchParams = subjectSearchParams(subject);
  return Object.keys(searchParams).length > 0 ? { searchParams } : undefined;
}

// Resumen de una versión (fila del selector de planificaciones, sin árbol).
export const PlanVersionSummarySchema = PlanningSchema.pick({
  id: true,
  name: true,
  season_id: true,
  is_active: true,
  start_date: true,
  end_date: true,
  updated_at: true,
}).strip();
export type PlanVersionSummary = z.infer<typeof PlanVersionSummarySchema>;

export const PlanVersionListResponseSchema = z
  .object({
    plannings: z.array(PlanVersionSummarySchema),
  })
  .passthrough();
export type PlanVersionListResponse = z.infer<typeof PlanVersionListResponseSchema>;

// ─── GET season/:seasonId/plan/list ───────────────────────────────────
// El sujeto viaja también aquí: el selector de versiones tiene que enseñar las del
// atleta que se está mirando. Si se quedara con las del entrenador, el desplegable
// ofrecería activar planificaciones que no son de esa persona.
export async function getPlanVersions(
  seasonId: string,
  subject: Subject = SELF,
): Promise<PlanVersionListResponse> {
  const response = await apiClient
    .get(`season/${seasonId}/plan/list`, subjectOptions(subject))
    .json();
  return PlanVersionListResponseSchema.parse(response);
}

// ─── POST season/:seasonId/plan/create ────────────────────────────────
// Crea una versión nueva. `copy_from_plan_id`: clona el árbol de otra versión
// (caso "Plan B" / re-plan que parte de la maestra); sin él, árbol vacío.
// Fechas opcionales: heredan el marco de la temporada; una re-plan puede acotar
// su rango al tiempo restante (la fecha de la carrera A no se mueve).
export const PlanCreateRequestSchema = z
  .object({
    name: z.string().min(1).max(120),
    copy_from_plan_id: z.string().optional(),
    start_date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD')
      .optional(),
    end_date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD')
      .optional(),
  })
  .strict();
export type PlanCreateRequest = z.input<typeof PlanCreateRequestSchema>;

export const PlanCreateResponseSchema = PlanningSchema;
export type PlanCreateResponse = z.infer<typeof PlanCreateResponseSchema>;

export async function createPlan(
  seasonId: string,
  body: PlanCreateRequest,
): Promise<PlanCreateResponse> {
  const parsed = PlanCreateRequestSchema.parse(body);
  try {
    const response = await apiClient
      .post(`season/${seasonId}/plan/create`, { json: parsed })
      .json();
    return PlanCreateResponseSchema.parse(response);
  } catch (error) {
    if (error instanceof HTTPError) {
      const errBody = await error.response.text();
      console.error('Create plan failed:', errBody);
    }
    throw error;
  }
}

// ─── GET season/:seasonId/plan/active ─────────────────────────────────
// El 99% de los casos: el board muestra la planificación activa sin conocer su
// id (la URL /season/<slug>/plan no lleva hash de plan).
export const ActivePlanResponseSchema = PlanningSchema;
export type ActivePlanResponse = z.infer<typeof ActivePlanResponseSchema>;

export async function getActivePlan(
  seasonId: string,
  subject: Subject = SELF,
): Promise<ActivePlanResponse> {
  const response = await apiClient
    .get(`season/${seasonId}/plan/active`, subjectOptions(subject))
    .json();
  return ActivePlanResponseSchema.parse(response);
}

// ─── POST plan/:planId/activate ───────────────────────────────────────
// Activa esta versión (desactiva la anterior; el Season.active_planning_id
// pasa a apuntar aquí). Devuelve la planificación recién activada.
export const ActivatePlanResponseSchema = PlanningSchema;
export type ActivatePlanResponse = z.infer<typeof ActivatePlanResponseSchema>;

export async function activatePlan(planId: string): Promise<ActivatePlanResponse> {
  const response = await apiClient.post(`plan/${planId}/activate`).json();
  return ActivatePlanResponseSchema.parse(response);
}
