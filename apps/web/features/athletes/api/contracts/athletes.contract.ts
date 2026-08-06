// API contract — ATLETAS (R0xx · roster del entrenador: todos, grupos y solicitudes).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️
// El AppApi NO expone hoy ningún endpoint de roster: no hay `/athletes` en
// `api-spec/app-api.json`. Este contrato es la SPEC EJECUTABLE que el FE espera y que
// el backend implementará después; el mock (`athletes.handlers.ts` + `fixtures/`) ES la
// spec y los schemas hacen strict-match contra él. Rutas previstas (el prefijo
// `/api/v1` lo pone `apiClient`):
//   GET athletes            → { athletes: AthleteSummary[], stats: RosterStats }
//   GET athletes/{id}       → AthleteDetail
//   GET athletes/groups     → { groups: AthleteGroup[] }
//   GET athletes/groups/{id}→ AthleteGroupDetail
//   GET athletes/requests   → { incoming: AthleteRequest[], sent: AthleteRequest[] }
//
// Decisiones de forma que NO son cosméticas:
//
// 1. LISTA y DETALLE son dos endpoints, no uno gordo. La pantalla es maestro-detalle:
//    la lista se pide una vez y el detalle solo del atleta seleccionado. Meter los
//    pagos y la carga diaria de los 37 atletas en la respuesta de la lista es traerse
//    un informe entero para pintar ocho tarjetas.
//
// 2. `stats` viaja en la respuesta de la lista y NO se calcula sumando el array. La
//    lista se paginará algún día y entonces los totales dejarían de cuadrar. En el
//    Figma esto ya está roto: la cabecera dice "24 atletas activos" y la tira de
//    debajo dice "Total 37 · Activos 32". Con `stats` del servidor hay una sola cifra.
//
// 3. `sport` es `string`, no un enum. El catálogo deportivo es abierto y lo sirve
//    `shared/sports-catalog`; un enum cerrado aquí tira el parseo del roster entero
//    en cuanto alguien da de alta una disciplina nueva en el back-office.
//
// 4. Los importes van en CÉNTIMOS enteros (`priceCents`, `amountCents`). Los euros con
//    decimales en coma flotante acaban en 179,99999 en cuanto se suman tres cuotas.
//
// ENDURECIDO strict-by-default (patrón my-team.contract.ts / profile.contract.ts):
// todos los objetos `.strict()`, camelCase end-to-end, fechas ISO 8601 con offset.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

// ─── Enums del dominio ──────────────────────────────────────────────
/**
 * Estado del atleta dentro del roster. Es un estado de SEGUIMIENTO, no de cuenta:
 * `paused` es "el entrenador ha parado su plan", no "el usuario está desactivado".
 */
export const AthleteStatusSchema = z.enum(['active', 'risk', 'resting', 'paused']);
export type AthleteStatus = z.infer<typeof AthleteStatusSchema>;

export const PaymentStatusSchema = z.enum(['paid', 'pending', 'failed']);
export type PaymentStatus = z.infer<typeof PaymentStatusSchema>;

export const GroupVisibilitySchema = z.enum(['public', 'private']);
export type GroupVisibility = z.infer<typeof GroupVisibilitySchema>;

/** Relación del entrenador con el grupo: la que decide si el botón dice Gestionar o Unirme. */
export const GroupMembershipSchema = z.enum(['owner', 'member', 'none']);
export type GroupMembership = z.infer<typeof GroupMembershipSchema>;

export const AthleteLevelSchema = z.enum(['beginner', 'intermediate', 'advanced']);
export type AthleteLevel = z.infer<typeof AthleteLevelSchema>;

export const RequestStatusSchema = z.enum(['pending', 'accepted', 'rejected']);
export type RequestStatus = z.infer<typeof RequestStatusSchema>;

// ─── Atleta (fila de la lista) ──────────────────────────────────────
export const AthleteSummarySchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    /** Handle público, sin la arroba. */
    handle: z.string().min(1),
    avatarUrl: z.string().url().nullable(),
    /** `code` del catálogo deportivo (shared/sports-catalog). Nunca un enum cerrado. */
    sport: z.string().min(1),
    status: AthleteStatusSchema,
    /** Carga (TSS) de los últimos 7 días. */
    weeklyLoad: z.number().int().nonnegative(),
    /** Carga que el plan preveía para esos 7 días: da escala a `weeklyLoad`. */
    plannedLoad: z.number().int().positive(),
    /** Sesiones completadas sobre planificadas, en las últimas 4 semanas. */
    completedSessions: z.number().int().nonnegative(),
    plannedSessions: z.number().int().positive(),
    planName: z.string().min(1),
    planPriceCents: z.number().int().nonnegative(),
    /** Próxima sesión programada, o `null` si no tiene ninguna. */
    nextSessionAtUtc: z.string().datetime({ offset: true }).nullable(),
    /**
     * Nota que SIKU pone a la adherencia del atleta. `null` cuando no hay datos
     * suficientes: se pinta vacío, nunca un guion de relleno.
     */
    sikuGrade: z.string().nullable(),
    /** Cuota vencida sin cobrar. */
    paymentOverdue: z.boolean(),
  })
  .strict();
export type AthleteSummary = z.infer<typeof AthleteSummarySchema>;

/** Totales del roster. Vienen del servidor: no se calculan sumando la página actual. */
export const RosterStatsSchema = z
  .object({
    total: z.number().int().nonnegative(),
    active: z.number().int().nonnegative(),
    atRisk: z.number().int().nonnegative(),
    pendingPayment: z.number().int().nonnegative(),
    pendingPaymentCents: z.number().int().nonnegative(),
    newThisMonth: z.number().int(),
  })
  .strict();
export type RosterStats = z.infer<typeof RosterStatsSchema>;

export const AthleteListResponseSchema = z
  .object({ athletes: z.array(AthleteSummarySchema), stats: RosterStatsSchema })
  .strict();
export type AthleteListResponse = z.infer<typeof AthleteListResponseSchema>;

// ─── Atleta (panel de detalle) ──────────────────────────────────────
export const AthletePaymentSchema = z
  .object({
    id: z.string().min(1),
    dateUtc: z.string().datetime({ offset: true }),
    amountCents: z.number().int().nonnegative(),
    status: PaymentStatusSchema,
  })
  .strict();
export type AthletePayment = z.infer<typeof AthletePaymentSchema>;

export const AthleteUpcomingSessionSchema = z
  .object({
    id: z.string().min(1),
    startsAtUtc: z.string().datetime({ offset: true }),
    title: z.string().min(1),
    durationMin: z.number().int().positive(),
  })
  .strict();
export type AthleteUpcomingSession = z.infer<typeof AthleteUpcomingSessionSchema>;

/**
 * Temporada activa del atleta. Es lo que convierte el panel en algo con lo que se puede
 * ENTRENAR a alguien: sin fase, sin semana y sin objetivo, el detalle solo dice cuánto
 * paga y cuánto ha nadado.
 *
 * `null` es legítimo y frecuente: un atleta puede estar dado de alta sin temporada
 * planificada todavía, y entonces la acción que toca es crearla, no esconder el bloque.
 */
export const AthleteSeasonSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    /** Fase del macrociclo en curso ("Base", "Construcción"…). */
    phase: z.string().min(1),
    weekIndex: z.number().int().positive(),
    weekCount: z.number().int().positive(),
    /** Competición objetivo, si la hay declarada. */
    targetEventName: z.string().nullable(),
    targetEventDateUtc: z.string().datetime({ offset: true }).nullable(),
  })
  .strict();
export type AthleteSeason = z.infer<typeof AthleteSeasonSchema>;

export const AthleteDetailSchema = AthleteSummarySchema.extend({
  season: AthleteSeasonSchema.nullable(),
  monthlySessions: z.number().int().nonnegative(),
  streakDays: z.number().int().nonnegative(),
  /** Ingresos acumulados de este atleta, en céntimos. */
  revenueTotalCents: z.number().int().nonnegative(),
  planFocus: z.string().min(1),
  customerSinceUtc: z.string().datetime({ offset: true }),
  payments: z.array(AthletePaymentSchema),
  upcomingSessions: z.array(AthleteUpcomingSessionSchema),
  /**
   * Carga diaria de los últimos 7 días, de lunes a domingo. Longitud fija 7: un array
   * corto obligaría a la vista a adivinar qué día falta.
   */
  last7dLoad: z.array(z.number().int().nonnegative()).length(7),
}).strict();
export type AthleteDetail = z.infer<typeof AthleteDetailSchema>;

// ─── Grupos ─────────────────────────────────────────────────────────
export const AthleteGroupSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    sport: z.string().min(1),
    /** Nombre del deporte ya traducido por el catálogo: el `code` no se enseña. */
    sportLabel: z.string().min(1),
    visibility: GroupVisibilitySchema,
    membership: GroupMembershipSchema,
    memberCount: z.number().int().nonnegative(),
    lastActivityAtUtc: z.string().datetime({ offset: true }),
    /** Iniciales de los primeros miembros, para la pila de avatares. */
    previewInitials: z.array(z.string().min(1).max(3)),
  })
  .strict();
export type AthleteGroup = z.infer<typeof AthleteGroupSchema>;

// ─── Detalle de grupo ───────────────────────────────────────────────
/** Papel dentro del grupo. Decide qué puede hacer el usuario, no solo qué se pinta. */
export const GroupMemberRoleSchema = z.enum(['owner', 'coach', 'member']);
export type GroupMemberRole = z.infer<typeof GroupMemberRoleSchema>;

export const GroupMemberSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    avatarUrl: z.string().url().nullable(),
    role: GroupMemberRoleSchema,
    /**
     * `id` del atleta en TU roster cuando esta persona además entrena contigo, `null`
     * cuando solo comparte grupo. Es lo que decide si desde el grupo se puede abrir su
     * ficha o no: sin este campo la vista tendría que cruzar el roster por NOMBRE, que
     * es exactamente como se acaba abriendo la ficha del Marc equivocado.
     */
    athleteId: z.string().min(1).nullable(),
    /** `code` del catálogo deportivo: un grupo de triatlón tiene gente de tres deportes. */
    sport: z.string().min(1),
    /** Sesiones completadas sobre planificadas en las últimas 4 semanas. */
    completedSessions: z.number().int().nonnegative(),
    plannedSessions: z.number().int().positive(),
    /** Volumen de la semana en la unidad del grupo (km, m o minutos). */
    weeklyVolume: z.number().nonnegative(),
    /**
     * Carga real y planificada (TSS) de los últimos 7 días. Mismo par que el roster:
     * es lo que permite que la ficha desplegada de un miembro se lea igual que la de un
     * atleta, con la misma barra y los mismos umbrales.
     */
    weeklyLoad: z.number().int().nonnegative(),
    plannedLoad: z.number().int().positive(),
    /** Próxima sesión programada, o `null` si no tiene ninguna. */
    nextSessionAtUtc: z.string().datetime({ offset: true }).nullable(),
    /** Volumen por día, de lunes a domingo. Longitud fija 7 (ver `last7dLoad`). */
    last7dVolume: z.array(z.number().nonnegative()).length(7),
    joinedAtUtc: z.string().datetime({ offset: true }),
    lastActivityAtUtc: z.string().datetime({ offset: true }).nullable(),
  })
  .strict();
export type GroupMember = z.infer<typeof GroupMemberSchema>;

export const AthleteGroupDetailSchema = AthleteGroupSchema.extend({
  description: z.string().nullable(),
  /** Unidad en la que se mide el volumen del grupo: "km", "m", "min"… */
  volumeUnit: z.string().min(1),
  members: z.array(GroupMemberSchema),
  /** Actividades registradas por el grupo en los últimos 7 días. */
  weeklyActivityCount: z.number().int().nonnegative(),
}).strict();
export type AthleteGroupDetail = z.infer<typeof AthleteGroupDetailSchema>;

export const AthleteGroupsResponseSchema = z
  .object({ groups: z.array(AthleteGroupSchema), totalMembers: z.number().int().nonnegative() })
  .strict();
export type AthleteGroupsResponse = z.infer<typeof AthleteGroupsResponseSchema>;

// ─── Solicitudes ────────────────────────────────────────────────────
/**
 * Persona en común entre quien solicita y quien recibe. Se manda ya resuelta (nombre
 * e iniciales) para que la vista no tenga que cruzar el roster para pintar 4 avatares.
 */
export const MutualContactSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    initials: z.string().min(1).max(3),
    avatarUrl: z.string().url().nullable().default(null),
    /** Dónde coincidís: "Club Running Madrid", "Tus atletas". */
    contextLabel: z.string().nullable().default(null),
  })
  .strict();
export type MutualContact = z.infer<typeof MutualContactSchema>;

/** Destino de una solicitud: a qué quiere unirse (o a qué le has invitado). */
export const RequestTargetSchema = z
  .object({
    kind: z.enum(['coaching', 'group']),
    /** Sólo en `group`: permite abrir el grupo y ver quién hay dentro. */
    groupId: z.string().min(1).nullable().default(null),
    groupName: z.string().min(1).nullable().default(null),
    /** Cuánta gente hay ya dentro. Contexto para decidir. */
    memberCount: z.number().int().nonnegative().nullable().default(null),
  })
  .strict();
export type RequestTarget = z.infer<typeof RequestTargetSchema>;

export const AthleteRequestSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    avatarUrl: z.string().url().nullable(),
    sport: z.string().min(1),
    /** Nombre del deporte ya traducido por el catálogo: el `code` no se enseña. */
    sportLabel: z.string().min(1),
    createdAtUtc: z.string().datetime({ offset: true }),
    status: RequestStatusSchema,
    /** Objetivo declarado por el deportista. `null` si no lo puso. */
    goal: z.string().nullable(),
    level: AthleteLevelSchema.nullable(),
    city: z.string().nullable(),
    /** Contactos en común. Es la señal que más pesa al aceptar a un desconocido. */
    mutualCount: z.number().int().nonnegative(),
    /**
     * A QUÉ se quiere unir. Sin esto la solicitud es "alguien quiere algo" y el
     * entrenador con tres grupos no sabe qué está aceptando.
     *
     * `coaching` = entrenamiento directo contigo · `group` = uno de tus grupos.
     */
    target: RequestTargetSchema,
    /** Nota que escribió la persona. Es lo que más se lee antes de decidir. */
    message: z.string().nullable(),
    /**
     * QUIÉNES tenéis en común, no sólo cuántos. Una lista corta (el servidor manda
     * como mucho 4-5); `mutualCount` sigue siendo el total. Ver caras conocidas es
     * lo que convierte un desconocido en alguien a quien aceptar.
     */
    mutuals: z.array(MutualContactSchema).default([]),
    /** Señal de actividad ya formateada: "12 actividades · últimos 30 días". */
    activityLabel: z.string().nullable().default(null),
  })
  .strict();
export type AthleteRequest = z.infer<typeof AthleteRequestSchema>;

export const AthleteRequestsResponseSchema = z
  .object({
    /** Peticiones de deportistas que quieren entrenar contigo. */
    incoming: z.array(AthleteRequestSchema),
    /** Invitaciones que has mandado tú y siguen sin contestar. */
    sent: z.array(AthleteRequestSchema),
  })
  .strict();
export type AthleteRequestsResponse = z.infer<typeof AthleteRequestsResponseSchema>;

// ─── Lecturas ───────────────────────────────────────────────────────
export async function getAthletes(): Promise<AthleteListResponse> {
  const response = await apiClient.get('athletes').json();
  return AthleteListResponseSchema.parse(response);
}

export async function getAthleteDetail(athleteId: string): Promise<AthleteDetail> {
  const response = await apiClient.get(`athletes/${athleteId}`).json();
  return AthleteDetailSchema.parse(response);
}

export async function getAthleteGroups(): Promise<AthleteGroupsResponse> {
  const response = await apiClient.get('athletes/groups').json();
  return AthleteGroupsResponseSchema.parse(response);
}

export async function getAthleteGroupDetail(groupId: string): Promise<AthleteGroupDetail> {
  const response = await apiClient.get(`athletes/groups/${groupId}`).json();
  return AthleteGroupDetailSchema.parse(response);
}

export async function getAthleteRequests(): Promise<AthleteRequestsResponse> {
  const response = await apiClient.get('athletes/requests').json();
  return AthleteRequestsResponseSchema.parse(response);
}

// ─── Escrituras ─────────────────────────────────────────────────────
export const RequestDecisionSchema = z.object({ decision: z.enum(['accept', 'reject']) }).strict();
export type RequestDecision = z.infer<typeof RequestDecisionSchema>;

/** POST athletes/requests/{id}/decision → resuelve una solicitud entrante. */
export async function decideAthleteRequest(
  requestId: string,
  decision: RequestDecision,
): Promise<AthleteRequest> {
  const response = await apiClient
    .post(`athletes/requests/${requestId}/decision`, { json: decision })
    .json();
  return AthleteRequestSchema.parse(response);
}
