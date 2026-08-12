// MSW handlers — MIS COACHES (planning · R014).
// Doctrina API-ready: cada componente llama función tipada del contrato; MSW resuelve aquí.
// Cubre los endpoints de features/planning/my-coaches/api/contracts/my-coaches.contract.ts
// (FRONTEND-FIRST: ninguno existe todavía en backend):
//   GET    planning/my-coaches
//   POST   planning/my-coaches/invitations
//   POST   planning/my-coaches/invitations/:id/resend
//   POST   planning/my-coaches/requests/:id/decision
//   PATCH  planning/my-coaches/:id/grants/:grantId
//   DELETE planning/my-coaches/:id
//
// EL MOCK GUARDA ESTADO (`state`, en memoria de la pestaña). No es un capricho: una
// pantalla cuyas acciones devuelven 200 pero no cambian nada no se puede revisar —
// aceptas una solicitud y sigue ahí. Aquí aceptar mueve el coach a la lista, revocar
// un permiso lo apaga y cancelar una invitación la quita. Se pierde al recargar, que
// es exactamente lo que se espera de un mock.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import type { Coach, CoachAccess } from '../contracts/my-coaches.contract';
import myCoachesFx from './fixtures/my-coaches.json';
import personActivityFx from './fixtures/person-activity.json';

const API = getApiBaseUrl();

/**
 * El fixture está anclado a una fecha fija para que el test de contrato pueda
 * parsearlo tal cual, pero "hace 2 días" envejece: a los seis meses la pantalla diría
 * "hace 184 días" y la invitación saldría caducada. Se desplazan las fechas VIVAS
 * —última actividad, invitaciones, solicitudes— por la distancia entre el ancla y hoy,
 * calculada UNA vez al cargar el módulo (si se recalculara por petición, dos llamadas
 * seguidas devolverían fechas distintas y la lista bailaría).
 *
 * `since` y `endedAtUtc` NO se desplazan: son historia. "Desde septiembre de 2025"
 * tiene que seguir diciendo septiembre de 2025.
 */
const ANCHOR_MS = Date.parse('2026-08-07T09:00:00+00:00');
const DELTA_MS = Date.now() - ANCHOR_MS;

function fresh(iso: string | undefined): string | undefined {
  return iso === undefined ? undefined : new Date(Date.parse(iso) + DELTA_MS).toISOString();
}

function inDays(days: number): string {
  return new Date(Date.now() + days * 86_400_000).toISOString();
}

/**
 * La concesión, con el tipo ENSANCHADO respecto al fixture.
 *
 * TypeScript infiere del JSON tipos literales por entrada —una con `seasonId: null`, otra
 * con `seasonId: string`— y al añadir o quitar concesiones el array nuevo no encaja en
 * ninguno de ellos. Declarar aquí la forma real del dato es lo que permite que el mock
 * MUTE de verdad, que es la única razón de que exista.
 */
type GrantFx = {
  id: string;
  target: {
    kind: 'coaching' | 'season';
    seasonId: string | null;
    seasonName: string | null;
  };
  access: CoachAccess;
};
type CoachFx = Omit<(typeof myCoachesFx)['coaches'][number], 'grants'> & {
  grants: GrantFx[];
};
/** Una entrada del registro de actividad, tal y como la guarda el fixture. */
type PersonActivityFx = {
  entries: Array<{ atUtc: string } & Record<string, unknown>>;
  hasMore: boolean;
};
type RequestFx = (typeof myCoachesFx)['requests'][number];

/** Estado mutable de la pestaña. Parte del fixture y lo modifican las mutaciones. */
const state = {
  // Las concesiones se clonan HASTA EL FONDO. Con un `[...grants]` el array sería nuevo
  // pero cada concesión seguiría siendo la del fixture importado, así que retirar un
  // permiso mutaría el módulo JSON y el estado inicial dejaría de ser reproducible entre
  // recargas del mock.
  coaches: myCoachesFx.coaches.map((c) => ({
    ...c,
    grants: c.grants.map((g) => ({
      ...g,
      target: { ...g.target },
      access: { ...g.access },
    })),
  })) as CoachFx[],
  requests: myCoachesFx.requests.map((r) => ({ ...r })) as RequestFx[],
};

function serializeCoach(coach: CoachFx): Coach {
  return {
    ...coach,
    lastActivityAtUtc: fresh((coach as { lastActivityAtUtc?: string }).lastActivityAtUtc),
    invitedAtUtc: fresh((coach as { invitedAtUtc?: string }).invitedAtUtc),
    expiresAtUtc: fresh((coach as { expiresAtUtc?: string }).expiresAtUtc),
  } as Coach;
}

export const myCoachesHandlers = [
  // GET planning/my-coaches → { coaches, requests } (FRONTEND-FIRST, fixture).
  http.get(`${API}/planning/my-coaches`, () =>
    HttpResponse.json({
      coaches: state.coaches.map(serializeCoach),
      requests: state.requests.map((r) => ({
        ...r,
        createdAtUtc: fresh(r.createdAtUtc),
      })),
    }),
  ),

  // POST planning/my-coaches/invitations → alta como `invited`.
  http.post(`${API}/planning/my-coaches/invitations`, async ({ request }) => {
    const body = (await request.json()) as {
      email: string;
      professionalKind?: string;
      sports: string[];
      access: CoachAccess;
      target?: {
        kind: 'coaching' | 'season';
        seasonId?: string | null;
        seasonName?: string | null;
      };
      message?: string;
    };
    // Nombre provisional a partir del correo: el coach todavía no ha aceptado, así que
    // el backend no tiene su perfil. Enseñar el correo tal cual sería más honesto pero
    // ilegible en una lista de nombres propios.
    const local = body.email.split('@')[0] ?? body.email;
    const name = local
      .split(/[._-]+/)
      .filter(Boolean)
      .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
      .join(' ');
    const invited: CoachFx = {
      id: `coach-invited-${state.coaches.length + 1}`,
      name: name || body.email,
      sports: body.sports,
      // El catálogo traduce; el mock reutiliza el propio code capitalizado.
      sportLabels: body.sports.map((s) => s.charAt(0).toUpperCase() + s.slice(1)),
      // El TIPO viaja de vuelta: es lo que permite que la fila diga qué es esa persona
      // desde el primer momento, en vez de llegar sin papel y adivinarlo después.
      professionalKind: body.professionalKind,
      role: null,
      relationship: 'invited',
      // Invitar CREA UNA CONCESIÓN, y el ámbito entra dentro de ella. Es la parte que el
      // modelo viejo no sabía representar: guardaba los permisos por un lado y el destino
      // por otro, así que «Plan: sí» no decía el plan de qué.
      grants: [
        {
          id: `grant-invited-${state.coaches.length + 1}`,
          target: body.target ?? {
            kind: 'coaching',
            seasonId: null,
            seasonName: null,
          },
          access: body.access,
        },
      ],
      sessionsPlanned: 0,
      invitedAtUtc: new Date().toISOString(),
      expiresAtUtc: inDays(14),
      email: body.email,
    } as unknown as CoachFx;
    state.coaches = [...state.coaches, invited];
    return HttpResponse.json(serializeCoach(invited), { status: 201 });
  }),

  // POST planning/my-coaches/invitations/:id/resend → nuevas fechas.
  http.post(`${API}/planning/my-coaches/invitations/:coachId/resend`, ({ params }) => {
    const coach = state.coaches.find((c) => c.id === params.coachId);
    if (!coach || coach.relationship !== 'invited') return new HttpResponse(null, { status: 404 });
    const invitedAtUtc = new Date().toISOString();
    const expiresAtUtc = inDays(14);
    Object.assign(coach, { invitedAtUtc, expiresAtUtc });
    // Ya reescritas contra "ahora": no pasan por `fresh`, que las adelantaría otra vez.
    return HttpResponse.json({ invitedAtUtc, expiresAtUtc });
  }),

  // POST planning/my-coaches/requests/:id/decision → aceptar/rechazar.
  // Aceptar NO es sólo cerrar la solicitud: crea la relación. Si el mock devolviera
  // `accepted` sin añadir el coach, la pantalla se quedaría sin la solicitud y sin el
  // coach, que es el peor de los dos mundos.
  http.post(
    `${API}/planning/my-coaches/requests/:requestId/decision`,
    async ({ params, request }) => {
      const body = (await request.json()) as { decision?: 'accept' | 'reject' };
      const found = state.requests.find((r) => r.id === params.requestId);
      if (!found) return new HttpResponse(null, { status: 404 });
      state.requests = state.requests.filter((r) => r.id !== found.id);

      if (body.decision !== 'accept') {
        return HttpResponse.json({ id: found.id, status: 'rejected' });
      }

      const coach: CoachFx = {
        id: found.id.replace('coach-req-', 'coach-'),
        name: found.name,
        avatarUrl: found.avatarUrl,
        sports: found.sports,
        sportLabels: found.sportLabels,
        role: null,
        relationship: 'active',
        // EL ACCESO QUE SE CONCEDE ES EL QUE LA SOLICITUD PEDÍA, ni más ni menos.
        // Antes estaba escrito a mano aquí (`{plan, activities}` fijo), así que aceptar
        // concedía algo que nadie había declarado ni podía ver antes de pulsar. Ahora
        // sale de `requestedScopes`, que es lo que la pantalla enseña junto al botón.
        //
        // El ámbito es `coaching`: una solicitud entrante no nombra temporada —el coach
        // que la manda no conoce tus temporadas— así que pide todo tu entrenamiento. Eso
        // es precisamente lo que la pantalla tiene que poder DECIR antes de aceptar, en
        // vez de esconderlo detrás de cuatro booleanos sin ámbito.
        grants: [
          {
            id: `grant-${found.id}`,
            target: { kind: 'coaching', seasonId: null, seasonName: null },
            access: {
              plan: (found.requestedScopes ?? []).includes('plan'),
              activities: (found.requestedScopes ?? []).includes('activities'),
              health: (found.requestedScopes ?? []).includes('health'),
              metrics: (found.requestedScopes ?? []).includes('metrics'),
            },
          },
        ],
        sessionsPlanned: 0,
        since: new Date().toISOString(),
      } as unknown as CoachFx;
      state.coaches = [...state.coaches, coach];
      return HttpResponse.json({
        id: found.id,
        status: 'accepted',
        coach: serializeCoach(coach),
      });
    },
  ),

  // POST planning/my-coaches/:coachId/grants → DAR acceso a otra temporada.
  //
  // Es lo que permite elegir a qué temporadas o calendarios entra alguien sin volver a
  // invitarlo. El 409 no es celo: dos concesiones sobre la misma temporada serían dos
  // respuestas distintas a «¿qué ve aquí?», y la pantalla no sabría cuál enseñar.
  http.post(`${API}/planning/my-coaches/:coachId/grants`, async ({ params, request }) => {
    const coach = state.coaches.find((c) => c.id === params.coachId);
    if (!coach) return new HttpResponse(null, { status: 404 });
    const body = (await request.json()) as {
      target: {
        kind: 'coaching' | 'season';
        seasonId: string | null;
        seasonName: string | null;
      };
      access: CoachAccess;
    };
    const yaTiene = coach.grants.some((g) =>
      body.target.kind === 'coaching'
        ? g.target.kind === 'coaching'
        : g.target.seasonId === body.target.seasonId,
    );
    if (yaTiene) return new HttpResponse(null, { status: 409 });
    coach.grants = [
      ...coach.grants,
      {
        id: `grant-${coach.id}-${body.target.seasonId ?? 'coaching'}`,
        target: { ...body.target },
        access: { ...body.access },
      },
    ];
    return HttpResponse.json(serializeCoach(coach));
  }),

  // DELETE planning/my-coaches/:coachId/grants/:grantId → sacarlo de ESA temporada.
  // La relación sigue viva: sólo deja de ver ese ámbito.
  http.delete(`${API}/planning/my-coaches/:coachId/grants/:grantId`, ({ params }) => {
    const coach = state.coaches.find((c) => c.id === params.coachId);
    if (!coach) return new HttpResponse(null, { status: 404 });
    const antes = coach.grants.length;
    coach.grants = coach.grants.filter((g) => g.id !== params.grantId);
    if (coach.grants.length === antes) return new HttpResponse(null, { status: 404 });
    return HttpResponse.json(serializeCoach(coach));
  }),

  // PATCH planning/my-coaches/:coachId/grants/:grantId → permisos de ESA concesión.
  //
  // La ruta lleva el `grantId` porque el permiso tiene ámbito: retirar «Plan» a Marc en
  // la temporada de triatlón no puede tocar lo que ve en la de invierno. Con la ruta
  // vieja —`/:coachId/access`— eso no se podía ni expresar, y el mock que la servía daba
  // por buena una pantalla que mentía.
  http.patch(`${API}/planning/my-coaches/:coachId/grants/:grantId`, async ({ params, request }) => {
    const coach = state.coaches.find((c) => c.id === params.coachId);
    if (!coach) return new HttpResponse(null, { status: 404 });
    const grant = coach.grants.find((g) => g.id === params.grantId);
    // 404 y no 400: una concesión que no es de este coach no existe PARA ESTE COACH,
    // y contestar otra cosa filtraría que ese id existe en algún sitio.
    if (!grant) return new HttpResponse(null, { status: 404 });
    grant.access = (await request.json()) as CoachAccess;
    return HttpResponse.json(serializeCoach(coach));
  }),

  // DELETE planning/my-coaches/:id → cancelar invitación o terminar relación.
  http.delete(`${API}/planning/my-coaches/:coachId`, ({ params }) => {
    const coach = state.coaches.find((c) => c.id === params.coachId);
    if (!coach) return new HttpResponse(null, { status: 404 });
    if (coach.relationship === 'invited') {
      // Una invitación cancelada desaparece: nunca llegó a ser una relación.
      state.coaches = state.coaches.filter((c) => c.id !== coach.id);
    } else {
      // Una relación terminada se CONSERVA como pasada, y sus concesiones se RETIRAN
      // enteras: la lista vacía es lo que significa "ya no ve nada", sin dejar cuatro
      // booleanos en false que se pudieran volver a encender por descuido.
      Object.assign(coach, {
        relationship: 'past',
        endedAtUtc: new Date().toISOString(),
        grants: [],
      });
    }
    return new HttpResponse(null, { status: 204 });
  }),

  // GET people/:personId/activity → qué ha hecho esa persona SOBRE MÍ.
  //
  // Es la respuesta a «¿quién hizo qué?», y hoy es un hueco de MODELO, no de pantalla:
  // ninguna sesión, versión de plan ni métrica lleva autor (ver el contrato de al lado).
  // El fixture es la especificación: enseña las cuatro clases de entrada que la ficha
  // tiene que saber pintar —programar, cambiar el plan, anotar una métrica y LEER algo
  // tuyo— porque la última es la que hoy no cuenta nadie y la que más importa cuando lo
  // leído es tu salud.
  //
  // Las fechas se desplazan como el resto del fixture: «hace 2 días» tiene que seguir
  // diciendo dos días dentro de seis meses.
  http.get(`${API}/people/:personId/activity`, ({ params }) => {
    const entry = (personActivityFx as Record<string, PersonActivityFx | undefined>)[
      String(params.personId)
    ];
    if (!entry) return HttpResponse.json({ entries: [], hasMore: false });
    return HttpResponse.json({
      entries: entry.entries.map((e) => ({ ...e, atUtc: fresh(e.atUtc) })),
      hasMore: entry.hasMore,
    });
  }),
];
