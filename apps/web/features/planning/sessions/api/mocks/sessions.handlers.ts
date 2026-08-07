// MSW handlers — TRAINING SESSIONS (alta / listado / detalle / patch).
//
// Réplica fiel del backend real (R11 · TV-716, módulo Training): mismos códigos
// HTTP, mismo sobre de error {errorCode, errorMessage}, mismas reglas de omisión
// (los campos sin valor NO viajan como null) y misma máquina de estados. Mientras
// el backend no esté desplegado en beta, estos handlers son lo que ve el editor;
// cuando lo esté, el cambio debe ser invisible para el frontend.
// Contrato: features/planning/sessions/api/contracts/sessions.contract.ts.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import type { SessionStatus, TrainingSession } from '../contracts/sessions.contract';
import sessionsFx from './fixtures/sessions.json';

const API = getApiBaseUrl();

const STATUSES: readonly SessionStatus[] = [
  'draft',
  'assigned',
  'confirmed',
  'completed',
  'skipped',
];

/** Transiciones que el PATCH admite; el resto es 409 invalid_status_transition. */
const PATCHABLE_STATUSES: readonly string[] = ['draft', 'confirmed', 'skipped'];

/**
 * Estado en memoria. El alta tiene que ser observable por el detalle y el listado
 * que vienen justo después: con el fixture inmutable, el editor navegaba a un id
 * que el mock no conocía y respondía 404.
 */
const sessions: TrainingSession[] = (sessionsFx as unknown as TrainingSession[]).map((s) => ({
  ...s,
}));

/**
 * Lectura puntual para otros mirrors (alta de actividad R12: el snapshot de título
 * del evento sale de la sesión prescriptiva). Solo mock a mock, nunca desde UI.
 */
export function findMockSession(id: string): TrainingSession | undefined {
  return sessions.find((s) => s.id === id);
}

function error(status: number, errorCode: string, errorMessage: string) {
  return HttpResponse.json({ errorCode, errorMessage }, { status });
}

function newId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `sess-${Date.now()}-${Math.random().toString(16)}`;
}

/**
 * Serializa el recurso omitiendo los campos sin valor. NUNCA null: el contrato los
 * declara `.optional()` y un null tumbaría el parse strict del editor.
 */
function toResource(s: TrainingSession): Record<string, unknown> {
  const out: Record<string, unknown> = {
    id: s.id,
    athleteId: s.athleteId,
    seasonId: s.seasonId,
    date: s.date,
    time: s.time,
    sportId: s.sportId,
    blocks: s.blocks ?? [],
    chat: s.chat ?? [],
    status: s.status,
    dirty: false,
  };
  if (s.specificSportId) out.specificSportId = s.specificSportId;
  if (s.intensityProfileId) out.intensityProfileId = s.intensityProfileId;
  if (s.materialProfileId) out.materialProfileId = s.materialProfileId;
  if (s.title) out.title = s.title;
  return out;
}

/** Cabecera del listado: totales y blockCount son derivados, nunca persistidos. */
function toSummary(s: TrainingSession): Record<string, unknown> {
  const blocks = s.blocks ?? [];
  const durationMin = blocks.reduce((acc, b) => acc + (b.durationMin ?? 0), 0);
  const distanceM = blocks.reduce((acc, b) => acc + (b.distanceM ?? 0), 0);
  const out: Record<string, unknown> = {
    id: s.id,
    athleteId: s.athleteId,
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

// ── MOCK · sesiones POR ATLETA ───────────────────────────────────────────────
// El fixture está sembrado con tres athleteId de maqueta ('marti', 'laia', 'nico'), que
// no son los del roster ('ath-ana-serrano'…). Con el filtro literal, seleccionar a
// cualquier atleta del carril devolvería SIEMPRE una lista vacía y no habría forma de
// saber si el cableado del sujeto funciona o si simplemente no hay datos.
//
// Por eso, cuando el atleta pedido no existe en el store, se DERIVA una semana
// determinista a partir de su id: mismo atleta, misma semana, siempre. Es mock y solo
// mock; el día que el backend filtre por `athleteId` este bloque se retira y el filtro
// literal de arriba es el único que queda.

/** Hash estable de un id a entero pequeño (no criptográfico: solo reparto). */
function idHash(id: string): number {
  let acc = 0;
  for (let i = 0; i < id.length; i++) acc = (acc * 31 + id.charCodeAt(i)) % 100000;
  return acc;
}

function shiftDate(date: string, days: number): string {
  const parsed = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return date;
  parsed.setUTCDate(parsed.getUTCDate() + days);
  return parsed.toISOString().slice(0, 10);
}

function sessionsForAthlete(athleteId: string): TrainingSession[] {
  const hash = idHash(athleteId);
  const offset = (hash % 5) - 2; // −2…+2 días
  const dropped = hash % 3; // se cae 1 de cada 3, distinta por atleta
  // Los IDS se dejan a propósito como los del fixture: derivarlos también haría que
  // `GET/PATCH training-sessions/{id}` —que sí buscan en el store por id— respondieran 404
  // al abrir o mover cualquier sesión de la rejilla. Se prefiere una inconsistencia de mock
  // (dos atletas comparten el id de una sesión) a una pantalla rota.
  return sessions
    .filter((_, index) => index % 3 !== dropped)
    .map((session) => ({
      ...session,
      athleteId,
      date: shiftDate(session.date, offset),
    }));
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

    const created: TrainingSession = {
      id: newId(),
      // De quién es. Antes iba clavado a 'marti' —el usuario del fixture—, así que una
      // sesión creada con un atleta seleccionado en el carril desaparecía de su
      // calendario y aparecía en el del entrenador. Sin `athleteId` se mantiene el
      // comportamiento de siempre.
      athleteId: (body?.athleteId as string | undefined) ?? 'marti',
      seasonId,
      date,
      time,
      sportId,
      specificSportId: body?.specificSportId as string | undefined,
      intensityProfileId: body?.intensityProfileId as string | undefined,
      materialProfileId: body?.materialProfileId as string | undefined,
      title: body?.title as string | undefined,
      blocks: (body?.blocks as TrainingSession['blocks']) ?? [],
      chat: [],
      status: 'draft',
      dirty: false,
    };
    sessions.push(created);
    return HttpResponse.json(toResource(created), { status: 201 });
  }),

  // GET training-sessions → cabeceras, ordenadas por fecha y hora ascendentes.
  http.get(`${API}/training-sessions`, ({ request }) => {
    const url = new URL(request.url);
    const athleteId = url.searchParams.get('athleteId');
    const groupId = url.searchParams.get('groupId');
    const seasonId = url.searchParams.get('seasonId');
    const status = url.searchParams.get('status');

    if (status && !STATUSES.includes(status as SessionStatus)) {
      return error(400, 'validation_failed', 'El estado indicado no existe.');
    }

    // Un GRUPO no se agrega todavía: lista vacía antes que las sesiones del entrenador
    // haciéndose pasar por las del grupo. La pantalla lo cuenta con `GroupSubjectNotice`.
    if (groupId) return HttpResponse.json([]);

    // Sin `athleteId` manda el store tal cual: el caso `self` no cambia ni un byte.
    const known = !athleteId || sessions.some((s) => s.athleteId === athleteId);
    const source = known ? sessions : sessionsForAthlete(athleteId);

    const filtered = source
      .filter(
        (s) =>
          (!athleteId || s.athleteId === athleteId) &&
          (!seasonId || s.seasonId === seasonId) &&
          (!status || s.status === status),
      )
      .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));

    return HttpResponse.json(filtered.map(toSummary));
  }),

  // GET training-sessions/:id → recurso entero (responde 404 si no existe).
  http.get(`${API}/training-sessions/:id`, ({ params }) => {
    const id = params.id as string;
    const session = sessions.find((s) => s.id === id);
    if (!session) {
      return error(404, 'session_not_found', 'La sesión no existe.');
    }
    return HttpResponse.json(toResource(session));
  }),

  // PATCH training-sessions/:id → recurso ENTERO actualizado.
  http.patch(`${API}/training-sessions/:id`, async ({ params, request }) => {
    const id = params.id as string;
    const body = (await request.json()) as Record<string, unknown>;
    const index = sessions.findIndex((s) => s.id === id);
    if (index === -1) {
      return error(404, 'session_not_found', 'La sesión no existe.');
    }
    const session = sessions[index];
    if (!session) return error(404, 'session_not_found', 'La sesión no existe.');

    if (session.status === 'completed') {
      return error(
        409,
        'session_completed_immutable',
        'La sesión está completada: no admite modificaciones.',
      );
    }

    const patch = body;
    const nextStatus = patch.status as string | undefined;
    if (nextStatus !== undefined && !PATCHABLE_STATUSES.includes(nextStatus)) {
      return error(409, 'invalid_status_transition', 'Ese cambio de estado no es posible.');
    }
    const date = patch.date as string | undefined;
    const time = patch.time as string | undefined;
    if ((date && !DATE_RE.test(date)) || (time && !TIME_RE.test(time))) {
      return error(400, 'validation_failed', 'La fecha o la hora tienen formato inválido.');
    }
    // `seasonId` no se admite: mover la sesión de temporada no es editarla.
    const { seasonId: _ignored, ...applicable } = patch;

    // `blocks` SUSTITUYE el documento completo, no mergea por bloque.
    const updated: TrainingSession = {
      ...session,
      ...applicable,
      dirty: false,
    } as TrainingSession;
    sessions[index] = updated;
    return HttpResponse.json(toResource(updated));
  }),

  // Generación asistida (SIKU) — spec ejecutable mientras backend no la implemente.
  // Devuelve el id de la primera sesión del fixture: suficiente para que la UI cierre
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
      sessionId: sessions[0]?.id ?? 'session-generated',
    });
  }),
];
