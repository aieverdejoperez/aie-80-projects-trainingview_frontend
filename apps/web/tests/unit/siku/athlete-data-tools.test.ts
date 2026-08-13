// @vitest-environment node
//
// Tools de LECTURA DE DATOS REALES (SIKU_LEARNING_SPEC.md §9): athlete.get_profile /
// athlete.get_zones / calendar.get_upcoming proxian el AppApi con el Bearer verbatim.
// Se verifica con fetch MOCKEADO (jamás red real):
// - poda de campos: la PII (firstName/lastName/email/phone) y el plumbing (ids, colores)
//   NUNCA llegan al output del tool aunque el backend los devuelva;
// - fallos (401, timeout, shape roto) → Error compacto que el loop convierte en
//   tool_result is_error SIN romper el stream y SIN escalar de tier;
// - registro condicional: sin contexto appApi los tools NO entran en la surface que
//   ve el modelo (comportamiento actual intacto); con él, sí.

import type Anthropic from '@anthropic-ai/sdk';
import type { SikuContext } from '@tv/siku/schemas';
import { runSikuLoop } from '@tv/siku/streaming';
import type { SSEWriter } from '@tv/siku/streaming';
import {
  type AppApiToolContext,
  ageFromBirthDate,
  handleAthleteGetProfile,
  handleAthleteGetZones,
  handleCalendarGetUpcoming,
} from '@tv/siku/tools';
import type { SSEEvent, SikuTurnSummary } from '@tv/siku/types';
import { describe, expect, it } from 'vitest';

const NOW = new Date('2026-07-03T10:00:00Z');
const SPORT_PROFILE_ID = '7b326a5e-2f4c-4a7d-9e1f-0a1b2c3d4e5f';

// Respuesta REAL del backend (shape verificado contra AppApi 2026-07-03) CON campos
// PII y de plumbing que el tool debe podar.
const PROFILE_RESPONSE = {
  userId: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
  firstName: 'Carles',
  lastName: 'Siles',
  birthDate: '1990-11-30',
  phone: '+34600000000',
  avatarUrl: 'https://cdn/avatar.png',
  timeZone: 'Europe/Madrid',
  sports: [
    {
      sportProfileId: SPORT_PROFILE_ID,
      sportId: 3,
      sportCode: 'swimming',
      isPrimary: true,
      level: 'intermediate',
      weeklySessionsTarget: 3,
      preferredSessionDurationMin: 60,
      primaryGoal: 'mejorar umbral',
      experienceYears: 5,
    },
  ],
};

const ZONES_RESPONSE = [
  {
    zoneId: '11111111-1111-1111-1111-111111111111',
    sportId: 3,
    metricCode: 'pace_100m',
    zoneNumber: 1,
    zoneName: 'Recuperación',
    zoneColorHex: '#00FF00',
    lowerValue: 130,
    upperValue: 145,
    source: 'coach',
  },
  {
    zoneId: '22222222-2222-2222-2222-222222222222',
    sportId: 3,
    metricCode: 'pace_100m',
    zoneNumber: 4,
    zoneName: 'Umbral',
    zoneColorHex: '#FF0000',
    lowerValue: 98,
    upperValue: 105,
    source: 'coach',
  },
];

const CALENDAR_RESPONSE = [
  {
    eventId: '33333333-3333-3333-3333-333333333333',
    sourceModule: 'TrainingSession',
    eventType: 'training',
    userId: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
    title: 'Natación — series Z3',
    startAtUtc: '2026-07-05T07:00:00+00:00',
    endAtUtc: '2026-07-05T08:15:00+00:00',
    subtitle: 'Piscina 25m',
  },
];

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

/** Contexto AppApi con fetch mockeado que registra las requests. */
function mockCtx(
  respond: (url: string) => Response | Promise<Response>,
  timeoutMs?: number,
): {
  ctx: AppApiToolContext;
  requests: Array<{ url: string; auth: string | null }>;
} {
  const requests: Array<{ url: string; auth: string | null }> = [];
  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const headers = new Headers(init?.headers);
    requests.push({ url, auth: headers.get('authorization') });
    return respond(url);
  }) as typeof fetch;
  return {
    ctx: {
      baseUrl: 'https://app-api.test/api/v1',
      bearerToken: 'jwt-del-usuario',
      fetchImpl,
      ...(timeoutMs !== undefined ? { timeoutMs } : {}),
    },
    requests,
  };
}

describe('athlete.get_profile (§9)', () => {
  it('poda la PII y devuelve el shape compacto (age derivada, sports con sport_profile_id)', async () => {
    const { ctx, requests } = mockCtx(() => jsonResponse(PROFILE_RESPONSE));
    const output = await handleAthleteGetProfile(ctx, NOW);

    expect(requests[0]?.url).toBe('https://app-api.test/api/v1/users/me/profile');
    // Bearer reenviado VERBATIM.
    expect(requests[0]?.auth).toBe('Bearer jwt-del-usuario');

    expect(output).toEqual({
      age: 35,
      time_zone: 'Europe/Madrid',
      sports: [
        {
          sport_profile_id: SPORT_PROFILE_ID,
          sport: 'swimming',
          main: true,
          level: 'intermediate',
          weekly_sessions_target: 3,
          preferred_session_duration_min: 60,
          goal: 'mejorar umbral',
          experience_years: 5,
        },
      ],
    });
    // Ni nombre, ni teléfono, ni fecha exacta de nacimiento en el output (§12.1).
    const serialized = JSON.stringify(output);
    for (const forbidden of ['Carles', 'Siles', '+34600000000', '1990-11-30', 'avatar']) {
      expect(serialized).not.toContain(forbidden);
    }
  });

  it('401 del AppApi → Error compacto sin filtrar el bearer', async () => {
    const { ctx } = mockCtx(() => jsonResponse({ error: 'unauthorized' }, 401));
    await expect(handleAthleteGetProfile(ctx, NOW)).rejects.toThrow(
      'AppApi devolvió 401 (/users/me/profile)',
    );
    await expect(handleAthleteGetProfile(ctx, NOW)).rejects.not.toThrow(/jwt-del-usuario/);
  });

  it('timeout real (AbortSignal.timeout) → Error compacto con el límite', async () => {
    const requests: never[] = [];
    void requests;
    const ctx: AppApiToolContext = {
      baseUrl: 'https://app-api.test/api/v1',
      bearerToken: 'jwt',
      timeoutMs: 20,
      // Nunca resuelve por sí mismo: solo rechaza cuando el AbortSignal del timeout salta.
      fetchImpl: ((_input: RequestInfo | URL, init?: RequestInit) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
        })) as typeof fetch,
    };
    await expect(handleAthleteGetProfile(ctx, NOW)).rejects.toThrow(
      'AppApi no respondió en 20ms (/users/me/profile)',
    );
  });

  it('shape inesperado → Error compacto (no un ZodError críptico)', async () => {
    const { ctx } = mockCtx(() => jsonResponse({ sports: 'no-es-un-array' }));
    await expect(handleAthleteGetProfile(ctx, NOW)).rejects.toThrow('shape inesperado');
  });

  it('ageFromBirthDate: cumpleaños aún no pasado este año resta 1', () => {
    expect(ageFromBirthDate('1990-11-30', NOW)).toBe(35);
    expect(ageFromBirthDate('1990-05-01', NOW)).toBe(36);
    expect(ageFromBirthDate('garbage', NOW)).toBeNull();
  });
});

describe('athlete.get_zones (§9)', () => {
  it('poda zoneId/sportId/zoneColorHex y devuelve zonas compactas', async () => {
    const { ctx, requests } = mockCtx(() => jsonResponse(ZONES_RESPONSE));
    const output = await handleAthleteGetZones(ctx, {
      sport_profile_id: SPORT_PROFILE_ID,
    });

    expect(requests[0]?.url).toBe(
      `https://app-api.test/api/v1/users/me/sports/${SPORT_PROFILE_ID}/zones`,
    );
    expect(output).toEqual({
      sport_profile_id: SPORT_PROFILE_ID,
      zones: [
        {
          n: 1,
          name: 'Recuperación',
          metric: 'pace_100m',
          lower: 130,
          upper: 145,
        },
        { n: 4, name: 'Umbral', metric: 'pace_100m', lower: 98, upper: 105 },
      ],
    });
    expect(JSON.stringify(output)).not.toContain('#FF0000');
  });
});

describe('calendar.get_upcoming (§9)', () => {
  it('default 7 días: fromUtc/toUtc en la query y eventos podados con duration_min', async () => {
    const { ctx, requests } = mockCtx(() => jsonResponse(CALENDAR_RESPONSE));
    const output = await handleCalendarGetUpcoming(ctx, {}, NOW);

    const url = new URL(requests[0]?.url ?? '');
    expect(url.pathname).toBe('/api/v1/activities/calendar');
    expect(url.searchParams.get('fromUtc')).toBe('2026-07-03T10:00:00.000Z');
    expect(url.searchParams.get('toUtc')).toBe('2026-07-10T10:00:00.000Z');

    expect(output).toEqual({
      from: '2026-07-03T10:00Z',
      to: '2026-07-10T10:00Z',
      count: 1,
      events: [
        {
          title: 'Natación — series Z3',
          type: 'training',
          start: '2026-07-05T07:00Z',
          duration_min: 75,
          subtitle: 'Piscina 25m',
        },
      ],
    });
    // eventId/userId/sourceModule fuera del prompt.
    expect(JSON.stringify(output)).not.toContain('3333');
  });

  it('cap de eventos: marca truncated y respeta el tope', async () => {
    const many = Array.from({ length: 30 }, (_, i) => ({
      ...CALENDAR_RESPONSE[0],
      title: `Evento ${i}`,
    }));
    const { ctx } = mockCtx(() => jsonResponse(many));
    const output = (await handleCalendarGetUpcoming(ctx, { days: 14 }, NOW)) as {
      count: number;
      truncated?: boolean;
      events: unknown[];
    };
    expect(output.count).toBe(30);
    expect(output.truncated).toBe(true);
    expect(output.events).toHaveLength(25);
  });
});

// ─── Integración con el agentic loop (ejecución async + registro condicional) ──

const context: SikuContext = {
  surface: 'session_generator',
  userId: 'user-1',
  sport: 'swimming',
  currentRoute: '/es/planning/sessions',
};

let seq = 0;

function toolUseMessage(name: string, input: unknown): Anthropic.Message {
  return {
    id: `msg_${++seq}`,
    type: 'message',
    role: 'assistant',
    model: 'mock',
    content: [{ type: 'tool_use', id: `tu_${seq}`, name, input }] as Anthropic.ContentBlock[],
    stop_reason: 'tool_use',
    stop_sequence: null,
    usage: { input_tokens: 100, output_tokens: 50 } as Anthropic.Usage,
  } as Anthropic.Message;
}

function textMessage(text: string): Anthropic.Message {
  return {
    id: `msg_${++seq}`,
    type: 'message',
    role: 'assistant',
    model: 'mock',
    content: [{ type: 'text', text }] as Anthropic.ContentBlock[],
    stop_reason: 'end_turn',
    stop_sequence: null,
    usage: { input_tokens: 100, output_tokens: 50 } as Anthropic.Usage,
  } as Anthropic.Message;
}

/** Cliente Anthropic falso que además captura qué tools ve el modelo en cada ronda. */
function mockAnthropic(script: Anthropic.Message[]): {
  anthropic: Anthropic;
  toolNamesSeen: string[][];
} {
  const toolNamesSeen: string[][] = [];
  let index = 0;
  const anthropic = {
    messages: {
      stream: (params: { tools?: Array<{ name: string }> }) => {
        toolNamesSeen.push((params.tools ?? []).map((t) => t.name));
        const message = script[index++];
        if (!message) throw new Error('El guion del mock se quedó sin mensajes');
        return { on: () => {}, finalMessage: async () => message };
      },
    },
  } as unknown as Anthropic;
  return { anthropic, toolNamesSeen };
}

async function runLoop(
  script: Anthropic.Message[],
  appApi?: AppApiToolContext,
): Promise<{
  events: SSEEvent[];
  summary: SikuTurnSummary | null;
  toolNamesSeen: string[][];
}> {
  const { anthropic, toolNamesSeen } = mockAnthropic(script);
  const events: SSEEvent[] = [];
  const writer = {
    send: (event: SSEEvent) => events.push(event),
  } as unknown as SSEWriter;
  let summary: SikuTurnSummary | null = null;

  await runSikuLoop({
    anthropic,
    systemPrompt: 'system prompt de prueba',
    context,
    messages: [{ role: 'user', content: '¿cuáles son mis zonas?' }],
    tier: 'T1',
    writer,
    signal: new AbortController().signal,
    ...(appApi ? { appApi } : {}),
    onTurnComplete: (s) => {
      summary = s;
    },
  });

  return { events, summary, toolNamesSeen };
}

const DATA_TOOL_NAMES = ['athlete.get_profile', 'athlete.get_zones', 'calendar.get_upcoming'];

describe('agentic loop × tools de datos (§9)', () => {
  it('SIN contexto appApi los tools de datos NO entran en la surface que ve el modelo', async () => {
    const run = await runLoop([textMessage('Hola.')]);
    expect(run.toolNamesSeen[0]).toBeDefined();
    for (const name of DATA_TOOL_NAMES) {
      expect(run.toolNamesSeen[0]).not.toContain(name);
    }
    // Y si aun así el modelo lo llamara, fallaría cerrado como tool no registrado
    // (cubierto por el check LLM06 del loop — no reproducible aquí porque la API
    // jamás emitiría un tool fuera del array `tools`).
  });

  it('CON contexto appApi los tools de datos entran en la surface', async () => {
    const { ctx } = mockCtx(() => jsonResponse(PROFILE_RESPONSE));
    const run = await runLoop([textMessage('Hola.')], ctx);
    for (const name of DATA_TOOL_NAMES) {
      expect(run.toolNamesSeen[0]).toContain(name);
    }
  });

  it('ejecución async OK: tool_result con el output PODADO y el turno termina en done', async () => {
    const { ctx } = mockCtx(() => jsonResponse(PROFILE_RESPONSE));
    const run = await runLoop(
      [
        toolUseMessage('athlete.get_profile', {}),
        textMessage('Tu deporte principal es natación (nivel intermedio).'),
      ],
      ctx,
    );

    const result = run.events.find((e) => e.type === 'tool_result');
    expect(result).toMatchObject({ isError: false });
    const output = (result as { output: Record<string, unknown> }).output;
    expect(output.age).toBe(35);
    expect(JSON.stringify(output)).not.toContain('Carles');
    expect(run.events.at(-1)).toEqual({ type: 'done' });
    // Audit trail §12.3: la llamada queda en el summary.
    expect(run.summary?.toolCalls.map((t) => t.name)).toContain('athlete.get_profile');
  });

  it('401 del AppApi → tool_result is_error compacto, el stream sigue y NO escala de tier', async () => {
    const { ctx } = mockCtx(() => jsonResponse({}, 401));
    const run = await runLoop(
      [
        toolUseMessage('athlete.get_profile', {}),
        toolUseMessage('athlete.get_profile', {}),
        textMessage('No he podido leer tu perfil ahora mismo; puedo seguir sin él.'),
      ],
      ctx,
    );

    const errors = run.events.filter((e) => e.type === 'tool_result' && e.isError);
    expect(errors).toHaveLength(2);
    expect((errors[0] as { output: { error: string } }).output.error).toContain(
      'AppApi devolvió 401',
    );
    // 2 fallos del MISMO tool y el turno NO escala: un backend caído no es señal de
    // capacidad del tier (solo malformed_tool_input/validator_red escalan — §6.1).
    expect(run.summary?.escalated).toBe(false);
    expect(run.events.at(-1)).toEqual({ type: 'done' });
  });

  it('input Zod inválido en un tool de datos SÍ cuenta como malformed (autocorrección)', async () => {
    const { ctx } = mockCtx(() => jsonResponse(ZONES_RESPONSE));
    const run = await runLoop(
      [
        toolUseMessage('athlete.get_zones', {
          sport_profile_id: 'no-es-un-guid',
        }),
        toolUseMessage('athlete.get_zones', {
          sport_profile_id: SPORT_PROFILE_ID,
        }),
        textMessage('Aquí tienes tus zonas.'),
      ],
      ctx,
    );
    const [first, second] = run.events.filter((e) => e.type === 'tool_result');
    expect(first).toMatchObject({ isError: true });
    expect(second).toMatchObject({ isError: false });
    expect(run.events.at(-1)).toEqual({ type: 'done' });
  });
});
