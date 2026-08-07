// MSW handlers — MI EQUIPO (planning · R015).
// Doctrina API-ready: cada componente llama función tipada del contrato; MSW resuelve aquí.
// Cubre los endpoints de features/planning/my-team/api/contracts/my-team.contract.ts
// (FRONTEND-FIRST: ninguno existe todavía en backend):
//   GET    planning/my-team
//   POST   planning/my-team/invitations
//   POST   planning/my-team/invitations/:id/resend
//   PATCH  planning/my-team/members/:id
//   DELETE planning/my-team/members/:id
//
// EL MOCK GUARDA ESTADO (`state`, en memoria de la pestaña): invitar añade la fila,
// cambiar el permiso la cambia y quitar a alguien lo quita. Una pantalla cuyas
// acciones devuelven 200 sin cambiar nada no se puede revisar.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import type { TeamMember, TeamPermission } from '../contracts/my-team.contract';
import myTeamFx from './fixtures/my-team.json';

const API = getApiBaseUrl();

/**
 * Mismo criterio que en my-coaches: el fixture está anclado a una fecha fija para que
 * el test de contrato lo parsee tal cual, y aquí se desplazan las fechas VIVAS —última
 * actividad, próxima sesión, invitaciones— por la distancia entre el ancla y hoy. El
 * desplazamiento se calcula UNA vez al cargar el módulo; recalcularlo por petición
 * haría que dos llamadas seguidas devolvieran fechas distintas.
 *
 * `joinedAtUtc` NO se desplaza: "en el equipo desde octubre de 2025" es historia.
 */
const ANCHOR_MS = Date.parse('2026-08-07T09:00:00+00:00');
const DELTA_MS = Date.now() - ANCHOR_MS;

function fresh<T extends string | undefined>(iso: T): T {
  return (iso === undefined ? undefined : new Date(Date.parse(iso) + DELTA_MS).toISOString()) as T;
}

function inDays(days: number): string {
  return new Date(Date.now() + days * 86_400_000).toISOString();
}

type MemberFx = (typeof myTeamFx)['members'][number];

const state = {
  members: myTeamFx.members.map((m) => ({ ...m })) as MemberFx[],
};

function serialize(member: MemberFx): TeamMember {
  const m = member as MemberFx & {
    lastActivityAtUtc?: string;
    invitedAtUtc?: string;
    expiresAtUtc?: string;
    nextSession?: { title: string; sport: string; startAtUtc: string } | null;
  };
  return {
    ...m,
    lastActivityAtUtc: fresh(m.lastActivityAtUtc),
    invitedAtUtc: fresh(m.invitedAtUtc),
    expiresAtUtc: fresh(m.expiresAtUtc),
    ...(m.nextSession
      ? { nextSession: { ...m.nextSession, startAtUtc: fresh(m.nextSession.startAtUtc) } }
      : {}),
  } as TeamMember;
}

export const myTeamHandlers = [
  // GET planning/my-team → { members, teamName? } (FRONTEND-FIRST, fixture).
  http.get(`${API}/planning/my-team`, () =>
    HttpResponse.json({
      teamName: myTeamFx.teamName,
      members: state.members.map(serialize),
    }),
  ),

  // POST planning/my-team/invitations → alta como `invited`.
  http.post(`${API}/planning/my-team/invitations`, async ({ request }) => {
    const body = (await request.json()) as {
      email: string;
      role: 'athlete' | 'assistant_coach' | 'staff';
      sports: string[];
      permission?: TeamPermission;
      specialty?: string;
    };
    // Nombre provisional desde el correo: quien aún no ha aceptado no tiene perfil.
    const local = body.email.split('@')[0] ?? body.email;
    const name =
      local
        .split(/[._-]+/)
        .filter(Boolean)
        .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
        .join(' ') || body.email;

    const common = {
      id: `tm-invited-${state.members.length + 1}`,
      name,
      status: 'invited' as const,
      email: body.email,
      invitedAtUtc: new Date().toISOString(),
      expiresAtUtc: inDays(14),
    };
    // Cada figura se construye con SUS campos: la unión discriminada del contrato
    // rechazaría un fisio con `sports` o un atleta con `specialty`.
    const invited =
      body.role === 'staff'
        ? { ...common, role: 'staff' as const, specialty: body.specialty ?? null }
        : body.role === 'assistant_coach'
          ? {
              ...common,
              role: 'assistant_coach' as const,
              sports: body.sports,
              sportLabels: body.sports.map((s) => s.charAt(0).toUpperCase() + s.slice(1)),
              permission: body.permission ?? 'view',
              coveredAthleteCount: null,
            }
          : {
              ...common,
              role: 'athlete' as const,
              sports: body.sports,
              sportLabels: body.sports.map((s) => s.charAt(0).toUpperCase() + s.slice(1)),
            };

    state.members = [...state.members, invited as unknown as MemberFx];
    return HttpResponse.json(serialize(invited as unknown as MemberFx), { status: 201 });
  }),

  // POST planning/my-team/invitations/:id/resend → nuevas fechas.
  http.post(`${API}/planning/my-team/invitations/:memberId/resend`, ({ params }) => {
    const member = state.members.find((m) => m.id === params.memberId);
    if (!member || member.status !== 'invited') return new HttpResponse(null, { status: 404 });
    const invitedAtUtc = new Date().toISOString();
    const expiresAtUtc = inDays(14);
    Object.assign(member, { invitedAtUtc, expiresAtUtc });
    // Ya escritas contra "ahora": no pasan por `fresh`, que las adelantaría otra vez.
    return HttpResponse.json({ invitedAtUtc, expiresAtUtc });
  }),

  // PATCH planning/my-team/members/:id → permiso del coach asistente.
  http.patch(`${API}/planning/my-team/members/:memberId`, async ({ params, request }) => {
    const member = state.members.find((m) => m.id === params.memberId);
    if (!member || member.role !== 'assistant_coach')
      return new HttpResponse(null, { status: 404 });
    const body = (await request.json()) as { permission: TeamPermission };
    Object.assign(member, { permission: body.permission });
    return HttpResponse.json(serialize(member));
  }),

  // DELETE planning/my-team/members/:id → quitar del equipo o cancelar invitación.
  http.delete(`${API}/planning/my-team/members/:memberId`, ({ params }) => {
    const exists = state.members.some((m) => m.id === params.memberId);
    if (!exists) return new HttpResponse(null, { status: 404 });
    state.members = state.members.filter((m) => m.id !== params.memberId);
    return new HttpResponse(null, { status: 204 });
  }),
];
