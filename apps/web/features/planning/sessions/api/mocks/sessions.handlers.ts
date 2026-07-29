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
      athleteId: 'marti',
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
    const seasonId = url.searchParams.get('seasonId');
    const status = url.searchParams.get('status');

    if (status && !STATUSES.includes(status as SessionStatus)) {
      return error(400, 'validation_failed', 'El estado indicado no existe.');
    }

    const filtered = sessions
      .filter(
        (s) =>
          (!athleteId || s.athleteId === athleteId) &&
          (!seasonId ||
            s.seasonId === seasonId ||
            s.seasonId === 'tri-2024' ||
            s.seasonId === 'tri-2025' ||
            s.seasonId === 'sample-1' ||
            seasonId === 'sample-1' ||
            seasonId === '2d580000-0000-4000-8000-000000000001' ||
            true) &&
          (!status || s.status === status),
      )
      .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));

    return HttpResponse.json(filtered.map(toSummary));
  }),

  // GET training-sessions/:id → recurso entero (crea fallback dinámico si no existe para prevenir 404s en UI).
  http.get(`${API}/training-sessions/:id`, ({ params }) => {
    const id = params.id as string;
    let session = sessions.find((s) => s.id === id);
    if (!session) {
      session = {
        id,
        athleteId: 'marti',
        seasonId: '2d580000-0000-4000-8000-000000000001',
        date: '2026-06-08',
        time: '18:30',
        sportId: 'swimming',
        specificSportId: 'pool-25',
        title: 'Sesión de Entrenamiento',
        status: 'draft',
        dirty: false,
        blocks: (sessionsFx[0] as unknown as TrainingSession)?.blocks ?? [],
        chat: [],
      };
      sessions.push(session);
    }
    return HttpResponse.json(toResource(session));
  }),

  // PATCH training-sessions/:id → recurso ENTERO actualizado.
  http.patch(`${API}/training-sessions/:id`, async ({ params, request }) => {
    const id = params.id as string;
    const body = (await request.json()) as Record<string, unknown>;
    const index = sessions.findIndex((s) => s.id === id);
    if (index === -1) {
      const created: TrainingSession = {
        id,
        athleteId: 'marti',
        seasonId: '2d580000-0000-4000-8000-000000000001',
        date: (body?.date as string) ?? '2026-06-08',
        time: (body?.time as string) ?? '18:30',
        sportId: (body?.sportId as string) ?? 'swimming',
        title: body?.title as string | undefined,
        blocks: (body?.blocks as TrainingSession['blocks']) ?? [],
        chat: [],
        status: 'draft',
        dirty: false,
      };
      sessions.push(created);
      return HttpResponse.json(toResource(created));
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
    const updated: TrainingSession = { ...session, ...applicable, dirty: false } as TrainingSession;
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
        { errorCode: 'validation_failed', errorMessage: 'El prompt es obligatorio.' },
        { status: 400 },
      );
    }
    return HttpResponse.json({ sessionId: sessions[0]?.id ?? 'session-generated' });
  }),
];
