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
import { type SSEWriter, createSseResponse } from '@tv/siku-contracts';
import { http, bypass } from 'msw';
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
    {
      n: 2,
      name: 'Aeróbico ligero',
      metric: 'pace_100m',
      lower: 115,
      upper: 130,
    },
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
async function produceAthleteDataStream(
  writer: SSEWriter,
  request: Request,
  conversationId?: string,
  history?: any[],
  surface?: string,
): Promise<void> {
  const profileCallId = `mock-tool-${Date.now()}-profile`;
  writer.send({
    type: 'tool_call',
    id: profileCallId,
    name: 'athlete.get_profile',
    input: {},
  });
  writer.send({
    type: 'tool_result',
    tool_call_id: profileCallId,
    output: ATHLETE_PROFILE_RESULT,
    isError: false,
  });

  const zonesCallId = `mock-tool-${Date.now()}-zones`;
  const zonesInput = {
    sport_profile_id: ATHLETE_PROFILE_RESULT.sports[0].sport_profile_id,
  };
  writer.send({
    type: 'tool_call',
    id: zonesCallId,
    name: 'athlete.get_zones',
    input: zonesInput,
  });
  writer.send({
    type: 'tool_result',
    tool_call_id: zonesCallId,
    output: ATHLETE_ZONES_RESULT,
    isError: false,
  });

  await streamText(writer, request, ATHLETE_DATA_REPLY, conversationId, history, surface);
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
async function producePlatformInfoStream(
  writer: SSEWriter,
  request: Request,
  conversationId?: string,
  history?: any[],
  surface?: string,
): Promise<void> {
  const toolCallId = `mock-tool-${Date.now()}`;
  const input = { topic: 'calendario', question: 'dónde está el calendario' };
  writer.send({
    type: 'tool_call',
    id: toolCallId,
    name: 'platform.info',
    input,
  });
  writer.send({
    type: 'tool_result',
    tool_call_id: toolCallId,
    output: PLATFORM_INFO_RESULT,
    isError: false,
  });
  await streamText(writer, request, PLATFORM_INFO_REPLY, conversationId, history, surface);
  writer.send({ type: 'done' });
}

async function streamText(
  writer: SSEWriter,
  originalRequest: Request,
  fallbackText: string,
  conversationId?: string,
  history?: any[],
  surface?: string,
): Promise<void> {
  try {
    // LLAMAMOS AL MOTOR REAL PARA CONTAR TOKENS Y PASAR POR LA CAPA DE PROTECCIÓN
    const reqClone = originalRequest.clone();
    const res = await fetch(bypass(reqClone));
    
    if (!res.ok || !res.body) throw new Error('API Error');

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let done = false;

    while (!done) {
      const { value, done: doneReading } = await reader.read();
      done = doneReading;
      if (value) {
        const chunk = decoder.decode(value, { stream: true });
        // Forward event strings to the MSW writer, parsing the SSE format
        const lines = chunk.split('\n\n');
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const dataStr = line.substring(6);
            if (dataStr.trim()) {
              try {
                const parsed = JSON.parse(dataStr);
                writer.send(parsed);
              } catch (e) {
                // Ignore parse errors on partial chunks
              }
            }
          }
        }
      }
    }
  } catch (error) {
    console.warn("Fallo al contactar motor real desde MSW, usando fallback de texto:", error);
    for (const word of fallbackText.split(' ')) {
      writer.send({ type: 'text_delta', delta: `${word} ` });
      await new Promise((resolve) => setTimeout(resolve, 15));
    }
    writer.send({ type: 'text_done', text: fallbackText });

    const turnId = crypto.randomUUID();
    writer.send({
      type: 'metadata',
      model: 'mock',
      tier: 'T2',
      inputTokens: 0,
      outputTokens: 0,
      turnId: turnId,
      conversationId,
    });
  }

  if (conversationId && history) {
    const text = fallbackText; // fallback context
    const fullMessages = [...history, { role: 'assistant', content: text }];
    const title =
      history.find((m: any) => m.role === 'user')?.content?.slice(0, 30) || 'Conversación SIKU';
    fetch(`${SIKU_SERVICE_URL}/api/siku/conversations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: conversationId,
        surface: surface || 'chat',
        title,
        messages: fullMessages,
      }),
    }).catch(console.error);
  }
}

/**
 * [Mock fidelity note] A dumb "always propose apply_blocks" mock would make
 * useSikuStream's per-protocol continuation (§6 "Client reconnection") loop forever:
 * every follow-up POST after the user confirms would get the same tool_frontend event
 * again, reopening the confirm modal. Branch on whether the history already contains a
 * tool_result — real Claude wouldn't re-propose the same mutation right after being
 * told it was applied.
 */
async function produceMockStream(
  writer: SSEWriter,
  request: Request,
  alreadyApplied: boolean,
  conversationId?: string,
  history?: any[],
  surface?: string,
): Promise<void> {
  if (alreadyApplied) {
    await streamText(writer, request, APPLIED_REPLY, conversationId, history, surface);
    writer.send({ type: 'done' });
    return;
  }

  await streamText(writer, request, GENERATE_REPLY, conversationId, history, surface);

  const toolCallId = `mock-tool-${Date.now()}`;
  const diff = streamGenerateFixture.blocks.flatMap((block) =>
    (block.nodes ?? []).map((node) => ({
      node_id: node.id,
      action: 'added' as const,
      after: node,
      description: `Nodo añadido: ${node.id}`,
    })),
  );
  const input = {
    blocks: streamGenerateFixture.blocks,
    diff,
    requires_confirmation: true,
  };

  writer.send({
    type: 'tool_call',
    id: toolCallId,
    name: 'session.apply_blocks',
    input,
  });
  writer.send({
    type: 'tool_frontend',
    id: toolCallId,
    name: 'session.apply_blocks',
    input,
  });
}

interface StreamRequestBody {
  conversationId?: string;
  surface?: string;
  messages?: Array<{ role: string; content?: unknown }>;
}

// ─── S3 Plan Mutator (mock del turno de la superficie de temporadas) ─────────
//
// Flujo completo y honesto en navegador, con IDS REALES del store (el mock no los
// inventa): turno 1 → planning.get_state (el bridge devuelve el árbol real); turno 2 →
// parsea ese snapshot del historial y propone planning.add_session sobre el primer día
// real (modal de confirmación); turno 3 → texto de cierre. Si el plan está vacío, lo dice
// con honestidad en vez de proponer una mutación imposible.

interface PlanSnapshotShape {
  macrocycles?: Array<{
    id: string;
    mesocycles?: Array<{
      id: string;
      microcycles?: Array<{ id: string; days?: Array<{ id: string }> }>;
    }>;
  }>;
}

/** Extrae los tool_result (output ya parseado) que hay tras el último mensaje user. */
function toolResultsAfterLastUser(
  msgs: NonNullable<StreamRequestBody['messages']>,
): Array<{ name?: string; output: unknown }> {
  const lastUserIdx = msgs.map((m) => m.role).lastIndexOf('user');
  const results: Array<{ name?: string; output: unknown }> = [];
  for (const msg of msgs.slice(lastUserIdx + 1)) {
    if (msg.role !== 'tool' || !Array.isArray(msg.content)) continue;
    for (const block of msg.content as Array<{
      type?: string;
      content?: unknown;
    }>) {
      if (block?.type !== 'tool_result') continue;
      let output: unknown = block.content;
      if (typeof block.content === 'string') {
        try {
          output = JSON.parse(block.content);
        } catch {
          output = block.content;
        }
      }
      results.push({ output });
    }
  }
  return results;
}

/** Primer día real del árbol (para proponer add_session sin inventar ids). */
function firstDayLocator(snap: PlanSnapshotShape): {
  macro_id: string;
  meso_id: string;
  micro_id: string;
  day_id: string;
} | null {
  const macro = snap.macrocycles?.[0];
  const meso = macro?.mesocycles?.[0];
  const micro = meso?.microcycles?.[0];
  const day = micro?.days?.[0];
  if (!macro || !meso || !micro || !day) return null;
  return {
    macro_id: macro.id,
    meso_id: meso.id,
    micro_id: micro.id,
    day_id: day.id,
  };
}

async function producePlanMutatorStream(
  writer: SSEWriter,
  request: Request,
  msgs: NonNullable<StreamRequestBody['messages']>,
  conversationId?: string,
  surface?: string,
): Promise<void> {
  const priorResults = toolResultsAfterLastUser(msgs);

  // Turno 1: aún no hay lectura del plan → pide el estado con planning.get_state.
  if (priorResults.length === 0) {
    await streamText(
      writer,
      request,
      'Déjame revisar cómo está tu temporada para proponerte un ajuste con sentido.',
    );
    const callId = `mock-tool-${Date.now()}-getstate`;
    writer.send({
      type: 'tool_call',
      id: callId,
      name: 'planning.get_state',
      input: {},
    });
    writer.send({
      type: 'tool_frontend',
      id: callId,
      name: 'planning.get_state',
      input: {},
    });
    return;
  }

  // Turno 2: ya tenemos el snapshot del plan (primer tool_result) → propone añadir sesión.
  const alreadyMutated = priorResults.length >= 2;
  if (!alreadyMutated) {
    const snapshot = priorResults[0]?.output as PlanSnapshotShape | undefined;
    const loc = snapshot ? firstDayLocator(snapshot) : null;
    if (!loc) {
      await streamText(
        writer,
        request,
        'Tu temporada todavía no tiene microciclos con días. Crea la estructura (macro → meso → micro) y con gusto te ayudo a repartir las sesiones.',
      );
      writer.send({ type: 'done' });
      return;
    }
    await streamText(
      writer,
      request,
      'Te propongo añadir una sesión de recuperación suave en el primer día de tu microciclo para equilibrar la carga. ¿La añado?',
    );
    const callId = `mock-tool-${Date.now()}-addsession`;
    const input = {
      ...loc,
      session: {
        name: 'Recuperación suave',
        type: 'recovery',
        duration_min: 40,
        intensity: 'low',
        description: 'Sesión regenerativa propuesta por SIKU.',
      },
      requires_confirmation: true,
    };
    writer.send({
      type: 'tool_call',
      id: callId,
      name: 'planning.add_session',
      input,
    });
    writer.send({
      type: 'tool_frontend',
      id: callId,
      name: 'planning.add_session',
      input,
    });
    return;
  }

  // Turno 3: la mutación se resolvió (aplicada o cancelada) → cierre.
  await streamText(
    writer,
    request,
    'Hecho. Puedes seguir ajustando el plan o pedirme otro cambio.',
    conversationId,
    msgs,
    surface,
  );
  writer.send({ type: 'done' });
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

// ─── S4 Monitoring Reader (mock del turno de Q&A de carga/forma) ─────────────
//
// El handler real (agentic-loop.ts) lee athlete_load del Postgres propio — imposible en
// el browser — así que el mock emite el MISMO shape que handleAthleteGetLoad (compact:
// tsb/ctl/atl/ramp_rate/sessions_7d/tss_7d/last_session) como tool_result y responde en
// lenguaje del atleta. Turno completo: tool_call → tool_result → texto → done.

const MONITORING_LOAD_RESULT = {
  tsb: -12,
  ctl: 58,
  atl: 70,
  ramp_rate: 4.5,
  sessions_7d: 6,
  tss_7d: 420,
  last_session: {
    date: '2026-07-05',
    sport: 'running',
    tss: 78,
    duration_min: 65,
  },
} as const;

const MONITORING_REPLY =
  'Ahora mismo estás algo fatigado: tu forma (TSB) está en −12, con una fatiga reciente (ATL 70) por encima de tu fondo (CTL 58). En los últimos 7 días acumulas 6 sesiones y 420 de TSS, y tu última sesión fue una carrera de 65 min. Es buen momento para una sesión suave o descanso antes de volver a cargar.';

async function produceMonitoringStream(
  writer: SSEWriter,
  request: Request,
  conversationId?: string,
  history?: any[],
  surface?: string,
): Promise<void> {
  const callId = `mock-tool-${Date.now()}-load`;
  writer.send({
    type: 'tool_call',
    id: callId,
    name: 'monitoring.get_load_metrics',
    input: {},
  });
  writer.send({
    type: 'tool_result',
    tool_call_id: callId,
    output: MONITORING_LOAD_RESULT,
    isError: false,
  });
  await streamText(writer, request, MONITORING_REPLY, conversationId, history, surface);
  writer.send({ type: 'done' });
}

export const sikuStreamHandlers = [
  http.post(`${SIKU_SERVICE_URL}/api/siku/stream`, async ({ request }) => {
    const body = (await request.json()) as StreamRequestBody;
    const msgs = body.messages ?? [];
    const conversationId = body.conversationId || crypto.randomUUID();
    // [S3] La superficie de temporadas tiene su propio guion de turnos (get_state →
    // add_session → cierre). Va antes que la heurística de S1.
    if (body.surface === 'plan_mutator') {
      return createSseResponse((writer) =>
        producePlanMutatorStream(writer, request, msgs, conversationId, body.surface),
      );
    }
    // [S4] El Monitoring Reader responde con un turno de lectura de carga (get_load_metrics).
    if (body.surface === 'monitoring_reader') {
      return createSseResponse((writer) =>
        produceMonitoringStream(writer, request, conversationId, msgs, body.surface),
      );
    }
    // Solo cuentan los mensajes `tool` POSTERIORES al último mensaje `user`: un
    // apply de un turno anterior no debe dejar el mock pegado en "aplicada" para
    // siempre (imposibilitaría probar un segundo generate en el mismo chat).
    const lastUserIdx = msgs.map((m) => m.role).lastIndexOf('user');
    const alreadyApplied = msgs.slice(lastUserIdx + 1).some((m) => m.role === 'tool');
    // Turno de datos reales (tools §9) demostrable en el navegador: pregunta tipo
    // "¿cuáles son mis zonas?" → get_profile + get_zones + respuesta con los datos.
    // Va ANTES que el check de plataforma: "mis zonas" es dato del atleta, no la
    // sección Zonas de la app.
    if (!alreadyApplied && isAthleteDataQuestion(lastUserText(msgs))) {
      return createSseResponse((writer) =>
        produceAthleteDataStream(writer, request, conversationId, msgs, body.surface),
      );
    }
    // Turno de info de plataforma (tool platform.info) demostrable en el navegador:
    // pregunta tipo "¿dónde está el calendario?" → tool_call + tool_result + respuesta.
    if (!alreadyApplied && isPlatformQuestion(lastUserText(msgs))) {
      return createSseResponse((writer) =>
        producePlatformInfoStream(writer, request, conversationId, msgs, body.surface),
      );
    }
    return createSseResponse((writer) =>
      produceMockStream(writer, request, alreadyApplied, conversationId, msgs, body.surface),
    );
  }),
];
