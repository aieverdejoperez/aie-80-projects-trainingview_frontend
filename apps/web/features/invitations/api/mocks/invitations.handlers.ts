// MSW handlers — INVITACIONES RECIBIDAS.
// Doctrina API-ready: cada componente llama a la función tipada del contrato; MSW resuelve
// aquí. Cubre los cuatro endpoints de
// `features/invitations/api/contracts/received-invitations.contract.ts`
// (FRONTEND-FIRST: ninguno existe todavía en backend):
//   GET  invitations/received
//   POST invitations/:id/decision
//   GET  invitations/by-token/:token
//   POST invitations/by-token/:token/accept
//
// ─────────────────────────────────────────────────────────────────────────────
// EL MOCK GUARDA ESTADO (`state`, en memoria de la pestaña), Y ESO ES EL ENCARGO.
//
// Se copia el patrón de `planning/my-coaches/api/mocks/my-coaches.handlers.ts` y NO el de
// `athletes/api/mocks/athletes.handlers.ts`, donde `POST athletes/requests/:id/decision`
// devuelve el eco con el `status` cambiado y NO MUTA NADA: la persona aceptada no entra en
// ninguna lista y, como el filtrado de pendientes es de cliente, al invalidar la query la
// solicitud REAPARECE. Aceptar algo y que siga ahí es peor que no poder aceptarlo, porque
// además de no funcionar enseña que funciona.
//
// Aquí aceptar MUEVE de verdad —la invitación sale de la bandeja y nace la concesión— y
// rechazar QUITA de verdad. Se pierde al recargar, que es exactamente lo que se espera de
// un mock.
//
// Y una segunda cosa que sí se guarda: al aceptar por token, la invitación desaparece
// también de `invitations/received`. Son la misma invitación vista desde dos puertas, y si
// el token no consumiese nada, quien acepta desde el correo se la volvería a encontrar
// pendiente al entrar en la aplicación.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { ROUTES } from '@/lib/routes/gen';
import { http, HttpResponse } from 'msw';
import type {
  InvitationDecisionResult,
  InvitationGrant,
  InvitationKind,
  ReceivedInvitation,
} from '../contracts/received-invitations.contract';
import { scopeDirection } from '../contracts/received-invitations.contract';
import receivedFx from './fixtures/received-invitations.json';

const API = getApiBaseUrl();

/**
 * El fixture está anclado a una fecha fija para que el test de contrato pueda parsearlo tal
 * cual, pero «hace 2 días» envejece: a los seis meses la bandeja diría «hace 184 días» y
 * TODAS las invitaciones saldrían caducadas. Se desplazan las fechas por la distancia entre
 * el ancla y hoy, calculada UNA vez al cargar el módulo — si se recalculara por petición,
 * dos llamadas seguidas devolverían fechas distintas y la lista bailaría.
 */
const ANCHOR_MS = Date.parse('2026-08-11T09:00:00+00:00');
const DELTA_MS = Date.now() - ANCHOR_MS;

function fresh<T extends string | null>(iso: T): T {
  return (iso === null ? null : new Date(Date.parse(iso) + DELTA_MS).toISOString()) as T;
}

/** La invitación tal y como vive en el fixture: igual que la del contrato + el token. */
type InvitationFx = ReceivedInvitation & { token: string };

/** Estado mutable de la pestaña. Parte del fixture y lo modifican las decisiones. */
const state = {
  invitations: (receivedFx.invitations as unknown as InvitationFx[]).map((invitation) => ({
    ...invitation,
  })),
};

/**
 * `token` es la llave del enlace del correo y NO forma parte del contrato
 * (`ReceivedInvitationSchema` es `.strict()`): mandarlo al cliente lo dejaría escrito en la
 * bandeja de cualquiera que la tenga abierta. Se quita aquí, en el único sitio por el que
 * salen las invitaciones.
 */
function serialize(invitation: InvitationFx): ReceivedInvitation {
  const { token: _token, ...rest } = invitation;
  return {
    ...rest,
    createdAtUtc: fresh(rest.createdAtUtc),
    expiresAtUtc: fresh(rest.expiresAtUtc),
  };
}

function isExpired(invitation: InvitationFx): boolean {
  const expires = fresh(invitation.expiresAtUtc);
  return expires !== null && Date.parse(expires) < Date.now();
}

/** Yo, en el mock. Mismo id que usa `access-grants.json` como sujeto. */
const ME = { id: 'usr-me', name: 'Tú' } as const;

/**
 * Con qué papel entra la persona a la que se le concede el acceso. Se deriva del `kind`
 * porque es lo mismo que decide la dirección: quien te invita a entrenarle te hace su
 * coach; quien te mete en su equipo te hace asistente.
 */
const GRANTEE_ROLE: Record<InvitationKind, InvitationGrant['granteeRole']> = {
  coach_invitation: 'coach',
  team_invitation: 'assistant_coach',
  athlete_invitation: 'coach',
  group_invitation: 'group_owner',
};

/**
 * ADÓNDE llevar a alguien después de aceptar. Sale del mock porque en producción sale del
 * servidor: es el único que sabe qué acaba de crear. Sin esto, aceptar deja a la persona
 * exactamente donde estaba y la pregunta «¿y ahora dónde lo veo?» se queda sin contestar.
 */
function landingFor(kind: InvitationKind): string {
  switch (kind) {
    // Ahora entreno a esa persona: aparece en mi roster.
    case 'coach_invitation':
      return ROUTES.app.athletes();
    // Ahora esa persona me ve: la relación vive en mis conexiones.
    case 'athlete_invitation':
      return ROUTES.app.relationships();
    // Entro al equipo técnico de una temporada. `/season` sin slug resuelve a la activa,
    // que es lo más cerca que puede llevar un mock sin conocer el slug de destino.
    case 'team_invitation':
      return ROUTES.app.season();
    case 'group_invitation':
      return ROUTES.app.athletes.groups();
  }
}

/**
 * LA CONCESIÓN QUE NACE AL ACEPTAR. Es el paso 8 del circuito, el que hasta ahora no
 * implementaba nadie —ni el backend, que no existe, ni el mock—: aceptar devolvía un
 * `status` y el permiso recién concedido no quedaba registrado en ningún sitio consultable.
 *
 * La DIRECCIÓN decide quién es el sujeto y quién el destinatario. Es la misma lista de
 * ámbitos con dos significados opuestos, y equivocarse aquí es conceder al revés.
 */
function grantFor(invitation: InvitationFx): InvitationGrant {
  const incoming = scopeDirection(invitation.kind) === 'incoming';
  const subject = incoming ? invitation.from : { personId: ME.id, name: ME.name };
  const grantee = incoming ? { personId: ME.id, name: ME.name } : invitation.from;

  return {
    id: `grant-${invitation.id}`,
    subjectId: subject.personId,
    subjectName: subject.name,
    granteeId: grantee.personId,
    granteeName: grantee.name,
    granteeRole: GRANTEE_ROLE[invitation.kind],
    // LO QUE SE CONCEDE ES LO QUE LA INVITACIÓN DECÍA, ni más ni menos. Es lo que la
    // pantalla enseñó junto al botón, así que es lo único que se ha consentido.
    scopes: invitation.scopes,
    origin: 'invitation',
    originRef: invitation.id,
    grantedAtUtc: new Date().toISOString(),
    expiresAtUtc: null,
    revokedAtUtc: null,
    lastAccessAtUtc: null,
    status: 'active',
  };
}

function accept(invitation: InvitationFx): InvitationDecisionResult {
  state.invitations = state.invitations.filter((i) => i.id !== invitation.id);
  return {
    id: invitation.id,
    status: 'accepted',
    grant: grantFor(invitation),
    // Id de la RELACIÓN, distinto del de la persona: `Coach.id` y `TeamMember.id` dejan de
    // ser «quién es» y pasan a ser «qué vínculo tenemos» (§6.A del análisis).
    relationId: `rel-${invitation.id}`,
    landingHref: landingFor(invitation.kind),
  };
}

export const invitationsHandlers = [
  // GET invitations/received → la bandeja que no existía.
  http.get(`${API}/invitations/received`, () =>
    HttpResponse.json({ invitations: state.invitations.map(serialize) }),
  ),

  // POST invitations/:id/decision → aceptar o rechazar desde dentro.
  http.post(`${API}/invitations/:invitationId/decision`, async ({ params, request }) => {
    const body = (await request.json()) as { decision?: 'accept' | 'reject' };
    const found = state.invitations.find((i) => i.id === params.invitationId);
    if (!found) return new HttpResponse(null, { status: 404 });

    if (body.decision !== 'accept') {
      // Rechazar QUITA. Una invitación rechazada que sigue en la lista es la misma
      // pantalla rota que había en Atletas.
      state.invitations = state.invitations.filter((i) => i.id !== found.id);
      return HttpResponse.json({
        id: found.id,
        status: 'rejected',
        grant: null,
        relationId: null,
        landingHref: null,
      });
    }

    // Caducada: se resuelve igual (sale de la bandeja) pero NO concede nada. Devolver
    // `accepted` con una concesión sería conceder un permiso que ya había expirado.
    if (isExpired(found)) {
      state.invitations = state.invitations.filter((i) => i.id !== found.id);
      return HttpResponse.json({
        id: found.id,
        status: 'expired',
        grant: null,
        relationId: null,
        landingHref: null,
      });
    }

    return HttpResponse.json(accept(found));
  }),

  // GET invitations/by-token/:token → resolver el enlace del correo SIN sesión.
  // Es lo que hace que el enlace que genera el onboarding deje de ser una URL muerta.
  http.get(`${API}/invitations/by-token/:token`, ({ params }) => {
    const found = state.invitations.find((i) => i.token === params.token);
    // 404 y 410 son dos mensajes distintos en pantalla porque son dos situaciones
    // distintas: con la segunda tiene sentido pedir que te la reenvíen.
    if (!found) return new HttpResponse(null, { status: 404 });
    if (isExpired(found)) return new HttpResponse(null, { status: 410 });
    return HttpResponse.json(serialize(found));
  }),

  // POST invitations/by-token/:token/accept → aceptar desde el enlace.
  http.post(`${API}/invitations/by-token/:token/accept`, ({ params }) => {
    const found = state.invitations.find((i) => i.token === params.token);
    if (!found) return new HttpResponse(null, { status: 404 });
    if (isExpired(found)) return new HttpResponse(null, { status: 410 });
    return HttpResponse.json(accept(found));
  }),
];
