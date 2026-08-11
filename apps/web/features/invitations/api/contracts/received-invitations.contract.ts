// API contract — INVITACIONES RECIBIDAS. La pantalla de llegada que no existía.
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️
// Ninguno de estos cuatro endpoints existe en el AppApi. Este contrato es la SPEC
// EJECUTABLE que el FE espera; el mock (`../mocks/invitations.handlers.ts`) ES la spec y
// los schemas hacen strict-match contra su fixture. Rutas previstas (el prefijo /api/v1 lo
// pone `apiClient`):
//   GET  invitations/received              → { invitations }
//   POST invitations/{id}/decision         → InvitationDecisionResult
//   GET  invitations/by-token/{token}      → ReceivedInvitation   (SIN sesión)
//   POST invitations/by-token/{token}/accept → InvitationDecisionResult
//
// QUÉ ESTABA ROTO, Y ES POR ESTO QUE ESTE FICHERO EXISTE
// (docs/specs/PERSONAL_Y_TEAMS_ANALISIS.md §2.1, paso 6 — «el corte»)
//
// Se puede invitar a alguien desde TRES sitios del producto —Personal, Atletas y Teams— y
// NO HABÍA NINGUNA PANTALLA DE LLEGADA. Ni bandeja de invitaciones recibidas, ni ruta que
// consumiese un token, ni forma de aceptar: la única aceptación que existía era in-app,
// por id de solicitud, y sólo dentro de la pantalla donde la solicitud nacía. El
// onboarding llegaba a generar un enlace `https://trainingview.com/inv/{code}` que se
// copiaba, se mandaba por WhatsApp y NO LLEVABA A NINGUNA PARTE porque esa URL no existía
// en la aplicación. Todo el circuito de alta terminaba en un correo.
//
// LAS TRES DECISIONES DE MODELO
//
//  1. UNA SOLA BANDEJA PARA LOS TRES ORÍGENES. `kind` discrimina de dónde viene la
//     invitación, pero la forma del objeto es la misma. Tres bandejas —una por feature que
//     invita— serían tres sitios donde mirar y dos que se olvidan de mirar.
//
//  2. `from` ES UN `PersonRef`, NO UN NOMBRE SUELTO. Hoy QUIÉN invita no viaja NUNCA:
//     `memberBase` y `Coach` guardan `invitedAtUtc` y jamás quién. Sin el `personId` no se
//     puede enlazar a la persona ni cruzarla con el roster una vez aceptada.
//
//  3. `scopes` ES EXPLÍCITO Y SIEMPRE. Lo que se concede al aceptar no puede ser implícito:
//     el precedente está en `CoachRequest.requestedScopes`, que nació porque aceptar una
//     solicitud daba acceso al plan y a las actividades sin que en ningún momento se
//     dijera qué se estaba concediendo. Una invitación que no dice qué te da (o qué le das)
//     no se puede aceptar de forma informada, y eso es el 100% de lo que esta pantalla hace.

import { apiClient } from '@/lib/api/client';
import { PersonRefSchema } from '@/shared/people';
import { ProfessionalKindSchema } from '@/shared/people';
import { AccessScopeSchema, RelationTargetSchema } from '@/shared/permissions';
import { z } from 'zod';

const IsoDateTime = z.string().datetime({ offset: true });

// ─── De dónde viene la invitación ────────────────────────────────────
/**
 * Los cuatro orígenes que el producto ya sabe generar. La lista es cerrada a propósito:
 * cada `kind` cambia la FRASE que la pantalla escribe y la DIRECCIÓN de los ámbitos (ver
 * `scopeDirection`), así que un `kind` desconocido no se puede pintar sin mentir.
 */
export const InvitationKindSchema = z.enum([
  /** Alguien me invita a entrenarle (desde su Personal). Yo recibo acceso a lo suyo. */
  'coach_invitation',
  /** Un coach me invita a su roster (desde Atletas). Yo cedo acceso a lo mío. */
  'athlete_invitation',
  /** Me invitan al equipo técnico de una temporada (desde Teams). Yo recibo. */
  'team_invitation',
  /** Me invitan a un grupo. Yo cedo mi cumplimiento a quien lo lleva. */
  'group_invitation',
]);
export type InvitationKind = z.infer<typeof InvitationKindSchema>;

/**
 * HACIA DÓNDE APUNTAN LOS `scopes` DE ESTA INVITACIÓN.
 *
 *  · `'incoming'` — es lo que YO VOY A VER de la otra persona.
 *  · `'outgoing'` — es lo que LA OTRA PERSONA VA A VER DE MÍ.
 *
 * Es la misma lista de ámbitos con dos significados opuestos, y confundirlos es la peor
 * equivocación posible en esta pantalla: aceptar creyendo que recibes cuando en realidad
 * cedes tu salud. Por eso la dirección NO se deja al criterio de cada vista —se derivaría
 * dos veces y una de las dos se quedaría atrás— sino que sale de aquí, del mismo sitio
 * donde está declarado el `kind`.
 */
export type ScopeDirection = 'incoming' | 'outgoing';

export function scopeDirection(kind: InvitationKind): ScopeDirection {
  return kind === 'coach_invitation' || kind === 'team_invitation' ? 'incoming' : 'outgoing';
}

// ─── La invitación ───────────────────────────────────────────────────
export const ReceivedInvitationSchema = z
  .object({
    id: z.string().min(1),
    kind: InvitationKindSchema,
    /** QUIÉN invita. Hoy este dato no viaja nunca en ningún contrato del producto. */
    from: PersonRefSchema,
    /** A QUÉ: todo, una temporada concreta o un grupo. Nunca implícito. */
    target: RelationTargetSchema,
    /** QUÉ se concede. Ver `scopeDirection` para saber en qué sentido. */
    scopes: z.array(AccessScopeSchema),
    /**
     * QUÉ PAPEL me proponen, del vocabulario cerrado de `shared/people`. `null` cuando
     * quien invita no lo declaró — que hoy es siempre, porque ningún formulario lo pide en
     * la mitad de los flujos. Enseñarlo como «sin papel» es más honesto que inventarlo.
     */
    proposedRole: ProfessionalKindSchema.nullable(),
    /** La nota de quien invita. Es lo que más se lee antes de decidir. */
    message: z.string().nullable(),
    createdAtUtc: IsoDateTime,
    /**
     * `null` = no caduca, y la pantalla lo dice con esas palabras.
     *
     * `.nullable()` y NUNCA `.optional()`: una invitación sin fecha de caducidad no se
     * puede gestionar —no sabes si sigue sirviendo— y un campo ausente y un campo nulo se
     * acaban tratando distinto en dos sitios.
     */
    expiresAtUtc: IsoDateTime.nullable(),
  })
  .strict();
export type ReceivedInvitation = z.infer<typeof ReceivedInvitationSchema>;

export const ReceivedInvitationsResponseSchema = z
  .object({
    invitations: z.array(ReceivedInvitationSchema),
  })
  .strict();
export type ReceivedInvitationsResponse = z.infer<typeof ReceivedInvitationsResponseSchema>;

/** GET invitations/received → todo lo que me han mandado, venga de donde venga. */
export async function getReceivedInvitations(): Promise<ReceivedInvitationsResponse> {
  const response = await apiClient.get('invitations/received').json();
  return ReceivedInvitationsResponseSchema.parse(response);
}

// ─── La concesión que nace al aceptar ────────────────────────────────
/**
 * LA CONCESIÓN CREADA AL ACEPTAR.
 *
 * ⚠️ ESTE SCHEMA ES UN ESPEJO DEL `AccessGrantSchema` de
 * `features/permissions/api/contracts/access-grants.contract.ts`, campo por campo. NO es
 * duplicación por descuido: una feature no puede importar de otra (guard B1) y el modelo de
 * concesiones todavía vive dentro de `features/permissions`. Cuando ese schema suba a
 * `shared/permissions/` —que es donde le toca, por el mismo motivo que ya subieron
 * `AccessScope` y `RelationTarget`— este bloque se borra y se sustituye por un re-export.
 *
 * Y es el campo que cierra el circuito: hasta ahora aceptar devolvía un `status` y nada
 * más, así que la persona aceptada no entraba en ninguna lista y el permiso que se acababa
 * de conceder no existía en ningún sitio consultable.
 */
export const InvitationGrantSchema = z
  .object({
    id: z.string().min(1),
    /** DE QUIÉN son los datos. */
    subjectId: z.string().min(1),
    subjectName: z.string().min(1),
    /** A QUIÉN se le conceden. */
    granteeId: z.string().min(1),
    granteeName: z.string().min(1),
    granteeRole: z.enum(['coach', 'assistant_coach', 'staff', 'group_owner']),
    scopes: z.array(AccessScopeSchema),
    origin: z.enum(['invitation', 'request', 'group', 'team']),
    /** Id de la invitación que la originó: sin él, revocar no sabe qué está matando. */
    originRef: z.string().min(1).nullable(),
    grantedAtUtc: IsoDateTime,
    expiresAtUtc: IsoDateTime.nullable(),
    revokedAtUtc: IsoDateTime.nullable(),
    lastAccessAtUtc: IsoDateTime.nullable(),
    status: z.enum(['active', 'expired', 'revoked']),
  })
  .strict();
export type InvitationGrant = z.infer<typeof InvitationGrantSchema>;

export const InvitationDecisionSchema = z.enum(['accept', 'reject']);
export type InvitationDecision = z.infer<typeof InvitationDecisionSchema>;

export const InvitationDecisionResultSchema = z
  .object({
    id: z.string().min(1),
    status: z.enum(['accepted', 'rejected', 'expired']),
    /** La concesión creada al aceptar. `null` al rechazar. ESTO es lo que hoy no pasa. */
    grant: InvitationGrantSchema.nullable(),
    /** Id de la relación creada (`Coach.id` o `TeamMember.id`), para poder navegar a ella. */
    relationId: z.string().min(1).nullable(),
    /**
     * ADÓNDE llevar al usuario después.
     *
     * Sin esto, aceptar deja a la gente exactamente donde estaba —o en una lista vacía— y
     * la pregunta «vale, ¿y ahora dónde veo esto?» se queda sin respuesta. El servidor lo
     * decide porque es el único que sabe qué se acaba de crear; el cliente sólo navega.
     */
    landingHref: z.string().min(1).nullable(),
  })
  .strict();
export type InvitationDecisionResult = z.infer<typeof InvitationDecisionResultSchema>;

/** POST invitations/{id}/decision → aceptar o rechazar desde la bandeja (con sesión). */
export async function decideInvitation(
  invitationId: string,
  decision: InvitationDecision,
): Promise<InvitationDecisionResult> {
  const response = await apiClient
    .post(`invitations/${invitationId}/decision`, {
      json: { decision: InvitationDecisionSchema.parse(decision) },
    })
    .json();
  return InvitationDecisionResultSchema.parse(response);
}

// ─── El enlace del correo ────────────────────────────────────────────
/**
 * GET invitations/by-token/{token} → la invitación, SIN SESIÓN.
 *
 * Es lo que permite enseñar quién invita, a qué y con qué alcance ANTES de pedir registro.
 * Al revés —registrarse primero y descubrir después a qué has entrado— es como no
 * enseñarlo: nadie se da de alta en un producto para averiguar qué le han mandado.
 *
 * 404 = el token no existe o ya se consumió · 410 = existe pero caducó. Son dos mensajes
 * distintos en pantalla porque son dos situaciones distintas: en la segunda tiene sentido
 * pedir que te reenvíen la invitación.
 */
export async function getInvitationByToken(token: string): Promise<ReceivedInvitation> {
  const response = await apiClient.get(`invitations/by-token/${token}`).json();
  return ReceivedInvitationSchema.parse(response);
}

/** POST invitations/by-token/{token}/accept → aceptar desde el enlace del correo. */
export async function acceptInvitationByToken(token: string): Promise<InvitationDecisionResult> {
  const response = await apiClient.post(`invitations/by-token/${token}/accept`).json();
  return InvitationDecisionResultSchema.parse(response);
}
