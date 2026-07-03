// MSW handler for POST /api/siku/stream (SIKU_SPEC.md §15). [v1.2] apps/siku-service
// is now a separate origin from apps/web — must match the SAME absolute URL
// use-siku-stream.ts actually fetches, or MSW won't intercept and the request falls
// through to the real network (memory: MSW handlers must mirror the exact URL the
// caller uses, never assume same-origin).
//
// Deterministic sequence for UI/E2E testing: text_delta chunks → text_done → metadata →
// tool_call + tool_frontend for `session.apply_blocks` with a fixture SessionBlock[].
// Skips modeling the internal server-tool round-trip (session.generate/validate) that
// the real route runs before deciding to call the frontend tool — that's server-only
// behavior, not observable from the client either way; what the client (and this mock)
// cares about is the `tool_frontend` moment where the user has to confirm.

import { env } from '@/lib/env';
import { type SSEWriter, createSseResponse } from '@tv/siku';
import { http } from 'msw';
import streamGenerateFixture from './fixtures/stream-generate.json';

// Mismo fallback que use-siku-stream.ts — misma fuente (env.NEXT_PUBLIC_SIKU_SERVICE_URL).
const SIKU_SERVICE_URL = env.NEXT_PUBLIC_SIKU_SERVICE_URL || 'http://localhost:3300';

const GENERATE_REPLY =
  'He generado una sesión de natación con calentamiento suave y una serie principal en Z3. ¿Quieres que la aplique?';
const APPLIED_REPLY = '¡Perfecto! He aplicado los bloques a tu sesión.';

// ─── platform.info (mock del turno de info de plataforma) ───────────────────
//
// El handler real (packages/siku/src/tools/platform-info.ts) lee el KB por fs —
// imposible en el browser — así que el mock emite un tool_call + tool_result con el
// MISMO shape de salida ({topic,title,guide,source}) y un extracto real de la guía.

const PLATFORM_INFO_REPLY =
  'Tu calendario está en Planificación → Calendario (/planning/calendar): visión multi-semana de tu carga agrupada en tres bloques (deportiva, profesional y alimentación), con panel de resumen de volumen, tiempo y carga. Puedes tener varios calendarios y crear uno con «+ Nuevo calendario».';

const PLATFORM_INFO_RESULT = {
  topic: 'calendario',
  title: 'Calendario (planificación multi-semana)',
  guide:
    '## calendario — Calendario (planificación multi-semana)\n\nEl calendario vive en **/planning/calendar**. Da la visión multi-semana de la carga programada, agrupada por las tres áreas de vida del atleta: **deportiva, profesional y alimentación**…',
  source: 'kb/platform-guide.md',
} as const;

// ─── Tools de datos reales §9 (mock del turno athlete.get_profile + get_zones) ──────
//
// El motor real (SIKU_APPAPI_BASE_URL configurada) proxya el AppApi con el Bearer del
// usuario; aquí se emite el MISMO shape PODADO que producen los handlers reales
// (packages/siku/src/tools/athlete-data.ts) para que la UI pueda recorrer el turno
// completo en modo mock: tool_call + tool_result de cada lectura → respuesta → done.

const ATHLETE_PROFILE_RESULT = {
  age: 35,
  time_zone: 'Europe/Madrid',
  sports: [
    {
      sport_profile_id: '7b326a5e-2f4c-4a7d-9e1f-0a1b2c3d4e5f',
      sport: 'swimming',
      main: true,
      level: 'intermediate',
      weekly_sessions_target: 3,
      preferred_session_duration_min: 60,
      goal: 'mejorar umbral',
      experience_years: 5,
    },
  ],
} as const;

const ATHLETE_ZONES_RESULT = {
  sport_profile_id: '7b326a5e-2f4c-4a7d-9e1f-0a1b2c3d4e5f',
  zones: [
    { n: 1, name: 'Recuperación', metric: 'pace_100m', lower: 130, upper: 145 },
    { n: 2, name: 'Aeróbico ligero', metric: 'pace_100m', lower: 115, upper: 130 },
    { n: 3, name: 'Aeróbico', metric: 'pace_100m', lower: 105, upper: 115 },
    { n: 4, name: 'Umbral', metric: 'pace_100m', lower: 98, upper: 105 },
    { n: 5, name: 'VO2máx', metric: 'pace_100m', lower: null, upper: 98 },
  ],
} as const;

const ATHLETE_DATA_REPLY =
  'Según tu perfil real, estas son tus zonas de natación (ritmo por 100m): Z1 Recuperación 2:10–2:25, Z2 Aeróbico ligero 1:55–2:10, Z3 Aeróbico 1:45–1:55, Z4 Umbral 1:38–1:45 y Z5 VO2máx por debajo de 1:38. ¿Quieres que prepare una sesión con estos rangos?';

/** Pregunta por datos reales del atleta (zonas/perfil/agenda propios) → turno de tools §9. */
function isAthleteDataQuestion(lastUserText: string): boolean {
  return /(mis zonas|mi perfil deportivo|qu[eé] (entrenamientos|actividades) tengo)/i.test(
    lastUserText,
  );
}

/** Turno completo de lectura de datos: get_profile → get_zones → texto → done. */
async function produceAthleteDataStream(writer: SSEWriter): Promise<void> {
  const profileCallId = `mock-tool-${Date.now()}-profile`;
  writer.send({ type: 'tool_call', id: profileCallId, name: 'athlete.get_profile', input: {} });
  writer.send({
    type: 'tool_result',
    tool_call_id: profileCallId,
    output: ATHLETE_PROFILE_RESULT,
    isError: false,
  });

  const zonesCallId = `mock-tool-${Date.now()}-zones`;
  const zonesInput = { sport_profile_id: ATHLETE_PROFILE_RESULT.sports[0].sport_profile_id };
  writer.send({ type: 'tool_call', id: zonesCallId, name: 'athlete.get_zones', input: zonesInput });
  writer.send({
    type: 'tool_result',
    tool_call_id: zonesCallId,
    output: ATHLETE_ZONES_RESULT,
    isError: false,
  });

  await streamText(writer, ATHLETE_DATA_REPLY);
  writer.send({ type: 'done' });
}

/**
 * Heurística del mock: pregunta sobre la plataforma (dónde/cómo + área de la app)
 * SIN verbo de generación → turno platform.info en vez del flujo generate.
 */
function isPlatformQuestion(lastUserText: string): boolean {
  const asksAboutPlatform =
    /(plataforma|calendario|temporada|ajustes|onboarding|d[oó]nde|c[oó]mo funciona)/i.test(
      lastUserText,
    );
  const asksForGeneration = /(genera|hazme|crea|prep[aá]rame|una sesi[oó]n de)/i.test(lastUserText);
  return asksAboutPlatform && !asksForGeneration;
}

/** Turno completo de platform.info: tool_call → tool_result → texto → done. */
async function producePlatformInfoStream(writer: SSEWriter): Promise<void> {
  const toolCallId = `mock-tool-${Date.now()}`;
  const input = { topic: 'calendario', question: 'dónde está el calendario' };
  writer.send({ type: 'tool_call', id: toolCallId, name: 'platform.info', input });
  writer.send({
    type: 'tool_result',
    tool_call_id: toolCallId,
    output: PLATFORM_INFO_RESULT,
    isError: false,
  });
  await streamText(writer, PLATFORM_INFO_REPLY);
  writer.send({ type: 'done' });
}

async function streamText(writer: SSEWriter, text: string): Promise<void> {
  for (const word of text.split(' ')) {
    writer.send({ type: 'text_delta', delta: `${word} ` });
    await new Promise((resolve) => setTimeout(resolve, 15));
  }
  writer.send({ type: 'text_done', text });
  writer.send({
    type: 'metadata',
    model: 'mock',
    tier: 'T2',
    inputTokens: 0,
    outputTokens: 0,
    // [F1] turnId como en el motor real (agentic-loop.ts) — ancla del feedback capture;
    // el mock del feedback endpoint valida que sea un UUID de verdad.
    turnId: crypto.randomUUID(),
  });
}

/**
 * [Mock fidelity note] A dumb "always propose apply_blocks" mock would make
 * useSikuStream's per-protocol continuation (§6 "Client reconnection") loop forever:
 * every follow-up POST after the user confirms would get the same tool_frontend event
 * again, reopening the confirm modal. Branch on whether the history already contains a
 * tool_result — real Claude wouldn't re-propose the same mutation right after being
 * told it was applied.
 */
async function produceMockStream(writer: SSEWriter, alreadyApplied: boolean): Promise<void> {
  if (alreadyApplied) {
    await streamText(writer, APPLIED_REPLY);
    writer.send({ type: 'done' });
    return;
  }

  await streamText(writer, GENERATE_REPLY);

  const toolCallId = `mock-tool-${Date.now()}`;
  const diff = streamGenerateFixture.blocks.flatMap((block) =>
    (block.nodes ?? []).map((node) => ({
      node_id: node.id,
      action: 'added' as const,
      after: node,
      description: `Nodo añadido: ${node.id}`,
    })),
  );
  const input = { blocks: streamGenerateFixture.blocks, diff, requires_confirmation: true };

  writer.send({ type: 'tool_call', id: toolCallId, name: 'session.apply_blocks', input });
  writer.send({ type: 'tool_frontend', id: toolCallId, name: 'session.apply_blocks', input });
}

interface StreamRequestBody {
  messages?: Array<{ role: string; content?: unknown }>;
}

/** Texto plano del último mensaje user (string o bloques `text`). */
function lastUserText(msgs: NonNullable<StreamRequestBody['messages']>): string {
  for (let i = msgs.length - 1; i >= 0; i--) {
    const msg = msgs[i];
    if (msg?.role !== 'user') continue;
    if (typeof msg.content === 'string') return msg.content;
    if (Array.isArray(msg.content)) {
      return msg.content
        .filter((b): b is { type: string; text: string } => b?.type === 'text')
        .map((b) => b.text)
        .join('\n');
    }
    return '';
  }
  return '';
}

export const sikuStreamHandlers = [
  http.post(`${SIKU_SERVICE_URL}/api/siku/stream`, async ({ request }) => {
    const body = (await request.json()) as StreamRequestBody;
    // Solo cuentan los mensajes `tool` POSTERIORES al último mensaje `user`: un
    // apply de un turno anterior no debe dejar el mock pegado en "aplicada" para
    // siempre (imposibilitaría probar un segundo generate en el mismo chat).
    const msgs = body.messages ?? [];
    const lastUserIdx = msgs.map((m) => m.role).lastIndexOf('user');
    const alreadyApplied = msgs.slice(lastUserIdx + 1).some((m) => m.role === 'tool');
    // Turno de datos reales (tools §9) demostrable en el navegador: pregunta tipo
    // "¿cuáles son mis zonas?" → get_profile + get_zones + respuesta con los datos.
    // Va ANTES que el check de plataforma: "mis zonas" es dato del atleta, no la
    // sección Zonas de la app.
    if (!alreadyApplied && isAthleteDataQuestion(lastUserText(msgs))) {
      return createSseResponse((writer) => produceAthleteDataStream(writer));
    }
    // Turno de info de plataforma (tool platform.info) demostrable en el navegador:
    // pregunta tipo "¿dónde está el calendario?" → tool_call + tool_result + respuesta.
    if (!alreadyApplied && isPlatformQuestion(lastUserText(msgs))) {
      return createSseResponse((writer) => producePlatformInfoStream(writer));
    }
    return createSseResponse((writer) => produceMockStream(writer, alreadyApplied));
  }),
];
