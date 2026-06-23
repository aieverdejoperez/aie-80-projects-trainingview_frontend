// API contract — MI EQUIPO (R015 · miembros del equipo del coach/atleta).
//
// ⚠️ FRONTEND-FIRST (TV-699) · GAP BACKEND ⚠️
// El AppApi NO expone hoy ningún endpoint de equipo/roster. Por tanto este contrato
// es la SPEC EJECUTABLE que el FE espera y que el backend implementará después. El
// mock/fixture (my-team.handlers.ts + fixtures/my-team.json) ES la spec; los schemas
// hacen strict-match a él. Ruta prevista (prefijo /api/v1 lo añade apiClient):
//   GET planning/my-team   → { members: TeamMember[], teamName? }
//
// ⚠️ SHAPE PRELIMINAR — validar con diseño Laurent.
// Aún no hay frame Figma cerrado para R015; los campos derivan de la necesidad
// (roster del equipo con rol y estado). Ajustar al llegar el diseño sin romper el
// strict.
//
// ENDURECIDO strict-by-default (patrón profile.contract.ts, CONTRACT_AUDIT §5/§6 D3):
// response schema `.strict()`, casing único camelCase end-to-end. Los `.optional()`
// reflejan campos genuinamente ausentes (avatarUrl, joinedAtUtc, teamName).
//
// Estado: contrato + mock listos (spec ejecutable).

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

// ─── Enums del dominio equipo ──────────────────────────────────────
export const TeamMemberRoleSchema = z.enum(['athlete', 'assistant_coach', 'staff']);
export type TeamMemberRole = z.infer<typeof TeamMemberRoleSchema>;

export const TeamMemberStatusSchema = z.enum(['active', 'invited']);
export type TeamMemberStatus = z.infer<typeof TeamMemberStatusSchema>;

// ─── Miembro del equipo ────────────────────────────────────────────
export const TeamMemberSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    /** URL del avatar (opcional: puede no tener foto). */
    avatarUrl: z.string().url().nullable().optional(),
    /** Rol del miembro dentro del equipo. */
    role: TeamMemberRoleSchema,
    /** Estado del miembro (activo o invitación pendiente). */
    status: TeamMemberStatusSchema,
    /** Fecha de incorporación, ISO 8601 en UTC (offset Z). */
    joinedAtUtc: z.string().datetime({ offset: true }).optional(),
  })
  .strict();
export type TeamMember = z.infer<typeof TeamMemberSchema>;

export const MyTeamResponseSchema = z
  .object({
    members: z.array(TeamMemberSchema),
    /** Nombre del equipo (opcional: puede no estar nombrado). */
    teamName: z.string().optional(),
  })
  .strict();
export type MyTeamResponse = z.infer<typeof MyTeamResponseSchema>;

/** GET planning/my-team → miembros del equipo. */
export async function getMyTeam(): Promise<MyTeamResponse> {
  const response = await apiClient.get('planning/my-team').json();
  return MyTeamResponseSchema.parse(response);
}
