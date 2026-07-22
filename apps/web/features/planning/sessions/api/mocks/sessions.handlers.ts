// MSW handlers — TRAINING SESSIONS (detalle / listado / patch).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️ El AppApi NO expone hoy estos endpoints
// (sólo activities configure/schedule/calendar). Estos handlers son la spec
// ejecutable que permite desarrollar el editor de sesiones sin backend.
// Contrato: features/planning/api/contracts/sessions.contract.ts.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import sessionsFx from './fixtures/sessions.json';

const API = getApiBaseUrl();

type SessionFixture = (typeof sessionsFx)[number];

/** Deriva la cabecera ligera (summary) a partir del detalle de la sesión. */
function toSummary(s: SessionFixture) {
  // Los bloques del fixture tienen forma heterogénea (algunos sin durationMin/distanceM);
  // tratamos cada bloque como bag de campos opcionales para sumar de forma segura.
  const blocks = s.blocks as ReadonlyArray<{
    durationMin?: number;
    distanceM?: number;
  }>;
  const durationMin = blocks.reduce(
    (acc, b) => acc + (typeof b.durationMin === 'number' ? b.durationMin : 0),
    0,
  );
  const distanceM = blocks.reduce(
    (acc, b) => acc + (typeof b.distanceM === 'number' ? b.distanceM : 0),
    0,
  );
  return {
    id: s.id,
    athleteId: s.athleteId,
    seasonId: s.seasonId,
    date: s.date,
    time: s.time,
    sportId: s.sportId,
    title: s.title,
    status: s.status,
    durationMin: durationMin || undefined,
    distanceM: distanceM || undefined,
    blockCount: s.blocks.length,
  };
}

export const sessionsHandlers = [
  // GET training-sessions → TrainingSessionSummary[] (filtros opcionales por query).
  http.get(`${API}/training-sessions`, ({ request }) => {
    const url = new URL(request.url);
    const athleteId = url.searchParams.get('athleteId');
    const seasonId = url.searchParams.get('seasonId');
    const status = url.searchParams.get('status');

    const filtered = sessionsFx.filter(
      (s) =>
        (!athleteId || s.athleteId === athleteId) &&
        (!seasonId || s.seasonId === seasonId) &&
        (!status || s.status === status),
    );
    return HttpResponse.json(filtered.map(toSummary));
  }),

  // GET training-sessions/:id → TrainingSession (404 si no existe).
  http.get(`${API}/training-sessions/:id`, ({ params }) => {
    const session = sessionsFx.find((s) => s.id === params.id);
    if (!session) {
      return HttpResponse.json({ message: 'Session not found' }, { status: 404 });
    }
    return HttpResponse.json(session);
  }),

  // PATCH training-sessions/:id → TrainingSession (merge superficial del body).
  http.patch(`${API}/training-sessions/:id`, async ({ params, request }) => {
    const session = sessionsFx.find((s) => s.id === params.id);
    if (!session) {
      return HttpResponse.json({ message: 'Session not found' }, { status: 404 });
    }
    const patch = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json({ ...session, ...patch, dirty: false });
  }),

  // Generación asistida (SIKU) — spec ejecutable mientras backend no la implemente.
  // Devuelve el id de la primera sesión del fixture: suficiente para que la UI cierre
  // el flujo y navegue. Cuando exista el endpoint real, este handler se retira.
  http.post(`${API}/training-sessions/assistant/generate`, async ({ request }) => {
    const body = (await request.json()) as { prompt?: string };
    if (!body?.prompt?.trim()) {
      return HttpResponse.json({ message: 'prompt is required' }, { status: 400 });
    }
    return HttpResponse.json({ sessionId: sessionsFx[0]?.id ?? 'session-generated' });
  }),
];
