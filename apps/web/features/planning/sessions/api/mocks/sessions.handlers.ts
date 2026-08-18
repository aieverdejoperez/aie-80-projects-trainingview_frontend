// MSW handlers — TRAINING SESSIONS (alta / listado / detalle / patch / baja).
//
// Réplica fiel del backend real (R11 · TV-716, módulo Training): mismos códigos
// HTTP, mismo sobre de error {errorCode, errorMessage}, mismas reglas de omisión
// (los campos sin valor NO viajan como null) y misma máquina de estados. Mientras
// el backend no esté desplegado en beta, estos handlers son lo que ve el editor;
// cuando lo esté, el cambio debe ser invisible para el frontend.
//
// AQUÍ VIVE LA SEMÁNTICA DE ÁMBITO, no un JSON fijo. El listado por atleta RESUELVE
// (personales + grupos − sobrescritas − excluidas) con la misma función pura que usará
// el backend como especificación; el PATCH en ámbito atleta sobre una sesión de grupo
// CREA la sobrescritura y responde 201; el DELETE en ese mismo caso crea la exclusión.
// Modelo y códigos: ../contracts/session-scope.contract.ts.
// Estado: ./_sessions-store.ts · Resolución: ../../lib/resolve-athlete-sessions.ts.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import type { ResolvedSession } from '../../lib/resolve-athlete-sessions';
import type { SessionScope } from '../contracts/session-scope.contract';
import type { SessionStatus, TrainingSession } from '../contracts/sessions.contract';
import {
  MOCK_SELF_ATHLETE_ID,
  type StoredSession,
  addException,
  findGroup,
  findStoredSession,
  insertStoredSession,
  newSessionId,
  removeStoredSession,
  resolvedSessionsForAthlete,
  resolvedSessionsForGroup,
  resolvedSessionsForSelf,
  updateStoredSession,
} from './_sessions-store';

const API = getApiBaseUrl();

const STATUSES: readonly SessionStatus[] = [
  'planned',
  'assigned',
  'scheduled',
  'finished',
  'skipped',
];

/** Transiciones que el PATCH admite; el resto es 409 invalid_status_transition. */
const PATCHABLE_STATUSES: readonly string[] = ['planned', 'scheduled', 'skipped'];

/**
 * Lectura puntual para otros mirrors (alta de actividad R12: el snapshot de título
 * del evento sale de la sesión prescriptiva). Solo mock a mock, nunca desde UI.
 *
 * Sigue devolviendo `athleteId` porque es lo que el mirror de actividades usa para
 * decidir en qué calendario cae el evento; se deriva del ámbito, que es la verdad.
 */
export function findMockSession(
  id: string,
): (TrainingSession & { scope: SessionScope }) | undefined {
  const stored = findStoredSession(id);
  if (!stored) return undefined;
  return {
    ...stored,
    athleteId: stored.scope.kind === 'athlete' ? stored.scope.athleteId : '',
    overrideOf: stored.overrideOf,
    dirty: false,
  };
}

function error(status: number, errorCode: string, errorMessage: string) {
  return HttpResponse.json({ errorCode, errorMessage }, { status });
}

/**
 * Serializa el recurso omitiendo los campos sin valor. NUNCA null: el contrato los
 * declara `.optional()` y un null tumbaría el parse strict del editor.
 */
function toResource(s: StoredSession): Record<string, unknown> {
  const out: Record<string, unknown> = {
    id: s.id,
    scope: s.scope,
    seasonId: s.seasonId,
    date: s.date,
    time: s.time,
    sportId: s.sportId,
    blocks: s.blocks ?? [],
    chat: s.chat ?? [],
    status: s.status,
    dirty: false,
  };
  // Sólo las de ámbito ATLETA tienen dueño. Las de grupo omiten `athleteId` en vez de
  // mandar null o inventarse uno: el contrato lo resuelve a cadena vacía y `scope` ya
  // dice de quién es.
  if (s.scope.kind === 'athlete') out.athleteId = s.scope.athleteId;
  if (s.overrideOf) out.overrideOf = s.overrideOf;
  if (s.specificSportId) out.specificSportId = s.specificSportId;
  if (s.intensityProfileId) out.intensityProfileId = s.intensityProfileId;
  if (s.materialProfileId) out.materialProfileId = s.materialProfileId;
  if (s.title) out.title = s.title;
  return out;
}

/**
 * Cabecera RESUELTA del listado: totales y blockCount son derivados, nunca persistidos,
 * y la procedencia viaja al lado del dato para que la UI pueda explicarla.
 */
function toSummary(s: ResolvedSession<StoredSession>): Record<string, unknown> {
  const blocks = s.blocks ?? [];
  const durationMin = blocks.reduce((acc, b) => acc + (b.durationMin ?? 0), 0);
  const distanceM = blocks.reduce((acc, b) => acc + (b.distanceM ?? 0), 0);
  const out: Record<string, unknown> = {
    id: s.id,
    scope: s.scope,
    origin: s.origin,
    overrideOf: s.overrideOf,
    divergedFromGroup: s.divergedFromGroup,
    seasonId: s.seasonId,
    date: s.date,
    time: s.time,
    sportId: s.sportId,
    status: s.status,
    blockCount: blocks.length,
  };
  if (s.title) out.title = s.title;
  if (durationMin) out.durationMin = durationMin;
  if (distanceM) out.distanceM = distanceM;
  return out;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{2}:\d{2}$/;

/**
 * Ámbito pedido por el cliente. En el POST/PATCH llega en el cuerpo; en el DELETE
 * —que no tiene cuerpo— en la query, con los mismos nombres que ya usa el sujeto.
 */
function readScope(body: Record<string, unknown> | null, url: URL): SessionScope | null {
  const fromBody = body?.scope as SessionScope | undefined;
  if (fromBody?.kind === 'athlete' && fromBody.athleteId) return fromBody;
  if (fromBody?.kind === 'group' && fromBody.groupId) return fromBody;

  const athleteId = url.searchParams.get('athleteId');
  if (athleteId) return { kind: 'athlete', athleteId };
  const groupId = url.searchParams.get('groupId');
  if (groupId) return { kind: 'group', groupId };

  // El `athleteId` suelto del body es el parámetro viejo del alta: se sigue aceptando,
  // pero por detrás del `scope`, que es la elección explícita.
  const legacyAthleteId = body?.athleteId as string | undefined;
  if (legacyAthleteId) return { kind: 'athlete', athleteId: legacyAthleteId };
  return null;
}

export const sessionsHandlers = [
  // POST training-sessions → 201 con el recurso ENTERO; nace SIEMPRE en `draft`.
  http.post(`${API}/training-sessions`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    const date = body?.date as string | undefined;
    const time = body?.time as string | undefined;
    const seasonId = body?.seasonId as string | undefined;
    const sportId = body?.sportId as string | undefined;

    if (!date || !DATE_RE.test(date) || !time || !TIME_RE.test(time) || !seasonId || !sportId) {
      return error(
        400,
        'validation_failed',
        'Faltan datos obligatorios o tienen formato inválido.',
      );
    }

    const requested = readScope(body, new URL(request.url));
    if (requested?.kind === 'group' && !findGroup(requested.groupId)) {
      return error(404, 'group_not_found', 'El grupo indicado no existe.');
    }

    const created: StoredSession = {
      id: newSessionId(),
      // Sin ámbito, personal del usuario autenticado: el atleta planificándose a sí
      // mismo sigue funcionando exactamente igual que antes de que existiera el ámbito.
      scope: requested ?? { kind: 'athlete', athleteId: MOCK_SELF_ATHLETE_ID },
      seasonId,
      date,
      time,
      sportId,
      specificSportId: body?.specificSportId as string | undefined,
      intensityProfileId: body?.intensityProfileId as string | undefined,
      materialProfileId: body?.materialProfileId as string | undefined,
      title: body?.title as string | undefined,
      blocks: (body?.blocks as StoredSession['blocks']) ?? [],
      chat: [],
      status: 'planned',
      overrideOf: null,
      overrideBaseVersion: null,
      version: 1,
    };
    insertStoredSession(created);
    return HttpResponse.json(toResource(created), { status: 201 });
  }),

  // GET training-sessions → cabeceras RESUELTAS, ordenadas por fecha y hora ascendentes.
  //
  //   ?athleteId=  → su calendario resuelto (personales + grupos − sobrescritas − excluidas)
  //   ?groupId=    → sólo lo que ese grupo entrena
  //   sin ninguno  → el del usuario autenticado, resuelto igual que el de cualquier otro
  http.get(`${API}/training-sessions`, ({ request }) => {
    const url = new URL(request.url);
    const athleteId = url.searchParams.get('athleteId');
    const groupId = url.searchParams.get('groupId');
    const seasonId = url.searchParams.get('seasonId');
    const status = url.searchParams.get('status');

    if (status && !STATUSES.includes(status as SessionStatus)) {
      return error(400, 'validation_failed', 'El estado indicado no existe.');
    }
    if (groupId && !findGroup(groupId)) {
      return error(404, 'group_not_found', 'El grupo indicado no existe.');
    }

    const source = athleteId
      ? resolvedSessionsForAthlete(athleteId)
      : groupId
        ? resolvedSessionsForGroup(groupId)
        : resolvedSessionsForSelf();

    const filtered = source.filter(
      (s) => (!seasonId || s.seasonId === seasonId) && (!status || s.status === status),
    );

    // La resolución ya devuelve ordenado por fecha, hora e id.
    return HttpResponse.json(filtered.map(toSummary));
  }),

  // GET training-sessions/:id → recurso entero (responde 404 si no existe).
  http.get(`${API}/training-sessions/:id`, ({ params }) => {
    const session = findStoredSession(params.id as string);
    if (!session) {
      return error(404, 'session_not_found', 'La sesión no existe.');
    }
    return HttpResponse.json(toResource(session));
  }),

  // PATCH training-sessions/:id → 200 con el recurso ENTERO actualizado…
  // …o 201 con la SOBRESCRITURA recién creada, si se edita mirando a un atleta una
  // sesión que es del grupo. Ver session-scope.contract.ts para el porqué del 201.
  http.patch(`${API}/training-sessions/:id`, async ({ params, request }) => {
    const id = params.id as string;
    const body = (await request.json()) as Record<string, unknown>;
    const session = findStoredSession(id);
    if (!session) {
      return error(404, 'session_not_found', 'La sesión no existe.');
    }

    if (session.status === 'finished') {
      return error(
        409,
        'session_completed_immutable',
        'La sesión está completada: no admite modificaciones.',
      );
    }

    const nextStatus = body.status as string | undefined;
    if (nextStatus !== undefined && !PATCHABLE_STATUSES.includes(nextStatus)) {
      return error(409, 'invalid_status_transition', 'Ese cambio de estado no es posible.');
    }
    const date = body.date as string | undefined;
    const time = body.time as string | undefined;
    if ((date && !DATE_RE.test(date)) || (time && !TIME_RE.test(time))) {
      return error(400, 'validation_failed', 'La fecha o la hora tienen formato inválido.');
    }

    // `seasonId` no se admite (mover la sesión de temporada no es editarla) y `scope`
    // tampoco es un campo editable: es el ámbito DESDE el que se edita, no un dato.
    const { seasonId: _season, scope: _scope, ...applicable } = body;

    const requested = readScope(body, new URL(request.url));

    // ── El caso que justifica todo el modelo ──────────────────────────────
    // Ámbito ATLETA + sesión de GRUPO = copy-on-write. No se toca la del grupo: nace
    // una personal que la sustituye SÓLO para ese atleta, y se guarda la versión de la
    // original para poder avisar después si el entrenador la cambia (divergencia).
    if (requested?.kind === 'athlete' && session.scope.kind === 'group') {
      const group = findGroup(session.scope.groupId);
      if (group && !group.memberIds.includes(requested.athleteId)) {
        return error(409, 'not_group_member', 'Ese atleta no pertenece al grupo de la sesión.');
      }

      const override: StoredSession = {
        ...session,
        ...(applicable as Partial<StoredSession>),
        id: newSessionId('ovr'),
        scope: { kind: 'athlete', athleteId: requested.athleteId },
        overrideOf: session.id,
        overrideBaseVersion: session.version,
        version: 1,
      };
      insertStoredSession(override);
      return HttpResponse.json(toResource(override), {
        status: 201,
        headers: { Location: `training-sessions/${override.id}` },
      });
    }

    // Los dos desajustes de ámbito que sí hay que cortar. Un 200 silencioso en
    // cualquiera de ellos guarda un cambio en la sesión de otra persona —o en una
    // personal creyendo que se está tocando la del grupo— y nadie se entera.
    if (requested?.kind === 'group' && session.scope.kind === 'athlete') {
      return error(
        409,
        'scope_not_allowed',
        'Esa sesión es personal: no se puede editar desde el ámbito del grupo.',
      );
    }
    if (
      requested?.kind === 'athlete' &&
      session.scope.kind === 'athlete' &&
      session.scope.athleteId !== requested.athleteId
    ) {
      return error(409, 'scope_not_allowed', 'Esa sesión no es de ese atleta.');
    }

    // `blocks` SUSTITUYE el documento completo, no mergea por bloque.
    const updated = updateStoredSession(id, applicable as Partial<StoredSession>);
    if (!updated) return error(404, 'session_not_found', 'La sesión no existe.');
    return HttpResponse.json(toResource(updated));
  }),

  // DELETE training-sessions/:id → 204 si se borra de verdad, 201 con la EXCLUSIÓN si
  // el ámbito es un atleta y la sesión es del grupo (no se le quita a nadie más).
  http.delete(`${API}/training-sessions/:id`, ({ params, request }) => {
    const id = params.id as string;
    const session = findStoredSession(id);
    if (!session) {
      return error(404, 'session_not_found', 'La sesión no existe.');
    }

    const requested = readScope(null, new URL(request.url));

    if (requested?.kind === 'athlete' && session.scope.kind === 'group') {
      const group = findGroup(session.scope.groupId);
      if (group && !group.memberIds.includes(requested.athleteId)) {
        return error(409, 'not_group_member', 'Ese atleta no pertenece al grupo de la sesión.');
      }
      const exception = addException({
        athleteId: requested.athleteId,
        sessionId: session.id,
        kind: 'removed',
      });
      return HttpResponse.json(exception, { status: 201 });
    }

    removeStoredSession(id);
    return new HttpResponse(null, { status: 204 });
  }),

  // Generación asistida (SIKU) — spec ejecutable mientras backend no la implemente.
  // Devuelve el id de la primera sesión del store: suficiente para que la UI cierre
  // el flujo y navegue. Cuando exista el endpoint real, este handler se retira.
  http.post(`${API}/training-sessions/assistant/generate`, async ({ request }) => {
    const body = (await request.json()) as { prompt?: string };
    if (!body?.prompt?.trim()) {
      return HttpResponse.json(
        {
          errorCode: 'validation_failed',
          errorMessage: 'El prompt es obligatorio.',
        },
        { status: 400 },
      );
    }
    return HttpResponse.json({
      sessionId: resolvedSessionsForSelf()[0]?.id ?? 'session-generated',
    });
  }),
];
