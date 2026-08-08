// API contract — MI EQUIPO (R015 · quién trabaja en esta temporada).
//
// ⚠️ FRONTEND-FIRST (TV-699) · GAP BACKEND ⚠️
// El AppApi NO expone hoy ningún endpoint de equipo/roster. Por tanto este contrato
// es la SPEC EJECUTABLE que el FE espera y que el backend implementará después. El
// mock/fixture (my-team.handlers.ts + fixtures/my-team.json) ES la spec; los schemas
// hacen strict-match a él. Rutas previstas (el prefijo /api/v1 lo añade apiClient):
//   GET    planning/my-team                          → { members, teamName? }
//   POST   planning/my-team/invitations              → TeamMember (status: invited)
//   POST   planning/my-team/invitations/{id}/resend  → { invitedAtUtc, expiresAtUtc }
//   PATCH  planning/my-team/members/{id}             → TeamMember
//   DELETE planning/my-team/members/{id}             → 204
//
// POR QUÉ ES UNA UNIÓN DISCRIMINADA Y NO UN OBJETO CON TODO OPCIONAL
//
// Un atleta, un coach asistente y un fisio no comparten casi ningún dato. Al atleta se
// le mide el CUMPLIMIENTO contra el plan; al asistente, QUÉ PUEDE TOCAR del plan; al
// staff, su FUNCIÓN. Metido todo en un objeto plano con seis opcionales, nada impide
// mandar el cumplimiento de un fisioterapeuta —un dato que no significa nada— y la
// pantalla tendría que decidir en tiempo de render qué campos son de mentira.
// Discriminando por `role`, cada figura declara exactamente lo suyo y el typecheck
// impide construir a mano un miembro imposible.
//
// Lo COMÚN (id, nombre, avatar, estado, alta, datos de invitación) vive en `memberBase`
// y lo hereda cada rama: si el estado de invitación se escribiera tres veces, tarde o
// temprano dos de ellas dirían cosas distintas.
//
// ENDURECIDO strict-by-default (patrón profile.contract.ts, CONTRACT_AUDIT §5/§6 D3):
// cada rama `.strict()`, casing único camelCase end-to-end.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

// ─── Enums del dominio equipo ──────────────────────────────────────
export const TeamMemberRoleSchema = z.enum(['athlete', 'assistant_coach', 'staff']);
export type TeamMemberRole = z.infer<typeof TeamMemberRoleSchema>;

export const TeamMemberStatusSchema = z.enum(['active', 'invited']);
export type TeamMemberStatus = z.infer<typeof TeamMemberStatusSchema>;

/** Qué puede hacer un coach asistente con el plan de la temporada. */
export const TeamPermissionSchema = z.enum(['edit', 'view']);
export type TeamPermission = z.infer<typeof TeamPermissionSchema>;

// ─── Base común a las tres figuras ─────────────────────────────────
const memberBase = {
  id: z.string().min(1),
  name: z.string().min(1),
  /** URL del avatar (opcional: puede no tener foto). */
  avatarUrl: z.string().url().nullable().optional(),
  /** Estado del miembro (activo o invitación pendiente). */
  status: TeamMemberStatusSchema,
  /** Fecha de incorporación, ISO 8601 en UTC. Ausente mientras está invitado. */
  joinedAtUtc: z.string().datetime({ offset: true }).optional(),
  /** Correo al que se envió la invitación. Sólo en `invited`. */
  email: z.string().email().optional(),
  /** Envío de la invitación. Sólo en `invited`. */
  invitedAtUtc: z.string().datetime({ offset: true }).optional(),
  /**
   * Caducidad de la invitación. Sólo en `invited`. Sin esto una invitación pendiente
   * no se puede gestionar: no se sabe si reenviarla o si ya no sirve de nada.
   */
  expiresAtUtc: z.string().datetime({ offset: true }).optional(),
};

/** Cumplimiento del atleta contra el plan que se le puso. */
export const TeamComplianceSchema = z
  .object({
    /** Sesiones completadas en la ventana. */
    completed: z.number().int().nonnegative(),
    /** Sesiones planificadas en la ventana. `0` = no tiene plan asignado. */
    planned: z.number().int().nonnegative(),
    /** Días de la ventana que resume el cociente (el diseño usa 28). */
    windowDays: z.number().int().positive(),
  })
  .strict();
export type TeamCompliance = z.infer<typeof TeamComplianceSchema>;

/** La siguiente sesión que le toca al atleta. `null` si no tiene ninguna. */
export const TeamNextSessionSchema = z
  .object({
    title: z.string().min(1),
    /** Código del catálogo, para el color y el pictograma. */
    sport: z.string().min(1),
    startAtUtc: z.string().datetime({ offset: true }),
  })
  .strict();
export type TeamNextSession = z.infer<typeof TeamNextSessionSchema>;

// ─── Atleta ────────────────────────────────────────────────────────
export const TeamAthleteSchema = z
  .object({
    ...memberBase,
    role: z.literal('athlete'),
    /** Códigos del catálogo. Sólo para color y pictograma. */
    sports: z.array(z.string()),
    /** Nombres ya traducidos por el catálogo: el `code` no se enseña. */
    sportLabels: z.array(z.string()),
    /** Ausente mientras la invitación está pendiente: aún no tiene plan. */
    compliance: TeamComplianceSchema.optional(),
    lastActivityAtUtc: z.string().datetime({ offset: true }).optional(),
    nextSession: TeamNextSessionSchema.nullable().optional(),
  })
  .strict();
export type TeamAthlete = z.infer<typeof TeamAthleteSchema>;

// ─── Coach asistente ───────────────────────────────────────────────
export const TeamAssistantSchema = z
  .object({
    ...memberBase,
    role: z.literal('assistant_coach'),
    sports: z.array(z.string()),
    sportLabels: z.array(z.string()),
    /** Qué puede hacer con el plan. Es el dato que define al asistente. */
    permission: TeamPermissionSchema,
    /** A cuántos atletas cubre. `null` = a todo el equipo. */
    coveredAthleteCount: z.number().int().nonnegative().nullable(),
    lastActivityAtUtc: z.string().datetime({ offset: true }).optional(),
  })
  .strict();
export type TeamAssistant = z.infer<typeof TeamAssistantSchema>;

// ─── Staff ─────────────────────────────────────────────────────────
export const TeamStaffSchema = z
  .object({
    ...memberBase,
    role: z.literal('staff'),
    /**
     * Qué hace en el equipo ("Fisioterapeuta", "Nutricionista"). Sin esto la fila
     * pone "Staff" y no dice nada: en un equipo de siete personas, saber a quién
     * llamar es justo lo que se viene a mirar aquí.
     */
    specialty: z.string().nullable(),
  })
  .strict();
export type TeamStaff = z.infer<typeof TeamStaffSchema>;

export const TeamMemberSchema = z.discriminatedUnion('role', [
  TeamAthleteSchema,
  TeamAssistantSchema,
  TeamStaffSchema,
]);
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

// ─── Mutaciones ────────────────────────────────────────────────────

export const InviteTeamMemberRequestSchema = z
  .object({
    email: z.string().email(),
    role: TeamMemberRoleSchema,
    /** Deportes que entrena. Vacío para staff. */
    sports: z.array(z.string()),
    /** Sólo para `assistant_coach`. */
    permission: TeamPermissionSchema.optional(),
    /** Sólo para `staff`. */
    specialty: z.string().optional(),
  })
  .strict();
export type InviteTeamMemberRequest = z.infer<typeof InviteTeamMemberRequestSchema>;

/** POST planning/my-team/invitations → el miembro invitado, ya en el roster. */
export async function inviteTeamMember(body: InviteTeamMemberRequest): Promise<TeamMember> {
  const response = await apiClient
    .post('planning/my-team/invitations', { json: InviteTeamMemberRequestSchema.parse(body) })
    .json();
  return TeamMemberSchema.parse(response);
}

export const ResendTeamInviteResponseSchema = z
  .object({
    invitedAtUtc: z.string().datetime({ offset: true }),
    expiresAtUtc: z.string().datetime({ offset: true }),
  })
  .strict();
export type ResendTeamInviteResponse = z.infer<typeof ResendTeamInviteResponseSchema>;

/** POST planning/my-team/invitations/{id}/resend → nuevas fechas de la invitación. */
export async function resendTeamInvite(memberId: string): Promise<ResendTeamInviteResponse> {
  const response = await apiClient.post(`planning/my-team/invitations/${memberId}/resend`).json();
  return ResendTeamInviteResponseSchema.parse(response);
}

/** PATCH planning/my-team/members/{id} → el miembro con sus permisos actualizados. */
export async function updateTeamMemberPermission(
  memberId: string,
  permission: TeamPermission,
): Promise<TeamMember> {
  const response = await apiClient
    .patch(`planning/my-team/members/${memberId}`, {
      json: { permission: TeamPermissionSchema.parse(permission) },
    })
    .json();
  return TeamMemberSchema.parse(response);
}

/**
 * DELETE planning/my-team/members/{id} → 204.
 * Sirve para las dos salidas: cancelar una invitación pendiente y sacar del equipo a
 * alguien que ya estaba. Es la misma operación —"esta persona deja de estar en la
 * temporada"— y partirla en dos endpoints sólo obligaría a la pantalla a elegir cuál.
 */
export async function removeTeamMember(memberId: string): Promise<void> {
  await apiClient.delete(`planning/my-team/members/${memberId}`);
}
