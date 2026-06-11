// API contract — MIS COACHES (R014 · listado de coaches del atleta).
//
// ⚠️ FRONTEND-FIRST (TV-699) · GAP BACKEND ⚠️
// El AppApi NO expone hoy ningún endpoint de relación atleta↔coach. Por tanto este
// contrato es la SPEC EJECUTABLE que el FE espera y que el backend implementará
// después. El mock/fixture (my-coaches.handlers.ts + fixtures/my-coaches.json) ES la
// spec; los schemas hacen strict-match a él. Ruta prevista (prefijo /api/v1 lo añade
// apiClient):
//   GET planning/my-coaches   → { coaches: Coach[] }
//
// ⚠️ SHAPE PRELIMINAR — validar con diseño Laurent.
// Aún no hay frame Figma cerrado para R014; los campos derivan de la necesidad
// (lista de coaches con su relación y deportes). Ajustar al llegar el diseño sin
// romper el strict.
//
// ENDURECIDO strict-by-default (patrón profile.contract.ts, CONTRACT_AUDIT §5/§6 D3):
// response schema `.strict()`, casing único camelCase end-to-end. Los `.optional()`
// reflejan campos genuinamente ausentes en algunos coaches del fixture (avatarUrl,
// since).
//
// Estado: contrato + mock listos (spec ejecutable).

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

// ─── Enum del estado de la relación atleta↔coach ───────────────────
export const CoachRelationshipSchema = z.enum(['active', 'invited', 'past']);
export type CoachRelationship = z.infer<typeof CoachRelationshipSchema>;

// ─── Coach del atleta ──────────────────────────────────────────────
export const CoachSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    /** URL del avatar (opcional: puede no tener foto). */
    avatarUrl: z.string().url().nullable().optional(),
    /** Deportes/disciplinas que entrena el coach. */
    sports: z.array(z.string()),
    /** Estado de la relación con este coach. */
    relationship: CoachRelationshipSchema,
    /** Fecha de inicio de la relación, ISO 8601 en UTC (offset Z). */
    since: z.string().datetime({ offset: true }).optional(),
  })
  .strict();
export type Coach = z.infer<typeof CoachSchema>;

export const MyCoachesResponseSchema = z
  .object({
    coaches: z.array(CoachSchema),
  })
  .strict();
export type MyCoachesResponse = z.infer<typeof MyCoachesResponseSchema>;

/** GET planning/my-coaches → coaches del atleta. */
export async function getMyCoaches(): Promise<MyCoachesResponse> {
  const response = await apiClient.get('planning/my-coaches').json();
  return MyCoachesResponseSchema.parse(response);
}
