// @vitest-environment node
//
// F3 — Pattern Cache (SIKU_LEARNING_SPEC.md §3), con pg MOCKEADO (las funciones de
// apps/siku-service/_lib/pattern-cache.ts aceptan el pool inyectado):
//
// 1. Pattern key estable (§3.1): invariante a cortesía/orden, sensible a deporte,
//    request_kind y context_bucket.
// 2. Promoción anti-poisoning (§3.2): happy path + adversariales — 1 usuario
//    repitiendo 10 veces NO promociona (cada user cuenta UNA vez), 5 cuentas nuevas
//    NO promocionan, ventana temporal, señal negativa, validador verde.
// 3. Decay/invalidación (§3.4): retiro por feedback negativo post-servido, democión a
//    candidate por cambio de kb_version, barrido temporal.
// 4. Cortocircuito de servido (§3.3): secuencia SSE completa con marca de origen
//    (model 'pattern-cache' / tier 'cached'), persistencia del turno a 0 tokens y
//    degradación total sin BD / con kill switch.

import { randomUUID } from 'node:crypto';
import { contextBucket } from '@tv/siku/learning';
import type { FeedbackEvent, SessionBlock, SikuContext } from '@tv/siku/schemas';
import type { SSEEvent } from '@tv/siku/types';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  PATTERN_CACHE_DEFAULTS,
  PATTERN_CACHE_MODEL,
  PATTERN_CACHE_TIER,
  type PatternCacheConfig,
  type PatternDb,
  buildPatternKey,
  computeKbVersion,
  emitPatternCacheHit,
  evaluatePatternFeedback,
  findServablePattern,
  getPatternCacheConfig,
  persistCachedTurn,
} from '../../../../siku-service/app/api/siku/_lib/pattern-cache';

// ─── Fixtures ───────────────────────────────────────────────────────────────

const context: SikuContext = {
  surface: 'session_generator',
  userId: 'user-1',
  sport: 'swimming',
  currentRoute: '/es/planning',
  currentLoadMetrics: { ctl: 50, atl: 40, tsb: -10 }, // → bucket 'fatigado|poolna'
};

/** Blocks que pasan validateSessionBlocks con 0 errors / 0 warnings (criterio 4). */
const GREEN_BLOCKS: SessionBlock[] = [
  {
    id: 'b1',
    kind: 'warmup',
    label: 'Calentamiento',
    nodes: [{ id: 'n1', level: 1, kind: 'exercise', volume: '200m', zone: 'Z1' }],
  },
  {
    id: 'b2',
    kind: 'mainset',
    label: 'Serie principal',
    nodes: [
      {
        id: 'n2',
        level: 1,
        kind: 'exercise',
        multiplier: '8x',
        volume: '50m',
        zone: 'Z3',
      },
    ],
  },
];

/** Blocks con error del validador (PB × Mariposa — regla 1). */
const RED_BLOCKS: SessionBlock[] = [
  {
    id: 'b1',
    kind: 'mainset',
    label: 'Serie',
    nodes: [
      {
        id: 'n1',
        level: 1,
        kind: 'exercise',
        volume: '50m',
        style: 'Mariposa',
        material: ['PB'],
      },
    ],
  },
];

const RAW_REQUEST = 'Hazme una sesión de 8 x 50 en Z3 con aletas';
const PK = buildPatternKey('swimming', 'generate', RAW_REQUEST, contextBucket(context));

function acceptedEvent(turnId: string, kind: FeedbackEvent['kind'] = 'accepted'): FeedbackEvent {
  return {
    turn_id: turnId,
    surface: 'session_generator',
    kind,
    client_ts: new Date().toISOString(),
    ...(kind === 'rating' ? { rating: -1 as const } : {}),
  } as FeedbackEvent;
}

type Row = Record<string, unknown>;
type RouteRows = Row[] | ((params: unknown[]) => Row[]);

/** Fake de pg.Pool: enruta por substring del SQL aplanado y registra cada llamada. */
function fakePool(routes: Array<[string, RouteRows]> = []) {
  const calls: Array<{ text: string; params: unknown[] }> = [];
  const pool: PatternDb & { calls: typeof calls } = {
    calls,
    async query(queryText: string, values: unknown[] = []) {
      const text = queryText.replace(/\s+/g, ' ').trim();
      calls.push({ text, params: values });
      const route = routes.find(([match]) => text.includes(match));
      const rows = route ? (typeof route[1] === 'function' ? route[1](values) : route[1]) : [];
      return { rows, rowCount: rows.length };
    },
  };
  return pool;
}

function callsMatching(pool: { calls: Array<{ text: string; params: unknown[] }> }, sub: string) {
  return pool.calls.filter((c) => c.text.includes(sub));
}

const daysAgo = (days: number, from = Date.now()) => new Date(from - days * 86_400_000);

/** Turno 'generate' orgánico, validador verde — la materia prima de un candidato. */
function organicTurnRow(overrides: Row = {}): Row {
  return {
    model: 'claude-sonnet-5',
    request_kind: 'generate',
    sport: 'swimming',
    pattern_key: PK,
    context_bucket: 'fatigado|poolna',
    output_blocks: GREEN_BLOCKS,
    validator_errors: 0,
    validator_warnings: 0,
    kb_version: 'kb1',
    ...overrides,
  };
}

/** Rutas base para el flujo de promoción; los tests pisan las que les interesan. */
function promotionRoutes(overrides: Partial<Record<string, RouteRows>> = {}) {
  const users = ['u1', 'u2', 'u3', 'u4', 'u5'];
  const base: Record<string, RouteRows> = {
    'FROM siku_turns WHERE id =': [organicTurnRow()],
    'INSERT INTO pattern_cache': [],
    'SELECT status, sport, blocks, request_kind FROM pattern_cache': [
      { status: 'candidate', sport: 'swimming', blocks: GREEN_BLOCKS },
    ],
    // 5 usuarios distintos, accepts repartidos en 16 días (ventana ≥ 14 cumplida).
    "fe.kind = 'accepted'": users.map((u, i) => ({
      user_id: u,
      created_at: daysAgo(20 - i * 4),
    })),
    // Cuentas con 20+ días de historia y 5 turnos (criterio 3 cualificado).
    'GROUP BY user_id': users.map((u) => ({
      user_id: u,
      first_turn_at: daysAgo(40),
      turn_count: 5,
    })),
    'SET distinct_accepting_users': [],
    'GROUP BY fe.kind': [{ kind: 'accepted', n: 5 }],
    "SET status = 'active'": [],
    make_interval: [],
    ...overrides,
  };
  return Object.entries(base) as Array<[string, RouteRows]>;
}

const ENV_KEYS = [
  'SIKU_PATTERN_CACHE',
  'SIKU_PATTERN_MIN_DISTINCT_USERS',
  'SIKU_PATTERN_MIN_WINDOW_DAYS',
  'SIKU_PATTERN_MIN_ACCOUNT_AGE_DAYS',
  'SIKU_PATTERN_MIN_USER_TURNS',
  'SIKU_PATTERN_MAX_NEGATIVE_RATIO',
  'SIKU_PATTERN_RETIRE_NEGATIVE_RATIO',
  'SIKU_PATTERN_RETIRE_MIN_SAMPLES',
  'SIKU_PATTERN_DECAY_DAYS',
];
const savedEnv = new Map<string, string | undefined>();

beforeEach(() => {
  for (const key of ENV_KEYS) {
    savedEnv.set(key, process.env[key]);
    Reflect.deleteProperty(process.env, key);
  }
});

afterEach(() => {
  for (const key of ENV_KEYS) {
    const value = savedEnv.get(key);
    if (value === undefined) Reflect.deleteProperty(process.env, key);
    else process.env[key] = value;
  }
  vi.restoreAllMocks();
});

// ─── 1. Pattern key (§3.1) ──────────────────────────────────────────────────

describe('buildPatternKey — clave estable §3.1', () => {
  it('es un sha256 hex de 64 chars', () => {
    expect(PK).toMatch(/^[0-9a-f]{64}$/);
  });

  it('es invariante a cortesía, espaciado y orden de restricciones no ordinales', () => {
    const bucket = contextBucket(context);
    const variants = [
      'Hazme una sesión de 8 x 50 en Z3 con aletas',
      '8x50 z3 con aletas porfa',
      'quiero 8×50 Z 3 aletas con',
    ];
    const keys = variants.map((v) => buildPatternKey('swimming', 'generate', v, bucket));
    expect(new Set(keys).size).toBe(1);
  });

  it('cambia con deporte, request_kind y context_bucket', () => {
    const bucket = contextBucket(context);
    const base = buildPatternKey('swimming', 'generate', RAW_REQUEST, bucket);
    expect(buildPatternKey('running', 'generate', RAW_REQUEST, bucket)).not.toBe(base);
    expect(buildPatternKey('swimming', 'refine', RAW_REQUEST, bucket)).not.toBe(base);
    expect(buildPatternKey('swimming', 'generate', RAW_REQUEST, 'fresco|pool25')).not.toBe(base);
  });
});

// ─── Config D4 por env ──────────────────────────────────────────────────────

describe('getPatternCacheConfig — umbrales D4 configurables por env', () => {
  it('sin env devuelve exactamente los defaults del spec', () => {
    expect(getPatternCacheConfig()).toEqual(PATTERN_CACHE_DEFAULTS);
  });

  it('lee overrides de env y descarta valores inválidos', () => {
    process.env.SIKU_PATTERN_MIN_DISTINCT_USERS = '3';
    process.env.SIKU_PATTERN_DECAY_DAYS = '30';
    process.env.SIKU_PATTERN_MIN_WINDOW_DAYS = 'no-es-numero';
    const config = getPatternCacheConfig();
    expect(config.minDistinctUsers).toBe(3);
    expect(config.decayDays).toBe(30);
    expect(config.minWindowDays).toBe(PATTERN_CACHE_DEFAULTS.minWindowDays);
  });
});

// ─── 2. Promoción anti-poisoning (§3.2) ─────────────────────────────────────

describe('evaluatePatternFeedback — promoción §3.2', () => {
  const config: PatternCacheConfig = { ...PATTERN_CACHE_DEFAULTS };

  it('promociona con 5 usuarios distintos cualificados en ventana ≥ 14 días y validador verde', async () => {
    const pool = fakePool(promotionRoutes());
    await evaluatePatternFeedback('u1', acceptedEvent(randomUUID()), pool, config);

    const promote = callsMatching(pool, "SET status = 'active'");
    expect(promote).toHaveLength(1);
    expect(promote[0]?.params).toEqual([PK, 5]);
  });

  it('ADVERSARIAL: 1 usuario repitiendo 10 accepts NO promociona (cada user cuenta una vez)', async () => {
    const pool = fakePool(
      promotionRoutes({
        "fe.kind = 'accepted'": Array.from({ length: 10 }, (_, i) => ({
          user_id: 'farm-user',
          created_at: daysAgo(30 - i * 3),
        })),
        'GROUP BY user_id': [{ user_id: 'farm-user', first_turn_at: daysAgo(60), turn_count: 20 }],
      }),
    );
    await evaluatePatternFeedback('farm-user', acceptedEvent(randomUUID()), pool, config);

    expect(callsMatching(pool, "SET status = 'active'")).toHaveLength(0);
    // El bookkeeping registra 1 solo usuario cualificado.
    expect(callsMatching(pool, 'SET distinct_accepting_users')[0]?.params?.[1]).toBe(1);
  });

  it('ADVERSARIAL: 5 cuentas recién creadas NO promocionan (criterio 3, antigüedad)', async () => {
    const pool = fakePool(
      promotionRoutes({
        'GROUP BY user_id': ['u1', 'u2', 'u3', 'u4', 'u5'].map((u, i) => ({
          user_id: u,
          // La cuenta "nace" el mismo día de su accept — granja creada en una tarde.
          first_turn_at: daysAgo(20 - i * 4),
          turn_count: 1,
        })),
      }),
    );
    await evaluatePatternFeedback('u1', acceptedEvent(randomUUID()), pool, config);
    expect(callsMatching(pool, "SET status = 'active'")).toHaveLength(0);
  });

  it('NO promociona si la ventana entre primer y último accept es < 14 días', async () => {
    const pool = fakePool(
      promotionRoutes({
        "fe.kind = 'accepted'": ['u1', 'u2', 'u3', 'u4', 'u5'].map((u) => ({
          user_id: u,
          created_at: daysAgo(2), // todos el mismo día — fabricable en una tarde
        })),
      }),
    );
    await evaluatePatternFeedback('u1', acceptedEvent(randomUUID()), pool, config);
    expect(callsMatching(pool, "SET status = 'active'")).toHaveLength(0);
  });

  it('NO promociona con señal negativa dominante (> 20% rejects+edits)', async () => {
    const pool = fakePool(
      promotionRoutes({
        'GROUP BY fe.kind': [
          { kind: 'accepted', n: 5 },
          { kind: 'rejected', n: 1 },
          { kind: 'accepted_with_edits', n: 1 }, // 2/7 ≈ 28% > 20%
        ],
      }),
    );
    await evaluatePatternFeedback('u1', acceptedEvent(randomUUID()), pool, config);
    expect(callsMatching(pool, "SET status = 'active'")).toHaveLength(0);
  });

  it('NO promociona si los blocks no re-pasan el validador en verde (criterio 4)', async () => {
    const pool = fakePool(
      promotionRoutes({
        'SELECT status, sport, blocks, request_kind FROM pattern_cache': [
          { status: 'candidate', sport: 'swimming', blocks: RED_BLOCKS },
        ],
      }),
    );
    await evaluatePatternFeedback('u1', acceptedEvent(randomUUID()), pool, config);
    expect(callsMatching(pool, "SET status = 'active'")).toHaveLength(0);
  });

  it('un turno con warnings del validador NUNCA entra como candidato', async () => {
    const pool = fakePool(
      promotionRoutes({
        'FROM siku_turns WHERE id =': [organicTurnRow({ validator_warnings: 1 })],
      }),
    );
    await evaluatePatternFeedback('u1', acceptedEvent(randomUUID()), pool, config);
    expect(callsMatching(pool, 'INSERT INTO pattern_cache')).toHaveLength(0);
    expect(callsMatching(pool, "SET status = 'active'")).toHaveLength(0);
  });

  it('respeta umbrales por env (D4): con MIN_DISTINCT_USERS=2 y ventana 1 día, 2 usuarios promocionan', async () => {
    const pool = fakePool(
      promotionRoutes({
        "fe.kind = 'accepted'": [
          { user_id: 'u1', created_at: daysAgo(3) },
          { user_id: 'u2', created_at: daysAgo(1) },
        ],
        'GROUP BY user_id': ['u1', 'u2'].map((u) => ({
          user_id: u,
          first_turn_at: daysAgo(40),
          turn_count: 5,
        })),
        'GROUP BY fe.kind': [{ kind: 'accepted', n: 2 }],
      }),
    );
    const custom: PatternCacheConfig = {
      ...config,
      minDistinctUsers: 2,
      minWindowDays: 1,
    };
    await evaluatePatternFeedback('u1', acceptedEvent(randomUUID()), pool, custom);
    const promote = callsMatching(pool, "SET status = 'active'");
    expect(promote).toHaveLength(1);
    expect(promote[0]?.params).toEqual([PK, 2]);
  });

  it('con el kill switch (SIKU_PATTERN_CACHE=off) es no-op total', async () => {
    process.env.SIKU_PATTERN_CACHE = 'off';
    const pool = fakePool(promotionRoutes());
    await evaluatePatternFeedback('u1', acceptedEvent(randomUUID()), pool, config);
    expect(pool.calls).toHaveLength(0);
  });
});

// ─── 3. Decay / invalidación (§3.4) ─────────────────────────────────────────

describe('evaluatePatternFeedback — decay §3.4', () => {
  const config: PatternCacheConfig = { ...PATTERN_CACHE_DEFAULTS };
  const servedTurn = organicTurnRow({ model: PATTERN_CACHE_MODEL });

  it('feedback negativo post-servido retira el patrón al superar 25% con ≥ 8 muestras', async () => {
    const pool = fakePool([
      ['FROM siku_turns WHERE id =', [servedTurn]],
      [
        'post_serve_accepts = post_serve_accepts',
        [{ post_serve_accepts: 1, post_serve_rejects: 7, status: 'active' }],
      ],
      ["SET status = 'retired'", []],
    ]);
    await evaluatePatternFeedback('u9', acceptedEvent(randomUUID(), 'rejected'), pool, config);

    const increment = callsMatching(pool, 'post_serve_accepts = post_serve_accepts');
    expect(increment[0]?.params).toEqual([PK, 0, 1]); // +0 accepts, +1 reject
    const retire = callsMatching(pool, "SET status = 'retired'");
    expect(retire).toHaveLength(1);
    expect(retire[0]?.params).toEqual([PK]);
  });

  it('NO retira por debajo del mínimo de muestras (8)', async () => {
    const pool = fakePool([
      ['FROM siku_turns WHERE id =', [servedTurn]],
      [
        'post_serve_accepts = post_serve_accepts',
        [{ post_serve_accepts: 0, post_serve_rejects: 3, status: 'active' }],
      ],
    ]);
    await evaluatePatternFeedback('u9', acceptedEvent(randomUUID(), 'rejected'), pool, config);
    expect(callsMatching(pool, "SET status = 'retired'")).toHaveLength(0);
  });

  it('accepted post-servido suma al lado positivo y no retira', async () => {
    const pool = fakePool([
      ['FROM siku_turns WHERE id =', [servedTurn]],
      [
        'post_serve_accepts = post_serve_accepts',
        [{ post_serve_accepts: 9, post_serve_rejects: 1, status: 'active' }],
      ],
    ]);
    await evaluatePatternFeedback('u9', acceptedEvent(randomUUID(), 'accepted'), pool, config);
    expect(callsMatching(pool, 'post_serve_accepts = post_serve_accepts')[0]?.params).toEqual([
      PK,
      1,
      0,
    ]);
    expect(callsMatching(pool, "SET status = 'retired'")).toHaveLength(0);
  });

  it('el barrido de decay temporal usa los días configurados (90 por defecto)', async () => {
    const pool = fakePool([
      ['FROM siku_turns WHERE id =', [organicTurnRow()]],
      ['make_interval', []],
    ]);
    // Un rejected orgánico no crea candidato ni promociona, pero sí barre el decay.
    await evaluatePatternFeedback('u1', acceptedEvent(randomUUID(), 'rejected'), pool, config);
    const sweep = callsMatching(pool, 'make_interval');
    expect(sweep).toHaveLength(1);
    expect(sweep[0]?.params).toEqual([90]);
    expect(sweep[0]?.text).toContain("SET status = 'retired'");
  });
});

// ─── 4. Cortocircuito de servido (§3.3) ─────────────────────────────────────

describe('findServablePattern + emitPatternCacheHit — servido sin LLM §3.3', () => {
  const SYSTEM_PROMPT = 'system prompt vigente';
  const KB = computeKbVersion(SYSTEM_PROMPT);

  const serveArgs = {
    surface: 'session_generator',
    messages: [{ role: 'user' as const, content: RAW_REQUEST }],
    context,
    systemPrompt: SYSTEM_PROMPT,
  };

  function activePatternRow(overrides: Row = {}): Row {
    return {
      pattern_key: PK,
      sport: 'swimming',
      blocks: GREEN_BLOCKS,
      notation_preview: '8x50 Z3',
      kb_version: KB,
      ...overrides,
    };
  }

  it('con patrón active y kb vigente devuelve el hit con la key exacta de §3.1', async () => {
    const pool = fakePool([["AND status = 'active'", [activePatternRow()]]]);
    const hit = await findServablePattern(serveArgs, pool);

    expect(hit).not.toBeNull();
    expect(hit?.patternKey).toBe(PK);
    expect(hit?.blocks).toEqual(GREEN_BLOCKS);
    expect(hit?.rawRequest).toBe(RAW_REQUEST);
    // El SELECT se hizo por la key exacta (PK derivada de sport+kind+normalize+bucket).
    expect(callsMatching(pool, "AND status = 'active'")[0]?.params).toEqual([PK]);
  });

  it('emite la secuencia SSE de un turno normal con la marca de origen caché y SIN done', () => {
    const events: SSEEvent[] = [];
    const turnId = randomUUID();
    emitPatternCacheHit(
      { send: (e) => events.push(e) },
      {
        patternKey: PK,
        kbVersion: KB,
        sport: 'swimming',
        blocks: GREEN_BLOCKS,
        notationPreview: '8x50 Z3',
        rawRequest: RAW_REQUEST,
        matchKind: 'exact',
      },
      turnId,
    );

    expect(events.map((e) => e.type)).toEqual([
      'text_done',
      'metadata',
      'tool_call',
      'tool_result',
      'tool_call',
      'tool_frontend',
    ]);

    const metadata = events[1] as Extract<SSEEvent, { type: 'metadata' }>;
    expect(metadata.model).toBe(PATTERN_CACHE_MODEL);
    expect(metadata.tier).toBe(PATTERN_CACHE_TIER);
    expect(metadata.inputTokens).toBe(0);
    expect(metadata.outputTokens).toBe(0);
    expect(metadata.turnId).toBe(turnId);

    const generate = events[2] as Extract<SSEEvent, { type: 'tool_call' }>;
    expect(generate.name).toBe('session.generate');
    const result = events[3] as Extract<SSEEvent, { type: 'tool_result' }>;
    expect(result.tool_call_id).toBe(generate.id);
    expect(result.isError).toBe(false);
    expect(result.output).toMatchObject({
      blocks: GREEN_BLOCKS,
      is_compilable: true,
      warnings: [],
    });

    const apply = events[5] as Extract<SSEEvent, { type: 'tool_frontend' }>;
    expect(apply.name).toBe('session.apply_blocks');
    expect(apply.input).toMatchObject({
      blocks: GREEN_BLOCKS,
      requires_confirmation: true,
    });
  });

  it('kb_version desfasado → demote a candidate y camino LLM (null)', async () => {
    const pool = fakePool([
      ["AND status = 'active'", [activePatternRow({ kb_version: 'kb-viejo' })]],
      ["SET status = 'candidate'", []],
    ]);
    const hit = await findServablePattern(serveArgs, pool);
    expect(hit).toBeNull();
    const demote = callsMatching(pool, "SET status = 'candidate'");
    expect(demote).toHaveLength(1);
    expect(demote[0]?.params).toEqual([PK]);
  });

  it('SOLO sirve generate de primer turno en S1 — guards sin tocar la BD', async () => {
    const pool = fakePool([["AND status = 'active'", [activePatternRow()]]]);

    // Hilo con historia (refine/QA conversacional) → null.
    expect(
      await findServablePattern(
        {
          ...serveArgs,
          messages: [
            { role: 'user', content: RAW_REQUEST },
            { role: 'assistant', content: 'ok' },
            { role: 'user', content: 'hazla más corta' },
          ],
        },
        pool,
      ),
    ).toBeNull();
    // Otra surface → null.
    expect(await findServablePattern({ ...serveArgs, surface: 'plan_mutator' }, pool)).toBeNull();
    expect(pool.calls).toHaveLength(0);

    // Kill switch → null, cero queries.
    process.env.SIKU_PATTERN_CACHE = 'off';
    expect(await findServablePattern(serveArgs, pool)).toBeNull();
    expect(pool.calls).toHaveLength(0);
  });

  it('sin SIKU_DATABASE_URL (pool null) degrada a null — camino LLM intacto', async () => {
    expect(await findServablePattern(serveArgs, null)).toBeNull();
  });

  it('un error de BD degrada a null sin lanzar', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    const pool: PatternDb = {
      query: async () => {
        throw new Error('pg down');
      },
    };
    expect(await findServablePattern(serveArgs, pool)).toBeNull();
    expect(err).toHaveBeenCalled();
  });

  it('persistCachedTurn: siku_turns a 0 tokens con marca de origen + ledger cache_hits + hit_count', async () => {
    const pool = fakePool();
    const turnId = randomUUID();
    await persistCachedTurn(
      {
        userId: 'user-1',
        surface: 'session_generator',
        context,
        hit: {
          patternKey: PK,
          kbVersion: KB,
          sport: 'swimming',
          blocks: GREEN_BLOCKS,
          notationPreview: '8x50 Z3',
          rawRequest: RAW_REQUEST,
          matchKind: 'exact',
        },
        turnId,
      },
      pool,
    );

    const turnInsert = callsMatching(pool, 'INSERT INTO siku_turns');
    expect(turnInsert).toHaveLength(1);
    // Coste 0 tokens fijado en el SQL; tier/model = marca de origen.
    expect(turnInsert[0]?.text).toContain("'generate'");
    expect(turnInsert[0]?.params?.[0]).toBe(turnId);
    expect(turnInsert[0]?.params?.[3]).toBe(PATTERN_CACHE_TIER);
    expect(turnInsert[0]?.params?.[4]).toBe(PATTERN_CACHE_MODEL);
    expect(turnInsert[0]?.params?.[12]).toBe(PK);

    const ledger = callsMatching(pool, 'INSERT INTO usage_ledger');
    expect(ledger).toHaveLength(1);
    expect(ledger[0]?.text).toContain('cache_hits = usage_ledger.cache_hits + 1');
    expect(ledger[0]?.params).toEqual(['user-1', PATTERN_CACHE_MODEL]);

    const hitCount = callsMatching(pool, 'hit_count = hit_count + 1');
    expect(hitCount).toHaveLength(1);
    expect(hitCount[0]?.params).toEqual([PK]);
  });
});
