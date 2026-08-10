// MSW handlers — INVITAR A UN DEPORTISTA (POST athletes/invitations).
//
// FRONTEND-FIRST: el endpoint no existe todavía en el AppApi, así que esto ES la spec
// contra la que el backend tendrá que cuadrar.
//
// El mock NO se limita a devolver 201 siempre. Reproduce los cuatro rechazos del contrato
// —desconocido, ya invitado, ya es miembro, y a uno mismo— porque son justo los caminos
// que la pantalla tiene que saber contar, y un mock que siempre dice que sí deja esa
// mitad de la interfaz sin escribir hasta que llega el backend real.
//
// La URL base se resuelve con `getApiBaseUrl()` y nunca leyendo `process.env` directo: en
// modo proxy MSW no intercepta si la base no coincide (CLAUDE.md §3).

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import groupsFx from './fixtures/athlete-groups.json';
import requestsFx from './fixtures/athlete-requests.json';
import athletesFx from './fixtures/athletes.json';

const API = getApiBaseUrl();

/** Handle propio del entrenador: invitarse a uno mismo es un caso real y tiene su aviso. */
const MI_HANDLE = 'coach';

function normaliza(identifier: string): string {
  return identifier.trim().toLowerCase().replace(/^@/, '');
}

/** `laura@club.es` → `Laura`, `@marc-vidal` → `Marc Vidal`. */
function nombreDesde(identifier: string): string {
  const base = normaliza(identifier).split('@')[0] ?? identifier;
  return base
    .split(/[.\-_]+/)
    .filter(Boolean)
    .map((parte) => parte.charAt(0).toUpperCase() + parte.slice(1))
    .join(' ');
}

export const athleteInvitationsHandlers = [
  http.post(`${API}/athletes/invitations`, async ({ request }) => {
    const body = (await request.json()) as {
      identifier?: string;
      target?: { kind?: 'coaching' | 'group'; groupId?: string | null };
      requestedScopes?: string[];
      expiresAtUtc?: string | null;
      message?: string | null;
    };

    const identifier = normaliza(body.identifier ?? '');
    const target = body.target ?? { kind: 'coaching', groupId: null };

    if (identifier === MI_HANDLE) {
      return HttpResponse.json({ code: 'self' }, { status: 422 });
    }

    // Ya entrena contigo: se compara por handle, que es lo que el roster expone.
    if (athletesFx.athletes.some((a) => a.handle.toLowerCase() === identifier)) {
      return HttpResponse.json({ code: 'already_member' }, { status: 409 });
    }

    // Ya tiene una invitación tuya sin contestar.
    if (requestsFx.sent.some((r) => normaliza(r.name) === identifier)) {
      return HttpResponse.json({ code: 'already_invited' }, { status: 409 });
    }

    // Sin arroba y sin punto no es ni email ni handle plausible: el servidor no lo encuentra.
    if (!identifier.includes('@') && !identifier.includes('.') && identifier.length < 4) {
      return HttpResponse.json({ code: 'not_found' }, { status: 404 });
    }

    const group = target.groupId ? groupsFx.groups.find((g) => g.id === target.groupId) : undefined;

    return HttpResponse.json(
      {
        id: `inv-${Date.now()}`,
        name: nombreDesde(identifier),
        avatarUrl: null,
        // El deporte lo pone el grupo cuando se invita a uno; a entrenar contigo todavía
        // no se sabe, y no se inventa: cae al deporte del grupo o al genérico.
        sport: group?.sport ?? 'running',
        sportLabel: group?.sportLabel ?? 'Carrera',
        createdAtUtc: new Date().toISOString(),
        status: 'pending',
        goal: null,
        level: null,
        city: null,
        mutualCount: 0,
        target: {
          kind: target.kind ?? 'coaching',
          groupId: group?.id ?? null,
          groupName: group?.name ?? null,
          memberCount: group?.memberCount ?? null,
        },
        message: body.message ?? null,
        mutuals: [],
        activityLabel: null,
        // El acceso pedido VIAJA DE VUELTA: es lo que la persona invitada verá antes de
        // aceptar, y lo que el servidor convertirá en concesión cuando acepte.
        requestedScopes: body.requestedScopes ?? [],
        expiresAtUtc: body.expiresAtUtc ?? null,
      },
      { status: 201 },
    );
  }),
];
