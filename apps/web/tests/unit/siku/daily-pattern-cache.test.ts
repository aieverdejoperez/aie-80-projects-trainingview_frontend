// @vitest-environment node
//
// S2 comunitario sobre el pattern cache (SIKU_LEARNING_SPEC.md F5, 2026-07-03):
// - dailyContextSignature: firma discreta y determinista del snapshot (cero PII)
// - buildDailyPatternKey: fórmula §3.1 con request_kind 'daily'
// - findServableDailyPattern: hit activo con kb vigente → recomendación; kb desfasado
//   → demote a candidate; payload corrupto → retired; sin BD → null
// - persistCachedDailyTurn: turno 0 tokens con marca de origen + ledger + hit_count
// - evaluatePatternFeedback: rating +1 / accepted sobre turno daily orgánico → alta de
//   candidato daily + evaluación de promoción; rating -1 NO da de alta nada

import { dailyContextSignature, dailyMainSport } from '@tv/siku/daily';
import type { FeedbackEvent } from '@tv/siku/schemas';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  type PatternDb,
  buildDailyPatternKey,
  evaluatePatternFeedback,
  findServableDailyPattern,
  persistCachedDailyTurn,
} from '../../../../siku-service/app/api/siku/_lib/pattern-cache';

afterEach(() => {
  vi.restoreAllMocks();
});

const PROFILE = {
  age: 35,
  time_zone: 'Europe/Madrid',
  sports: [
    {
      sport_profile_id: 'sp2',
      sport: 'running',
      main: false,
      level: 'Beginner',
    },
    {
      sport_profile_id: 'sp1',
      sport: 'swimming',
      main: true,
      level: 'Intermediate',
      weekly_sessions_target: 4,
      goal: 'Endurance base',
    },
  ],
};

const UPCOMING = { events: [{ title: 'x' }, { title: 'y' }] };

const RECOMMENDATION = {
  message: 'Hoy toca rodaje suave.',
  basis: 'TSB -13 (fatiga moderada)',
  ctaApply: 'Añadir sesión Z2 de 45min',
  ctaWhy: 'Un estímulo suave mantiene la carga.',
};

/** Fake PatternDb con guion por substring del SQL — registra todas las queries. */
function scriptedDb(script: Array<{ match: string; rows: Array<Record<string, unknown>> }>): {
  db: PatternDb;
  queries: Array<{ text: string; values: unknown[] }>;
} {
  const queries: Array<{ text: string; values: unknown[] }> = [];
  const remaining = [...script];
  const db: PatternDb = {
    async query(text: string, values: unknown[] = []) {
      queries.push({ text, values });
      const index = remaining.findIndex((s) => text.includes(s.match));
      if (index === -1) return { rows: [], rowCount: 0 };
      const entry = remaining.splice(index, 1)[0];
      if (!entry) return { rows: [], rowCount: 0 };
      return { rows: entry.rows, rowCount: entry.rows.length };
    },
  };
  return { db, queries };
}

describe('dailyContextSignature — firma discreta del snapshot (F5, dsig2 con carga)', () => {
  it('bucketiza deporte, nivel, objetivo, carga semanal, edad, calendario y TSB', () => {
    const signature = dailyContextSignature({
      profile: PROFILE,
      upcoming: UPCOMING,
    });
    // Sin `load` en el snapshot → tsb:unknown (el cache agrupa solo por demografía/plan).
    expect(signature).toBe(
      'dsig2|sport:swimming|level:intermediate|goal:endurance-base|weekly:3-4|age:30s|upcoming:1-3|tsb:unknown',
    );
  });

  it('snapshot vacío → todos los buckets unknown (jamás lanza)', () => {
    const signature = dailyContextSignature({ profile: null, upcoming: null });
    expect(signature).toBe(
      'dsig2|sport:unknown|level:unknown|goal:unknown|weekly:unknown|age:unknown|upcoming:unknown|tsb:unknown',
    );
  });

  it('la carga real (TSB) entra en la firma: fatiga distinta → firma distinta', () => {
    const fatigued = dailyContextSignature({
      profile: PROFILE,
      upcoming: UPCOMING,
      load: {
        tsb: -25,
        ctl: 80,
        atl: 105,
        ramp_rate: null,
        sessions_7d: 6,
        tss_7d: 500,
        last_session: null,
      },
    });
    const fresh = dailyContextSignature({
      profile: PROFILE,
      upcoming: UPCOMING,
      load: {
        tsb: 18,
        ctl: 80,
        atl: 62,
        ramp_rate: null,
        sessions_7d: 2,
        tss_7d: 150,
        last_session: null,
      },
    });
    expect(fatigued).toContain('tsb:very_fatigued');
    expect(fresh).toContain('tsb:fresh');
    // Dos nadadores intermedios idénticos salvo la fatiga → NO comparten patrón comunitario.
    expect(fatigued).not.toBe(fresh);
  });

  it('es determinista y elige el deporte main sobre el primero de la lista', () => {
    const a = dailyContextSignature({ profile: PROFILE, upcoming: UPCOMING });
    const b = dailyContextSignature({ profile: PROFILE, upcoming: UPCOMING });
    expect(a).toBe(b);
    expect(dailyMainSport({ profile: PROFILE, upcoming: null })).toBe('swimming');
  });

  it('calendario vacío vs cargado cambian el bucket (0 / 1-3 / 4+)', () => {
    const empty = dailyContextSignature({
      profile: PROFILE,
      upcoming: { events: [] },
    });
    const heavy = dailyContextSignature({
      profile: PROFILE,
      upcoming: { events: [{}, {}, {}, {}, {}] },
    });
    expect(empty).toContain('upcoming:0');
    expect(heavy).toContain('upcoming:4+');
  });
});

describe('buildDailyPatternKey', () => {
  it('determinista; cambia con deporte o firma', () => {
    const sig = dailyContextSignature({ profile: PROFILE, upcoming: UPCOMING });
    const key = buildDailyPatternKey('swimming', sig);
    expect(key).toBe(buildDailyPatternKey('swimming', sig));
    expect(key).toHaveLength(64);
    expect(buildDailyPatternKey('running', sig)).not.toBe(key);
    expect(buildDailyPatternKey('swimming', `${sig}x`)).not.toBe(key);
  });
});

describe('findServableDailyPattern', () => {
  const KEY = buildDailyPatternKey('swimming', 'dsig1|sport:swimming');
  const SYSTEM_PROMPT = 'prompt S2 de prueba';

  it('hit activo con kb vigente → recomendación validada', async () => {
    // kb_version del patrón debe coincidir con el hash del prompt vigente.
    const { computeKbVersion } = await import(
      '../../../../siku-service/app/api/siku/_lib/pattern-cache'
    );
    const { db } = scriptedDb([
      {
        match: "request_kind = 'daily' AND status = 'active'",
        rows: [
          {
            pattern_key: KEY,
            sport: 'swimming',
            blocks: JSON.stringify(RECOMMENDATION),
            kb_version: computeKbVersion(SYSTEM_PROMPT),
          },
        ],
      },
    ]);
    const hit = await findServableDailyPattern(
      { patternKey: KEY, systemPrompt: SYSTEM_PROMPT },
      db,
    );
    expect(hit).not.toBeNull();
    expect(hit?.recommendation).toEqual(RECOMMENDATION);
    expect(hit?.sport).toBe('swimming');
  });

  it('kb desfasado → null y el patrón vuelve a candidate (§3.4)', async () => {
    const { db, queries } = scriptedDb([
      {
        match: "request_kind = 'daily' AND status = 'active'",
        rows: [
          {
            pattern_key: KEY,
            sport: 'swimming',
            blocks: JSON.stringify(RECOMMENDATION),
            kb_version: 'kb-viejo',
          },
        ],
      },
    ]);
    const hit = await findServableDailyPattern(
      { patternKey: KEY, systemPrompt: SYSTEM_PROMPT },
      db,
    );
    expect(hit).toBeNull();
    expect(queries.some((q) => q.text.includes("status = 'candidate'"))).toBe(true);
  });

  it('payload corrupto (kb vigente) → null y el patrón se retira', async () => {
    const { computeKbVersion } = await import(
      '../../../../siku-service/app/api/siku/_lib/pattern-cache'
    );
    const { db, queries } = scriptedDb([
      {
        match: "request_kind = 'daily' AND status = 'active'",
        rows: [
          {
            pattern_key: KEY,
            sport: 'swimming',
            blocks: JSON.stringify({ mensaje: 'shape inválido' }),
            kb_version: computeKbVersion(SYSTEM_PROMPT),
          },
        ],
      },
    ]);
    const hit = await findServableDailyPattern(
      { patternKey: KEY, systemPrompt: SYSTEM_PROMPT },
      db,
    );
    expect(hit).toBeNull();
    expect(queries.some((q) => q.text.includes("status = 'retired'"))).toBe(true);
  });

  it('sin BD → null (camino LLM intacto)', async () => {
    const hit = await findServableDailyPattern(
      { patternKey: KEY, systemPrompt: SYSTEM_PROMPT },
      null,
    );
    expect(hit).toBeNull();
  });
});

describe('persistCachedDailyTurn', () => {
  it('turno 0 tokens con marca pattern-cache/cached + ledger cache_hits + hit_count', async () => {
    const { db, queries } = scriptedDb([]);
    await persistCachedDailyTurn(
      {
        userId: 'user-1',
        turnId: '11111111-1111-4111-8111-111111111111',
        day: '2026-07-03',
        signature: 'dsig1|sport:swimming',
        hit: {
          patternKey: 'k'.repeat(64),
          kbVersion: 'kb1',
          sport: 'swimming',
          recommendation: RECOMMENDATION,
        },
      },
      db,
    );

    expect(queries).toHaveLength(3);
    const [turn, ledger, hits] = queries as [
      { text: string; values: unknown[] },
      { text: string; values: unknown[] },
      { text: string; values: unknown[] },
    ];
    expect(turn.text).toContain('INSERT INTO siku_turns');
    expect(turn.text).toContain("'daily_recommender','daily'");
    expect(turn.values).toContain('pattern-cache');
    expect(turn.values).toContain('cached');
    expect(turn.values).toContain('dsig1|sport:swimming');
    expect(ledger.text).toContain('cache_hits = usage_ledger.cache_hits + 1');
    expect(hits.text).toContain('hit_count = hit_count + 1');
  });
});

describe('evaluatePatternFeedback — ramal daily (F5)', () => {
  const TURN_ROW = {
    model: 'claude-haiku-4-5-20251001',
    request_kind: 'daily',
    sport: 'swimming',
    pattern_key: 'k'.repeat(64),
    context_bucket: 'dsig1|sport:swimming',
    output_blocks: JSON.stringify(RECOMMENDATION),
    validator_errors: 0,
    validator_warnings: 0,
    kb_version: 'kb1',
  };

  function feedback(kind: FeedbackEvent['kind'], rating?: 1 | -1): FeedbackEvent {
    return {
      turn_id: '22222222-2222-4222-8222-222222222222',
      surface: 'daily_recommender',
      kind,
      rating,
      client_ts: '2026-07-03T10:00:00.000Z',
    } as FeedbackEvent;
  }

  it('rating +1 sobre turno daily orgánico → alta de candidato daily + evaluación de promoción', async () => {
    const { db, queries } = scriptedDb([
      { match: 'FROM siku_turns WHERE id', rows: [TURN_ROW] },
      // maybePromote lee el patrón (recién upserteado, sigue candidate):
      {
        match: 'SELECT status, sport, blocks, request_kind FROM pattern_cache',
        rows: [
          {
            status: 'candidate',
            sport: 'swimming',
            blocks: JSON.stringify(RECOMMENDATION),
            request_kind: 'daily',
          },
        ],
      },
    ]);
    await evaluatePatternFeedback('user-1', feedback('rating', 1), db);

    const upsert = queries.find((q) => q.text.includes('INSERT INTO pattern_cache'));
    expect(upsert).toBeDefined();
    expect(upsert?.text).toContain("'daily'");
    expect(upsert?.values).toContain(RECOMMENDATION.message); // notation_preview = message
    // La promoción evalúa accepts contando también rating +1 (S2 no tiene botón accept):
    const accepts = queries.find((q) => q.text.includes('ORDER BY fe.created_at ASC'));
    expect(accepts?.text).toContain("fe.kind = 'rating' AND fe.rating = 1");
  });

  it('accepted (CTA aplicada) también da de alta candidato daily', async () => {
    const { db, queries } = scriptedDb([{ match: 'FROM siku_turns WHERE id', rows: [TURN_ROW] }]);
    await evaluatePatternFeedback('user-1', feedback('accepted'), db);
    expect(queries.some((q) => q.text.includes('INSERT INTO pattern_cache'))).toBe(true);
  });

  it('rating -1 NO da de alta candidato (solo señal negativa)', async () => {
    const { db, queries } = scriptedDb([{ match: 'FROM siku_turns WHERE id', rows: [TURN_ROW] }]);
    await evaluatePatternFeedback('user-1', feedback('rating', -1), db);
    expect(queries.some((q) => q.text.includes('INSERT INTO pattern_cache'))).toBe(false);
  });

  it('recomendación corrupta en el turno → no hay candidato', async () => {
    const { db, queries } = scriptedDb([
      {
        match: 'FROM siku_turns WHERE id',
        rows: [{ ...TURN_ROW, output_blocks: JSON.stringify({ basura: true }) }],
      },
    ]);
    await evaluatePatternFeedback('user-1', feedback('rating', 1), db);
    expect(queries.some((q) => q.text.includes('INSERT INTO pattern_cache'))).toBe(false);
  });
});
