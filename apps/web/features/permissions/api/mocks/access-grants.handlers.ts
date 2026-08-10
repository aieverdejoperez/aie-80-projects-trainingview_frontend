// MSW handlers — CONCESIONES DE ACCESO.
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND TOTAL ⚠️ Ninguna de estas rutas existe en el AppApi.
// Este mock NO devuelve un JSON fijo: implementa la SEMÁNTICA que el backend tendrá que
// implementar —unicidad por (sujeto, destinatario, origen), revocación idempotente que
// conserva el registro, y caducidad calculada en servidor—, porque es lo único que
// permite escribir los tests que valdrán después contra el backend real.
//
// La URL base sale de `getApiBaseUrl()` y nunca de `process.env` (CLAUDE.md §3).

import { getApiBaseUrl } from '@/lib/api/base-url';
import type { AccessScope } from '@/shared/permissions';
import { http, HttpResponse } from 'msw';
import fixture from './fixtures/access-grants.json';

const API = getApiBaseUrl();

/** Id del usuario autenticado en el mock. En el backend sale del token. */
const ME = 'usr-me';

interface FixtureGrant {
  id: string;
  subjectId: string;
  subjectName: string;
  granteeId: string;
  granteeName: string;
  granteeRole: string;
  scopes: AccessScope[];
  origin: string;
  originRef: string | null;
  grantedAtMinutesAgo: number;
  expiresAtMinutesAgo: number | null;
  revokedAtMinutesAgo: number | null;
  lastAccessAtMinutesAgo: number | null;
}

/**
 * La concesión ya con INSTANTES ABSOLUTOS. Las fechas del fixture son relativas para no
 * envejecer, pero se resuelven UNA VEZ al cargar el módulo y no en cada respuesta: si se
 * recalcularan por petición, la fecha de revocación cambiaría entre dos lecturas
 * seguidas y "revocar dos veces" parecería haber revocado dos cosas distintas.
 */
interface StoredGrant {
  id: string;
  subjectId: string;
  subjectName: string;
  granteeId: string;
  granteeName: string;
  granteeRole: string;
  scopes: AccessScope[];
  origin: string;
  originRef: string | null;
  grantedAtUtc: string;
  expiresAtUtc: string | null;
  revokedAtUtc: string | null;
  lastAccessAtUtc: string | null;
}

/**
 * Fechas RELATIVAS en el fixture, igual que en el roster: guardadas fijas envejecen y un
 * permiso que debía decir "concedido hace 3 días" acaba diciendo "hace 8 meses".
 *
 * Un desplazamiento NEGATIVO es futuro: así una caducidad se escribe igual que todo lo
 * demás y no hace falta un segundo campo.
 */
function agoIso(minutesAgo: number): string {
  return new Date(Date.now() - minutesAgo * 60_000).toISOString();
}

/** Fixture → concesión con instantes absolutos. Ver `StoredGrant`. */
function hydrate(grant: FixtureGrant): StoredGrant {
  const {
    grantedAtMinutesAgo,
    expiresAtMinutesAgo,
    revokedAtMinutesAgo,
    lastAccessAtMinutesAgo,
    ...rest
  } = grant;
  return {
    ...rest,
    scopes: [...grant.scopes],
    grantedAtUtc: agoIso(grantedAtMinutesAgo),
    expiresAtUtc: expiresAtMinutesAgo === null ? null : agoIso(expiresAtMinutesAgo),
    revokedAtUtc: revokedAtMinutesAgo === null ? null : agoIso(revokedAtMinutesAgo),
    lastAccessAtUtc: lastAccessAtMinutesAgo === null ? null : agoIso(lastAccessAtMinutesAgo),
  };
}

/**
 * Estado MUTABLE de la sesión. Se pierde al recargar, como corresponde a un mock; lo que
 * no se pierde dentro de la sesión es el efecto de conceder y revocar, que es justo lo
 * que hay que poder comprobar. Un mock que devuelve el fixture intacto haría pasar por
 * bueno un backend que ignora los PATCH.
 */
const state: { grants: StoredGrant[] } = {
  grants: [
    ...(fixture.granted as unknown as FixtureGrant[]),
    ...(fixture.received as unknown as FixtureGrant[]),
  ].map(hydrate),
};

const auditByGrant = fixture.audit as unknown as Record<
  string,
  Array<{
    id: string;
    grantId: string;
    scope: string;
    actorId: string;
    actorName: string;
    accessedAtMinutesAgo: number;
    resource: string;
  }>
>;

/**
 * Estado EFECTIVO. Se calcula aquí y no en el cliente por la misma razón por la que lo
 * calculará el servidor: si lo dedujera el navegador comparando con su propio reloj, un
 * portátil con la hora mal daría por vivo un permiso caducado.
 */
function statusOf(grant: StoredGrant): string {
  if (grant.revokedAtUtc !== null) return 'revoked';
  if (grant.expiresAtUtc !== null && Date.parse(grant.expiresAtUtc) <= Date.now()) {
    return 'expired';
  }
  return 'active';
}

function toWire(grant: StoredGrant) {
  return {
    id: grant.id,
    subjectId: grant.subjectId,
    subjectName: grant.subjectName,
    granteeId: grant.granteeId,
    granteeName: grant.granteeName,
    granteeRole: grant.granteeRole,
    scopes: grant.scopes,
    origin: grant.origin,
    originRef: grant.originRef,
    grantedAtUtc: grant.grantedAtUtc,
    expiresAtUtc: grant.expiresAtUtc,
    revokedAtUtc: grant.revokedAtUtc,
    lastAccessAtUtc: grant.lastAccessAtUtc,
    status: statusOf(grant),
  };
}

export const accessGrantsHandlers = [
  // GET access/grants → { granted, received }
  http.get(`${API}/access/grants`, () =>
    HttpResponse.json({
      granted: state.grants.filter((g) => g.subjectId === ME).map(toWire),
      received: state.grants.filter((g) => g.granteeId === ME).map(toWire),
    }),
  ),

  // GET access/grants/{id}/audit → rastro de lecturas sensibles.
  // 403 si quien pregunta no es el SUJETO: el rastro es del dueño de los datos.
  http.get(`${API}/access/grants/:grantId/audit`, ({ params }) => {
    const grantId = String(params.grantId);
    const grant = state.grants.find((g) => g.id === grantId);
    if (!grant) return new HttpResponse(null, { status: 404 });
    if (grant.subjectId !== ME) return HttpResponse.json({ code: 'not_subject' }, { status: 403 });
    return HttpResponse.json({
      entries: (auditByGrant[grantId] ?? []).map((entry) => ({
        id: entry.id,
        grantId: entry.grantId,
        scope: entry.scope,
        actorId: entry.actorId,
        actorName: entry.actorName,
        accessedAtUtc: agoIso(entry.accessedAtMinutesAgo),
        resource: entry.resource,
      })),
    });
  }),

  // POST access/grants → 201. 409 si ya hay una viva para (sujeto, destinatario, origen).
  http.post(`${API}/access/grants`, async ({ request }) => {
    const body = (await request.json()) as {
      granteeId: string;
      granteeRole: string;
      scopes: AccessScope[];
      origin: string;
      originRef?: string | null;
      expiresAtUtc?: string | null;
    };

    const duplicada = state.grants.find(
      (g) =>
        g.subjectId === ME &&
        g.granteeId === body.granteeId &&
        g.origin === body.origin &&
        statusOf(g) === 'active',
    );
    if (duplicada) {
      return HttpResponse.json({ code: 'already_granted', grantId: duplicada.id }, { status: 409 });
    }

    const created: StoredGrant = {
      id: `grant-${body.granteeId}-${state.grants.length + 1}`,
      subjectId: ME,
      subjectName: 'Tú',
      granteeId: body.granteeId,
      // El nombre lo pone el servidor desde su directorio: el cliente no declara la
      // identidad del otro (mismo criterio que `POST messaging/threads`).
      granteeName: body.granteeId,
      granteeRole: body.granteeRole,
      scopes: [...body.scopes],
      origin: body.origin,
      originRef: body.originRef ?? null,
      grantedAtUtc: new Date().toISOString(),
      expiresAtUtc: body.expiresAtUtc ?? null,
      revokedAtUtc: null,
      lastAccessAtUtc: null,
    };
    state.grants.unshift(created);
    return HttpResponse.json(toWire(created), { status: 201 });
  }),

  // PATCH access/grants/{id} → recortar ámbitos o poner caducidad.
  // 403 si quien lo pide no es el SUJETO: el destinatario no se amplía el acceso solo.
  http.patch(`${API}/access/grants/:grantId`, async ({ params, request }) => {
    const grant = state.grants.find((g) => g.id === String(params.grantId));
    if (!grant) return new HttpResponse(null, { status: 404 });
    if (grant.subjectId !== ME) return HttpResponse.json({ code: 'not_subject' }, { status: 403 });

    const patch = (await request.json()) as {
      scopes?: AccessScope[];
      expiresAtUtc?: string | null;
    };
    if (patch.scopes) grant.scopes = [...patch.scopes];
    if (patch.expiresAtUtc !== undefined) grant.expiresAtUtc = patch.expiresAtUtc;
    return HttpResponse.json(toWire(grant));
  }),

  // DELETE access/grants/{id} → 204. REVOCAR, no borrar: el registro sobrevive porque el
  // rastro de accesos apunta a él. Idempotente: revocar lo ya revocado responde 204 igual.
  http.delete(`${API}/access/grants/:grantId`, ({ params }) => {
    const grant = state.grants.find((g) => g.id === String(params.grantId));
    if (!grant) return new HttpResponse(null, { status: 404 });
    if (grant.revokedAtUtc === null) {
      grant.revokedAtUtc = new Date().toISOString();
      grant.scopes = [];
    }
    return new HttpResponse(null, { status: 204 });
  }),
];
