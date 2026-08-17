// API contract — MI EQUIPO (R015 · quién trabaja en esta temporada).
//
// ⚠️ FRONTEND-FIRST (TV-699) · GAP BACKEND ⚠️
// El AppApi NO expone hoy ningún endpoint de equipo/roster. Por tanto este contrato
// es la SPEC EJECUTABLE que el FE espera y que el backend implementará después. El
// mock/fixture (my-team.handlers.ts + fixtures/my-team.json) ES la spec; los schemas
// hacen strict-match a él. Rutas previstas (el prefijo /api/v1 lo añade apiClient):
//   GET    planning/my-team?season={slug}            → { members, teamName?, season }
//   POST   planning/my-team/invitations              → TeamMember (status: invited)
//   POST   planning/my-team/invitations/{id}/resend  → { invitedAtUtc, expiresAtUtc }
//   PATCH  planning/my-team/members/{id}             → TeamMember
//   DELETE planning/my-team/members/{id}             → 204
//
// LA TEMPORADA ES UN PARÁMETRO, NO UN ADORNO DE LA URL
//
// Esta pantalla vive bajo /season/[seasonSlug]/my-team y su subtítulo dice "quién
// trabaja en ESTA temporada"… pero el endpoint no recibía temporada y el contrato no
// tenía un solo campo que la nombrara. Era literalmente imposible que la pantalla
// dijera la verdad. Es el mismo error que ya se pagó caro en `my-coaches`, donde un
// permiso sin ámbito hacía leer al atleta que su preparador de fuerza —invitado a UNA
// temporada— veía las de todas.
//
// Por eso: el GET lleva `season`, la respuesta ECHA de vuelta qué temporada resolvió
// (`season`), y todo lo que se afirme "de esta temporada" lleva su ámbito DENTRO
// (`TeamScopeSchema`). Sin `season` en la petición, la respuesta trae `season: null` y
// NINGUNA tarea de temporada: no saber de qué temporada me hablan es un resultado
// legítimo, inventarse una no.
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

// ─── El ÁMBITO: sobre QUÉ alcanza cada cosa ────────────────────────
/**
 * Mismo vocabulario que `CoachInvitationTarget` de R014, aplicado a este lado: allí el
 * ámbito dice sobre qué entrenamiento mira un coach; aquí, sobre qué trabaja alguien
 * del equipo.
 *
 *  · `season` — UNA temporada concreta. Es el caso normal de esta pantalla.
 *  · `team`   — todo el equipo, independientemente de la temporada que estés mirando.
 *
 * `seasonName` viaja junto al id para que la pantalla pueda decir DE QUÉ temporada
 * habla sin volver a pedir la lista de temporadas.
 */
export const TeamScopeSchema = z
  .object({
    kind: z.enum(['team', 'season']),
    /** Obligatorio cuando `kind` es `season`; ignorado si no. */
    seasonId: z.string().min(1).nullable().default(null),
    seasonName: z.string().min(1).nullable().default(null),
  })
  .strict()
  .refine((scope) => scope.kind !== 'season' || Boolean(scope.seasonId), {
    message: 'Un ámbito de temporada tiene que decir a qué temporada',
    path: ['seasonId'],
  });
export type TeamScope = z.infer<typeof TeamScopeSchema>;

/** La temporada que esta respuesta está contestando. */
export const TeamSeasonRefSchema = z
  .object({
    id: z.string().min(1),
    /** El segmento de la URL con el que se pidió, para poder canonicalizar. */
    slug: z.string().min(1),
    name: z.string().min(1),
  })
  .strict();
export type TeamSeasonRef = z.infer<typeof TeamSeasonRefSchema>;

// ─── LO QUE LE TOCA HACER A CADA UNO ───────────────────────────────
/**
 * Cuatro clases, y sólo cuatro, porque son las cuatro que HOY tienen productor. Cada
 * una dice quién la escribe; una tarea sin productor es un estado que nadie actualiza,
 * y eso miente en cuanto pasa una semana.
 *
 *  · `accept_invite`     — la invitación sigue sin aceptar. La escribe el propio estado
 *    del miembro (`status: 'invited'` + `expiresAtUtc`). Mientras no entre, no ve el
 *    plan y no se le puede programar nada: es lo único que bloquea todo lo demás.
 *  · `complete_sessions` — sesiones del plan de ESTA temporada que ya pasaron y siguen
 *    sin completar. ⚠️ BACKEND: se cuenta sobre la temporada del parámetro `season`, NO
 *    sobre la ventana móvil de `compliance` (28 días), que es otro hecho y vive aparte.
 *  · `needs_plan`        — está dentro de la temporada y no tiene NINGUNA sesión por
 *    delante en ella. ⚠️ BACKEND: cero sesiones futuras dentro de la temporada.
 *  · `needs_plan_access` — el asistente sólo puede LEER el plan de esta temporada, así
 *    que no puede hacer el trabajo para el que está. Lo escribe `permission`.
 *
 * Lo que NO está aquí y se descartó a propósito, por no tener de dónde salir: revisiones
 * pendientes (no hay `resolved` en ningún comentario ni `authorId` que lo atribuya),
 * permisos auditados (`lastAccessAtUtc` existe y nadie lo escribe) y cualquier cosa
 * derivada de `sessionsPlanned`, que es un número de fixture sin productor.
 */
export const TeamTaskKindSchema = z.enum([
  'accept_invite',
  'complete_sessions',
  'needs_plan',
  'needs_plan_access',
]);
export type TeamTaskKind = z.infer<typeof TeamTaskKindSchema>;

/**
 * UNA COSA QUE HACER, Y SOBRE QUÉ.
 *
 * `scope` no es opcional y no es decorativo: es la diferencia entre "le faltan 3
 * sesiones" y "le faltan 3 sesiones EN ESTA TEMPORADA". Aplanarlo —contar por persona y
 * enseñarlo bajo el título de una temporada— es exactamente el error que `CoachGrant`
 * corrige en R014, y desde el cliente no tiene arreglo: el número ya llegó sin ámbito.
 */
export const TeamTaskSchema = z
  .object({
    id: z.string().min(1),
    kind: TeamTaskKindSchema,
    scope: TeamScopeSchema,
    /** Cuántas. `null` cuando la tarea no se cuenta (no es "cero"). */
    count: z.number().int().positive().nullable().default(null),
    /** Cuándo deja de servir. Hoy sólo lo lleva `accept_invite`. */
    dueAtUtc: z.string().datetime({ offset: true }).nullable().default(null),
  })
  .strict();
export type TeamTask = z.infer<typeof TeamTaskSchema>;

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
  /**
   * LO QUE LE TOCA HACER, cada cosa con su ámbito dentro (ver `TeamTaskSchema`).
   *
   * Lo lleva `memberBase` y no sólo el atleta porque las tres figuras tienen trabajo
   * pendiente y es de clases distintas: al atleta le faltan sesiones, al asistente le
   * falta permiso para poder tocar el plan, y a cualquiera de los tres le puede faltar
   * aceptar la invitación. Escrito tres veces, dos dirían cosas distintas.
   *
   * `.default([])` = lista vacía es "nada pendiente", que es un estado normal y bueno.
   */
  tasks: z.array(TeamTaskSchema).default([]),
};

/**
 * Cumplimiento del atleta contra el plan que se le puso.
 *
 * ⚠️ NO CONFUNDIR CON `tasks`. Esto es una VENTANA MÓVIL (`windowDays`, 28 en el
 * diseño) y no sabe de temporadas: contesta "cómo ha ido últimamente". Las tareas de
 * `complete_sessions` cuentan sobre LA TEMPORADA. Son dos hechos distintos y por eso
 * viven en dos campos y se rotulan distinto en pantalla; fundirlos sería vender un
 * número de 28 días como si fuera el balance de la temporada.
 */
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
    /**
     * La temporada que ESTA respuesta contesta, tal y como la resolvió el servidor.
     *
     * Viaja de vuelta y no se da por sabida en el cliente por dos razones: el slug de la
     * URL puede estar obsoleto (se resuelve por el sufijo del id, el nombre puede haber
     * cambiado), y sin el nombre real la pantalla tendría que reconstruirlo del slug
     * —una vuelta atrás lossy, sin tildes ni mayúsculas—. `null` = se pidió sin
     * temporada, y entonces no hay ninguna tarea de temporada que dar.
     */
    season: TeamSeasonRefSchema.nullable().default(null),
  })
  .strict();
export type MyTeamResponse = z.infer<typeof MyTeamResponseSchema>;

/**
 * GET planning/my-team?season={slug} → miembros del equipo y su trabajo en esa temporada.
 *
 * `seasonSlug` es opcional porque hay un consumidor legítimo que no está en una
 * temporada (la cabecera del editor de sesión, que sólo saca de aquí a quién asignarla).
 * Sin él la respuesta llega con `season: null` y sin tareas de temporada.
 */
export async function getMyTeam(seasonSlug?: string): Promise<MyTeamResponse> {
  const response = await apiClient
    .get('planning/my-team', seasonSlug ? { searchParams: { season: seasonSlug } } : undefined)
    .json();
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
    /**
     * A QUÉ se le invita. El modal ya decía "el acceso al equipo de esta temporada" y
     * era mentira: la invitación no llevaba temporada ninguna, así que al aceptar no
     * había dónde caer. Lo pone el borde a partir de la temporada que la respuesta
     * resolvió (`MyTeamResponse.season`), no el formulario: la temporada es la página,
     * no una decisión que se le pida otra vez al entrenador.
     */
    scope: TeamScopeSchema,
  })
  .strict();
export type InviteTeamMemberRequest = z.infer<typeof InviteTeamMemberRequestSchema>;

/** POST planning/my-team/invitations → el miembro invitado, ya en el roster. */
export async function inviteTeamMember(body: InviteTeamMemberRequest): Promise<TeamMember> {
  const response = await apiClient
    .post('planning/my-team/invitations', {
      json: InviteTeamMemberRequestSchema.parse(body),
    })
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
