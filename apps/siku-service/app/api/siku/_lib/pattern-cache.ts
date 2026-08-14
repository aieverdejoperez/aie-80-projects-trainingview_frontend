// Pattern Cache F3 (SIKU_LEARNING_SPEC.md §3) — servir sin LLM lo que la comunidad ya
// validó, con promoción anti-poisoning (§3.2), servido SSE (§3.3) y decay (§3.4).
//
// Contratos de esta capa (mismos que persistence.ts):
// - NUNCA lanza hacia el caller: todo fallo se loggea y degrada al camino LLM normal.
// - Sin SIKU_DATABASE_URL (getPool() === null) o con SIKU_PATTERN_CACHE=off, TODO es
//   no-op: cero caché, camino LLM intacto (kill switch §3.4).
// - Los umbrales de promoción (D4 abierta) son ENV VARS con los defaults del spec —
//   Carles puede ajustarlos sin tocar código (getPatternCacheConfig()).
//
// Las funciones reciben el pool como parámetro con default getPool(): los tests
// inyectan un fake (pg mockeado) y el código de producción no cambia.

import { createHash } from 'node:crypto';
import { contextBucket, embeddableRequest, normalizeRequest } from '@tv/siku/learning';
import {
  type DailyRecommendation,
  DailyRecommendationSchema,
  type FeedbackEvent,
  type SessionBlock,
  SessionBlockSchema,
  type SikuContext,
  type SikuMessage,
  SportSlugSchema,
} from '@tv/siku/schemas';
import { renderNotationPreview, validateSessionBlocks } from '@tv/siku/tools';
import type { SSEEvent } from '@tv/siku/types';
import { z } from 'zod';
import { getPool } from './db';
import {
  embedRequest,
  getSemanticThreshold,
  isSemanticCacheEnabled,
  toVectorLiteral,
} from './embeddings';

/** Firma inyectable del embebedor (los tests pasan un fake determinista). */
export type EmbedFn = (text: string) => Promise<number[] | null>;

// ─── Marca de origen caché (§3.3) ──────────────────────────────────────────

export const PATTERN_CACHE_MODEL = 'pattern-cache';
export const PATTERN_CACHE_TIER = 'cached' as const;

/**
 * Texto del turno servido (el copy definitivo de la marca "patrón validado" en UI es
 * D4 — este texto de asistente es el interino y se ajusta con Carles sin migración).
 */
export const PATTERN_CACHE_TEXT =
  'He preparado una propuesta basada en un patrón ya validado por la comunidad de ' +
  'TrainingView. Revísala y aplícala si te encaja.';

// ─── Umbrales de promoción/decay (D4 — env-configurables, defaults del spec) ──

export interface PatternCacheConfig {
  /** §3.2 criterio 1: usuarios DISTINTOS con accept (cada user cuenta UNA vez). */
  minDistinctUsers: number;
  /** §3.2 criterio 2: días entre el primer y el último accept cualificado. */
  minWindowDays: number;
  /** §3.2 criterio 3: antigüedad mínima (días) del usuario al emitir su accept. */
  minAccountAgeDays: number;
  /** §3.2 criterio 3: mínimo de turnos propios del usuario (proxy de actividad real). */
  minUserTurns: number;
  /** §3.2 criterio 5: (rejects + edits) / interacciones totales máximo. */
  maxNegativeRatio: number;
  /** §3.4: ratio de rejects post-servido que retira el patrón… */
  retireNegativeRatio: number;
  /** §3.4: …con al menos estas muestras post-servido. */
  retireMinSamples: number;
  /** §3.4: días sin hits tras los que un patrón activo se retira. */
  decayDays: number;
}

export const PATTERN_CACHE_DEFAULTS: PatternCacheConfig = {
  minDistinctUsers: 5,
  minWindowDays: 14,
  minAccountAgeDays: 14,
  minUserTurns: 3,
  maxNegativeRatio: 0.2,
  retireNegativeRatio: 0.25,
  retireMinSamples: 8,
  decayDays: 90,
};

function envNumber(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 ? value : fallback;
}

/** Lee los umbrales de env en cada invocación (baratísimo y ajustable sin redeploy de código). */
export function getPatternCacheConfig(): PatternCacheConfig {
  return {
    minDistinctUsers: envNumber(
      'SIKU_PATTERN_MIN_DISTINCT_USERS',
      PATTERN_CACHE_DEFAULTS.minDistinctUsers,
    ),
    minWindowDays: envNumber('SIKU_PATTERN_MIN_WINDOW_DAYS', PATTERN_CACHE_DEFAULTS.minWindowDays),
    minAccountAgeDays: envNumber(
      'SIKU_PATTERN_MIN_ACCOUNT_AGE_DAYS',
      PATTERN_CACHE_DEFAULTS.minAccountAgeDays,
    ),
    minUserTurns: envNumber('SIKU_PATTERN_MIN_USER_TURNS', PATTERN_CACHE_DEFAULTS.minUserTurns),
    maxNegativeRatio: envNumber(
      'SIKU_PATTERN_MAX_NEGATIVE_RATIO',
      PATTERN_CACHE_DEFAULTS.maxNegativeRatio,
    ),
    retireNegativeRatio: envNumber(
      'SIKU_PATTERN_RETIRE_NEGATIVE_RATIO',
      PATTERN_CACHE_DEFAULTS.retireNegativeRatio,
    ),
    retireMinSamples: envNumber(
      'SIKU_PATTERN_RETIRE_MIN_SAMPLES',
      PATTERN_CACHE_DEFAULTS.retireMinSamples,
    ),
    decayDays: envNumber('SIKU_PATTERN_DECAY_DAYS', PATTERN_CACHE_DEFAULTS.decayDays),
  };
}

/** Kill switch global (§3.4): `SIKU_PATTERN_CACHE=off` desactiva lookup, hook y decay. */
export function isPatternCacheEnabled(): boolean {
  return process.env.SIKU_PATTERN_CACHE !== 'off';
}

// ─── Clave de patrón (§3.1) + kb_version (§3.4) ────────────────────────────

function sha256Hex(input: string): string {
  return createHash('sha256').update(input, 'utf8').digest('hex');
}

/**
 * kb_version = hash del conocimiento vigente (KB + system prompt + validador van todos
 * embebidos en el system prompt renderizado). MISMA fórmula que persistence.persistTurn
 * — única fuente para que servido y estampado nunca deriven.
 */
export function computeKbVersion(systemPrompt: string): string {
  return sha256Hex(systemPrompt).slice(0, 16);
}

/**
 * pattern_key exacta de §3.1:
 * sha256('pk1' + '|' + sport + '|' + request_kind + '|' + normalize(raw) + '|' + bucket)
 */
export function buildPatternKey(
  sport: string,
  requestKind: string,
  rawRequest: string,
  bucket: string,
): string {
  return sha256Hex(`pk1|${sport}|${requestKind}|${normalizeRequest(rawRequest)}|${bucket}`);
}

/**
 * pattern_key de un turno S2 (F5): misma fórmula §3.1 con request_kind 'daily' — la
 * "petición" es la firma discreta del snapshot (dailyContextSignature) y el bucket es
 * la propia firma (el contexto de S2 ES la petición; no hay texto del usuario).
 */
export function buildDailyPatternKey(sport: string, signature: string): string {
  return buildPatternKey(sport, 'daily', signature, signature);
}

// ─── Acceso a BD inyectable (pg mockeable en tests) ────────────────────────

/** Subconjunto estructural de pg.Pool que usa esta capa. */
export interface PatternDb {
  query(
    queryText: string,
    values?: unknown[],
  ): Promise<{ rows: Array<Record<string, unknown>>; rowCount: number | null }>;
}

const BlocksSchema = z.array(SessionBlockSchema).min(1);

function parseBlocks(raw: unknown): SessionBlock[] | null {
  const value = typeof raw === 'string' ? safeJsonParse(raw) : raw;
  const parsed = BlocksSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

function safeJsonParse(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function toDate(value: unknown): Date {
  return value instanceof Date ? value : new Date(String(value));
}

function logIgnored(scope: string, err: unknown): void {
  console.error(
    `[siku] pattern-cache: ${scope} falló (ignorado — la caché nunca rompe el camino LLM):`,
    err instanceof Error ? err.message : err,
  );
}

// ─── Servido sin LLM (§3.3) ────────────────────────────────────────────────

/** Último (y único, en primer turno) mensaje user como texto plano. */
function firstTurnUserText(message: SikuMessage): string {
  if (typeof message.content === 'string') return message.content;
  return message.content
    .filter((block) => block.type === 'text')
    .map((block) => (block as { text: string }).text)
    .join('\n');
}

export interface ServablePattern {
  patternKey: string;
  kbVersion: string;
  sport: string;
  blocks: SessionBlock[];
  notationPreview: string;
  rawRequest: string;
  /** Cómo se encontró: 'exact' (hash) o 'semantic' (embedding) — para medir el lift. */
  matchKind: 'exact' | 'semantic';
}

export interface FindServablePatternArgs {
  surface: string;
  messages: SikuMessage[];
  context: SikuContext;
  systemPrompt: string;
}

/**
 * Cortocircuito de §3.3 — SOLO el caso que el spec define: `generate` de PRIMER turno
 * en S1 con pattern key exacta y patrón `active` cuyo kb_version coincide con el
 * vigente. Cualquier otra cosa (refine, hilo con historia, kb desfasado, error de BD,
 * kill switch, sin BD) devuelve null y el request sigue el camino LLM normal.
 */
export async function findServablePattern(
  args: FindServablePatternArgs,
  pool: PatternDb | null = getPool(),
  embed: EmbedFn = embedRequest,
): Promise<ServablePattern | null> {
  if (!pool || !isPatternCacheEnabled()) return null;
  if (args.surface !== 'session_generator') return null;
  // Primer turno = exactamente 1 mensaje y es del usuario. Un hilo con historia es
  // refine/QA conversacional — fuera del caso cacheable.
  const [first] = args.messages;
  if (args.messages.length !== 1 || !first || first.role !== 'user') return null;
  const rawRequest = firstTurnUserText(first);
  if (!rawRequest.trim()) return null;

  try {
    const bucket = contextBucket(args.context);
    const patternKey = buildPatternKey(args.context.sport, 'generate', rawRequest, bucket);
    const kbVersion = computeKbVersion(args.systemPrompt);

    // 1) Fast-path EXACTO (0 coste de embedding en hit exacto).
    const exact = await tryExactPattern(pool, patternKey, kbVersion, rawRequest);
    if (exact) return exact;

    // 2) Segundo intento SEMÁNTICO (gated SIKU_SEMANTIC_CACHE=on): solo si el exacto
    //    falló, así el embedding solo se calcula cuando de todas formas ibas al LLM.
    if (!isSemanticCacheEnabled()) return null;
    return await findSemanticPattern(
      pool,
      { sport: args.context.sport, bucket, kbVersion, rawRequest },
      embed,
    );
  } catch (err) {
    logIgnored('findServablePattern', err);
    return null;
  }
}

/** Cortocircuito exacto §3.3 (fast-path). Efectos: demote por kb / retire por payload. */
async function tryExactPattern(
  pool: PatternDb,
  patternKey: string,
  kbVersion: string,
  rawRequest: string,
): Promise<ServablePattern | null> {
  const result = await pool.query(
    `SELECT pattern_key, sport, blocks, notation_preview, kb_version
       FROM pattern_cache
      WHERE pattern_key = $1 AND status = 'active'`,
    [patternKey],
  );
  const row = result.rows[0];
  if (!row) return null;

  // §3.4 invalidación por versionado de conocimiento: kb distinto → el patrón vuelve a
  // candidate (revalidación, no borrado) y este request va al LLM.
  if (String(row.kb_version) !== kbVersion) {
    await pool.query(
      `UPDATE pattern_cache
          SET status = 'candidate', promoted_at = NULL, updated_at = now()
        WHERE pattern_key = $1`,
      [patternKey],
    );
    return null;
  }

  const blocks = parseBlocks(row.blocks);
  if (!blocks) {
    // Payload corrupto/irreparable: retirarlo para no reintentarlo en cada request.
    await pool.query(
      `UPDATE pattern_cache SET status = 'retired', updated_at = now() WHERE pattern_key = $1`,
      [patternKey],
    );
    return null;
  }

  return {
    patternKey,
    kbVersion,
    sport: String(row.sport),
    blocks,
    notationPreview: String(row.notation_preview),
    rawRequest,
    matchKind: 'exact',
  };
}

/**
 * Segundo intento por SIMILITUD (caché semántica — SIKU_SELF_IMPROVEMENT_STRATEGY.md).
 * Filtros DUROS por sport + context_bucket (el bucket YA incluye la banda de TSB/fatiga
 * → NUNCA cruza banda de fatiga) + kb_version vigente; fuzzy solo el texto. Guardarraíl
 * anti-falso-positivo: umbral de coseno conservador + re-validación VIGENTE de los blocks
 * (idéntica a la promoción §3.2 crit.4). Un falso positivo va al LLM, jamás sirve mal.
 * Fail-open: sin vector (embed null) → null → camino LLM.
 */
async function findSemanticPattern(
  pool: PatternDb,
  args: {
    sport: string;
    bucket: string;
    kbVersion: string;
    rawRequest: string;
  },
  embed: EmbedFn,
): Promise<ServablePattern | null> {
  const vector = await embed(embeddableRequest(args.rawRequest));
  if (!vector) return null;

  const result = await pool.query(
    `SELECT pattern_key, sport, blocks, notation_preview, kb_version,
            (embedding <=> $1::vector) AS distance
       FROM pattern_cache
      WHERE status = 'active' AND request_kind = 'generate'
        AND sport = $2 AND context_bucket = $3 AND kb_version = $4
        AND embedding IS NOT NULL
      ORDER BY embedding <=> $1::vector
      LIMIT 1`,
    [toVectorLiteral(vector), args.sport, args.bucket, args.kbVersion],
  );
  const row = result.rows[0];
  if (!row) return null;

  const distance = Number(row.distance);
  if (!Number.isFinite(distance)) return null;
  // pgvector `<=>` es distancia coseno ∈ [0,2]; similitud = 1 - distancia.
  if (1 - distance < getSemanticThreshold()) return null;

  const blocks = parseBlocks(row.blocks);
  if (!blocks) return null;
  const sport = SportSlugSchema.safeParse(String(row.sport));
  if (!sport.success) return null;
  const { validations, is_compilable } = validateSessionBlocks(blocks, sport.data);
  if (!is_compilable || validations.length > 0) return null;

  return {
    patternKey: String(row.pattern_key),
    kbVersion: args.kbVersion,
    sport: String(row.sport),
    blocks,
    notationPreview: String(row.notation_preview),
    rawRequest: args.rawRequest,
    matchKind: 'semantic',
  };
}

/** Lo mínimo de SSEWriter que necesita la emisión — los tests pasan un colector. */
export interface PatternSseWriter {
  send(event: SSEEvent): void;
}

/**
 * Emite la MISMA secuencia SSE que un turno normal de generate (§3.3) sin tocar
 * Anthropic: text_done + metadata (marca de origen: model 'pattern-cache' / tier
 * 'cached', 0 tokens) ANTES de los eventos de tools (mismo orden por ronda que
 * agentic-loop.ts — el cliente ancla lastTurnId con el metadata previo a la propuesta),
 * luego `session.generate` sintético + tool_result, y `session.apply_blocks` como
 * tool_call + tool_frontend. Este último NO está en la lista literal de §3.3 pero SÍ
 * en "los mismos eventos que un turno normal": sin él el modal de diff no se abre, la
 * propuesta cacheada sería inaplicable y el feedback post-servido (§3.4) jamás
 * llegaría. Como todo turno que termina en frontend tool, no emite `done`.
 */
export function emitPatternCacheHit(
  writer: PatternSseWriter,
  hit: ServablePattern,
  turnId: string,
): void {
  writer.send({ type: 'text_done', text: PATTERN_CACHE_TEXT });
  writer.send({
    type: 'metadata',
    model: PATTERN_CACHE_MODEL,
    tier: PATTERN_CACHE_TIER,
    inputTokens: 0,
    outputTokens: 0,
    turnId,
  });

  const generateId = `cachegen_${turnId}`;
  const generateInput = { blocks: hit.blocks, sport: hit.sport };
  writer.send({
    type: 'tool_call',
    id: generateId,
    name: 'session.generate',
    input: generateInput,
  });
  writer.send({
    type: 'tool_result',
    tool_call_id: generateId,
    // Mismo shape que handleSessionGenerate. warnings [] garantizado: la promoción
    // exige validador 0 errors / 0 warnings (§3.2 criterio 4).
    output: {
      blocks: hit.blocks,
      warnings: [],
      notation_preview: hit.notationPreview,
      is_compilable: true,
    },
    isError: false,
  });

  const applyId = `cacheapply_${turnId}`;
  const applyInput = { blocks: hit.blocks, requires_confirmation: true };
  writer.send({
    type: 'tool_call',
    id: applyId,
    name: 'session.apply_blocks',
    input: applyInput,
  });
  writer.send({
    type: 'tool_frontend',
    id: applyId,
    name: 'session.apply_blocks',
    input: applyInput,
  });
}

// ─── S2 comunitario (F5) — servido de recomendación diaria sin LLM ─────────
//
// Reutiliza la MISMA tabla pattern_cache que F3 discriminando por request_kind
// 'daily': la columna `blocks` (JSONB) guarda la DailyRecommendation y
// `notation_preview` su `message` (la preview humana de un patrón daily ES el
// mensaje). Sin migración: el DDL del spec §2.4 no se fragmenta.

export interface ServableDailyPattern {
  patternKey: string;
  kbVersion: string;
  sport: string;
  recommendation: DailyRecommendation;
}

export interface FindServableDailyPatternArgs {
  /** buildDailyPatternKey(sport, dailyContextSignature(snapshot)). */
  patternKey: string;
  /** System prompt S2 vigente (buildDailySystemPrompt) — invalidación §3.4. */
  systemPrompt: string;
}

/**
 * Cortocircuito F5 de /daily: patrón daily `active` con la misma firma de contexto y
 * kb_version vigente → la recomendación validada por la comunidad se sirve a coste 0
 * (incluso sin ANTHROPIC_API_KEY, igual que el shortcut F3 de /stream). Cualquier
 * miss/error/kill-switch devuelve null y el request sigue el camino LLM normal.
 */
export async function findServableDailyPattern(
  args: FindServableDailyPatternArgs,
  pool: PatternDb | null = getPool(),
): Promise<ServableDailyPattern | null> {
  if (!pool || !isPatternCacheEnabled()) return null;

  try {
    const kbVersion = computeKbVersion(args.systemPrompt);
    const result = await pool.query(
      `SELECT pattern_key, sport, blocks, kb_version
         FROM pattern_cache
        WHERE pattern_key = $1 AND request_kind = 'daily' AND status = 'active'`,
      [args.patternKey],
    );
    const row = result.rows[0];
    if (!row) return null;

    // §3.4: conocimiento nuevo → el patrón vuelve a candidate (revalidación).
    if (String(row.kb_version) !== kbVersion) {
      await pool.query(
        `UPDATE pattern_cache
            SET status = 'candidate', promoted_at = NULL, updated_at = now()
          WHERE pattern_key = $1`,
        [args.patternKey],
      );
      return null;
    }

    const recommendation = parseDailyRecommendation(row.blocks);
    if (!recommendation) {
      await pool.query(
        `UPDATE pattern_cache SET status = 'retired', updated_at = now() WHERE pattern_key = $1`,
        [args.patternKey],
      );
      return null;
    }

    return {
      patternKey: args.patternKey,
      kbVersion,
      sport: String(row.sport),
      recommendation,
    };
  } catch (err) {
    logIgnored('findServableDailyPattern', err);
    return null;
  }
}

function parseDailyRecommendation(raw: unknown): DailyRecommendation | null {
  const value = typeof raw === 'string' ? safeJsonParse(raw) : raw;
  const parsed = DailyRecommendationSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

export interface PersistCachedDailyTurnArgs {
  userId: string;
  turnId: string;
  /** YYYY-MM-DD UTC — mismo prompt_hash marcador que persistDailyTurn. */
  day: string;
  /** Firma de contexto (dailyContextSignature) — el context_bucket del turno. */
  signature: string;
  hit: ServableDailyPattern;
}

/**
 * Turno S2 servido de patrón comunitario: fila en siku_turns con 0 tokens y marca de
 * origen (model 'pattern-cache', tier 'cached'), ledger cache_hits++ y hit_count del
 * patrón. Mismo contrato fire-and-forget que persistCachedTurn.
 */
export async function persistCachedDailyTurn(
  args: PersistCachedDailyTurnArgs,
  pool: PatternDb | null = getPool(),
): Promise<void> {
  if (!pool) return;
  try {
    await pool.query(
      `INSERT INTO siku_turns
         (id, user_id, surface, request_kind, tier, model, escalated, prompt_hash,
          context_bucket, raw_request, output_blocks, validator_errors,
          validator_warnings, input_tokens, output_tokens, latency_ms, tool_calls,
          kb_version, sport, pattern_key)
       VALUES ($1,$2,'daily_recommender','daily',$3,$4,FALSE,$5,$6,NULL,$7,0,0,0,0,0,$8,$9,$10,$11)
       ON CONFLICT (id) DO NOTHING`,
      [
        args.turnId,
        args.userId,
        PATTERN_CACHE_TIER,
        PATTERN_CACHE_MODEL,
        sha256Hex(`daily:${args.day}`),
        args.signature,
        JSON.stringify(args.hit.recommendation),
        JSON.stringify([{ name: 'daily.recommend', ts: new Date().toISOString() }]),
        args.hit.kbVersion,
        args.hit.sport,
        args.hit.patternKey,
      ],
    );

    await pool.query(
      `INSERT INTO usage_ledger (user_id, day, model, input_tokens, output_tokens, turns, cache_hits)
       VALUES ($1, CURRENT_DATE, $2, 0, 0, 1, 1)
       ON CONFLICT (user_id, day, model) DO UPDATE SET
         turns      = usage_ledger.turns + 1,
         cache_hits = usage_ledger.cache_hits + 1`,
      [args.userId, PATTERN_CACHE_MODEL],
    );

    await pool.query(
      `UPDATE pattern_cache
          SET hit_count = hit_count + 1, updated_at = now()
        WHERE pattern_key = $1`,
      [args.hit.patternKey],
    );
  } catch (err) {
    logIgnored('persistCachedDailyTurn', err);
  }
}

export interface PersistCachedTurnArgs {
  userId: string;
  surface: string;
  context: SikuContext;
  hit: ServablePattern;
  turnId: string;
}

/**
 * Persistencia del turno servido (§3.3): fila en siku_turns con COSTE 0 TOKENS y marca
 * de origen (model 'pattern-cache', tier 'cached'), usage_ledger con cache_hits++, y
 * hit_count/updated_at del patrón (updated_at alimenta el decay temporal §3.4).
 * Best-effort: fire-and-forget, jamás bloquea ni rompe el stream.
 */
export async function persistCachedTurn(
  args: PersistCachedTurnArgs,
  pool: PatternDb | null = getPool(),
): Promise<void> {
  if (!pool) return;
  const { userId, surface, context, hit, turnId } = args;
  try {
    const now = new Date().toISOString();
    await pool.query(
      `INSERT INTO siku_turns
         (id, user_id, surface, request_kind, tier, model, escalated, prompt_hash,
          context_bucket, raw_request, output_blocks, validator_errors,
          validator_warnings, input_tokens, output_tokens, latency_ms, tool_calls,
          kb_version, sport, pattern_key, match_kind)
       VALUES ($1,$2,$3,'generate',$4,$5,FALSE,$6,$7,$8,$9,0,0,0,0,0,$10,$11,$12,$13,$14)
       ON CONFLICT (id) DO NOTHING`,
      [
        turnId,
        userId,
        surface,
        PATTERN_CACHE_TIER,
        PATTERN_CACHE_MODEL,
        sha256Hex(normalizeRequest(hit.rawRequest)),
        contextBucket(context),
        hit.rawRequest,
        JSON.stringify(hit.blocks),
        JSON.stringify([
          { name: 'session.generate', ts: now },
          { name: 'session.apply_blocks', ts: now },
        ]),
        hit.kbVersion,
        context.sport,
        hit.patternKey,
        hit.matchKind,
      ],
    );

    await pool.query(
      `INSERT INTO usage_ledger (user_id, day, model, input_tokens, output_tokens, turns, cache_hits)
       VALUES ($1, CURRENT_DATE, $2, 0, 0, 1, 1)
       ON CONFLICT (user_id, day, model) DO UPDATE SET
         turns      = usage_ledger.turns + 1,
         cache_hits = usage_ledger.cache_hits + 1`,
      [userId, PATTERN_CACHE_MODEL],
    );

    await pool.query(
      `UPDATE pattern_cache
          SET hit_count = hit_count + 1, updated_at = now()
        WHERE pattern_key = $1`,
      [hit.patternKey],
    );
  } catch (err) {
    logIgnored('persistCachedTurn', err);
  }
}

// ─── Promoción anti-poisoning (§3.2) + decay (§3.4) — hook de feedback ─────
//
// [Desviación deliberada vs §3.2 "cron Railway diario"]: la evaluación corre como
// función invocable enganchada a persistFeedback (fire-and-forget), sin timers
// globales ni cron externo — el momento natural de evaluar un candidato es cuando
// llega feedback nuevo, y el decay temporal se barre oportunísticamente aquí mismo.

interface PatternTurnRow {
  model: string;
  requestKind: string;
  sport: string | null;
  patternKey: string | null;
  contextBucket: string;
  outputBlocks: unknown;
  validatorErrors: number;
  validatorWarnings: number;
  kbVersion: string;
  /** Texto crudo del usuario (para embeber el patrón al crearlo candidato). null en turnos daily/cache. */
  rawRequest: string | null;
}

async function fetchTurn(pool: PatternDb, turnId: string): Promise<PatternTurnRow | null> {
  const result = await pool.query(
    `SELECT model, request_kind, sport, pattern_key, context_bucket, output_blocks,
            validator_errors, validator_warnings, kb_version, raw_request
       FROM siku_turns WHERE id = $1`,
    [turnId],
  );
  const row = result.rows[0];
  if (!row) return null;
  return {
    model: String(row.model),
    requestKind: String(row.request_kind),
    sport: row.sport === null || row.sport === undefined ? null : String(row.sport),
    patternKey:
      row.pattern_key === null || row.pattern_key === undefined ? null : String(row.pattern_key),
    contextBucket: String(row.context_bucket),
    outputBlocks: row.output_blocks,
    validatorErrors: Number(row.validator_errors),
    validatorWarnings: Number(row.validator_warnings),
    kbVersion: String(row.kb_version),
    rawRequest:
      row.raw_request === null || row.raw_request === undefined ? null : String(row.raw_request),
  };
}

/**
 * Feedback sobre un turno SERVIDO desde caché (§3.4): actualiza los contadores
 * post-servido y retira el patrón si el ratio de rechazo supera el umbral con
 * suficientes muestras. `accepted_with_edits`/`regenerated` no cuentan en ninguno de
 * los dos lados (señal parcial); `rating` cuenta según su signo.
 */
async function recordPostServeFeedback(
  pool: PatternDb,
  config: PatternCacheConfig,
  patternKey: string,
  event: FeedbackEvent,
): Promise<void> {
  const positive = event.kind === 'accepted' || (event.kind === 'rating' && event.rating === 1);
  const negative = event.kind === 'rejected' || (event.kind === 'rating' && event.rating === -1);
  if (!positive && !negative) return;

  const result = await pool.query(
    `UPDATE pattern_cache
        SET post_serve_accepts = post_serve_accepts + $2,
            post_serve_rejects = post_serve_rejects + $3
      WHERE pattern_key = $1
      RETURNING post_serve_accepts, post_serve_rejects, status`,
    [patternKey, positive ? 1 : 0, negative ? 1 : 0],
  );
  const row = result.rows[0];
  if (!row || String(row.status) !== 'active') return;

  const accepts = Number(row.post_serve_accepts);
  const rejects = Number(row.post_serve_rejects);
  const samples = accepts + rejects;
  if (samples >= config.retireMinSamples && rejects / samples > config.retireNegativeRatio) {
    await pool.query(
      `UPDATE pattern_cache SET status = 'retired', updated_at = now() WHERE pattern_key = $1`,
      [patternKey],
    );
  }
}

/**
 * Alta/refresco del candidato a partir de un turno 'generate' orgánico aceptado.
 * Requisitos duros (§3.2 criterio 4, parte objetiva): el turno cerró con validador
 * 0 errors / 0 warnings Y los blocks re-pasan validateSessionBlocks limpio HOY.
 * ON CONFLICT: si el candidato ya existe con kb_version viejo, se refresca con la
 * salida más reciente (un patrón validado contra metodología nueva pisa al desfasado);
 * un patrón ya `active` o `retired` no se toca desde aquí.
 */
async function upsertCandidate(
  pool: PatternDb,
  turn: PatternTurnRow,
  sourceTurnId: string,
): Promise<boolean> {
  if (!turn.patternKey || !turn.sport) return false;
  if (turn.validatorErrors !== 0 || turn.validatorWarnings !== 0) return false;

  const blocks = parseBlocks(turn.outputBlocks);
  if (!blocks) return false;
  const sport = SportSlugSchema.safeParse(turn.sport);
  if (!sport.success) return false;

  const { validations, is_compilable } = validateSessionBlocks(blocks, sport.data);
  if (!is_compilable || validations.length > 0) return false;

  await pool.query(
    `INSERT INTO pattern_cache
       (pattern_key, sport, request_kind, context_bucket, blocks, notation_preview,
        source_turn_id, status, kb_version, first_accept_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,'candidate',$8, now())
     ON CONFLICT (pattern_key) DO UPDATE SET
       blocks = EXCLUDED.blocks,
       notation_preview = EXCLUDED.notation_preview,
       source_turn_id = EXCLUDED.source_turn_id,
       kb_version = EXCLUDED.kb_version,
       updated_at = now()
     WHERE pattern_cache.status = 'candidate'
       AND pattern_cache.kb_version <> EXCLUDED.kb_version`,
    [
      turn.patternKey,
      turn.sport,
      turn.requestKind,
      turn.contextBucket,
      JSON.stringify(blocks),
      renderNotationPreview(blocks),
      sourceTurnId,
      turn.kbVersion,
    ],
  );
  await ingestPatternEmbedding(pool, turn.patternKey, turn.rawRequest);
  return true;
}

/**
 * Rellena el `embedding` del patrón (caché semántica) al crearse candidato: SOLO si el
 * gate está on, hay texto crudo, y el patrón aún no tiene vector (no re-embebe en cada
 * accept). Fail-open y aislado: un fallo de embedding jamás bloquea la promoción.
 */
async function ingestPatternEmbedding(
  pool: PatternDb,
  patternKey: string,
  rawRequest: string | null,
): Promise<void> {
  if (!isSemanticCacheEnabled() || !rawRequest) return;
  try {
    const need = await pool.query(
      'SELECT 1 FROM pattern_cache WHERE pattern_key = $1 AND embedding IS NULL',
      [patternKey],
    );
    if (need.rows.length === 0) return;
    const vector = await embedRequest(embeddableRequest(rawRequest));
    if (!vector) return;
    await pool.query('UPDATE pattern_cache SET embedding = $2::vector WHERE pattern_key = $1', [
      patternKey,
      toVectorLiteral(vector),
    ]);
  } catch (err) {
    logIgnored('ingestPatternEmbedding', err);
  }
}

/**
 * Alta/refresco del candidato DAILY (F5) a partir de un turno S2 orgánico con feedback
 * positivo. Requisito duro (equivalente al criterio 4 de §3.2 para S2): la
 * recomendación guardada re-pasa HOY el Zod estricto (DailyRecommendationSchema) —
 * el gate de calidad objetivo de S2 (v1.11). notation_preview = message (la preview
 * humana de un patrón daily es su propio mensaje).
 */
async function upsertDailyCandidate(
  pool: PatternDb,
  turn: PatternTurnRow,
  sourceTurnId: string,
): Promise<boolean> {
  if (!turn.patternKey || !turn.sport) return false;

  const recommendation = parseDailyRecommendation(turn.outputBlocks);
  if (!recommendation) return false;

  await pool.query(
    `INSERT INTO pattern_cache
       (pattern_key, sport, request_kind, context_bucket, blocks, notation_preview,
        source_turn_id, status, kb_version, first_accept_at)
     VALUES ($1,$2,'daily',$3,$4,$5,$6,'candidate',$7, now())
     ON CONFLICT (pattern_key) DO UPDATE SET
       blocks = EXCLUDED.blocks,
       notation_preview = EXCLUDED.notation_preview,
       source_turn_id = EXCLUDED.source_turn_id,
       kb_version = EXCLUDED.kb_version,
       updated_at = now()
     WHERE pattern_cache.status = 'candidate'
       AND pattern_cache.kb_version <> EXCLUDED.kb_version`,
    [
      turn.patternKey,
      turn.sport,
      turn.contextBucket,
      JSON.stringify(recommendation),
      recommendation.message,
      sourceTurnId,
      turn.kbVersion,
    ],
  );
  return true;
}

/**
 * Evalúa TODOS los criterios de promoción de §3.2 para un candidato. La agregación
 * anti-poisoning (usuarios distintos una sola vez, cualificación por antigüedad y
 * actividad, ventana temporal) se computa en TS sobre los eventos crudos para que el
 * criterio sea unit-testeable sin Postgres.
 *
 * [F5] Los patrones 'daily' comparten TODOS los criterios anti-poisoning; difieren en
 * (a) qué cuenta como accept orgánico — S2 no tiene botón "aplicar propuesta" en chat:
 * cuentan `accepted` (CTA aplicada) y `rating +1` (pulgar del widget) — y (b) el
 * criterio 4 de calidad: Zod estricto de la recomendación en vez del validador de
 * bloques. Los de 'generate' mantienen la semántica F3 EXACTA (solo kind 'accepted').
 */
async function maybePromote(
  pool: PatternDb,
  config: PatternCacheConfig,
  patternKey: string,
): Promise<void> {
  const patternResult = await pool.query(
    'SELECT status, sport, blocks, request_kind FROM pattern_cache WHERE pattern_key = $1',
    [patternKey],
  );
  const pattern = patternResult.rows[0];
  if (!pattern || String(pattern.status) !== 'candidate') return;
  const isDaily = String(pattern.request_kind) === 'daily';

  // Accepts ORGÁNICOS (los post-servido no re-promocionan nada: el patrón ya sirvió).
  const positiveKindsSql = isDaily
    ? `(fe.kind = 'accepted' OR (fe.kind = 'rating' AND fe.rating = 1))`
    : `fe.kind = 'accepted'`;
  const acceptsResult = await pool.query(
    `SELECT fe.user_id, fe.created_at
       FROM feedback_events fe
       JOIN siku_turns t ON t.id = fe.turn_id
      WHERE t.pattern_key = $1 AND ${positiveKindsSql} AND t.model <> $2
      ORDER BY fe.created_at ASC`,
    [patternKey, PATTERN_CACHE_MODEL],
  );

  // Criterio 1 (anti-poisoning): cada user_id cuenta UNA sola vez — su PRIMER accept.
  // Repetir 10 veces la misma cuenta no suma (vector clásico de manipulación).
  const firstAcceptByUser = new Map<string, Date>();
  for (const row of acceptsResult.rows) {
    const userId = String(row.user_id);
    if (!firstAcceptByUser.has(userId)) firstAcceptByUser.set(userId, toDate(row.created_at));
  }
  if (firstAcceptByUser.size === 0) return;

  // Criterio 3 (señal no manipulable, aproximado en dominio SIKU — ver desviaciones
  // F3 en SIKU_LEARNING_SPEC §8): antigüedad = días desde el PRIMER turno del usuario
  // hasta su accept, y actividad mínima en turnos propios. Una granja de cuentas
  // recién creadas no puntúa.
  const userIds = [...firstAcceptByUser.keys()];
  const statsResult = await pool.query(
    `SELECT user_id, MIN(created_at) AS first_turn_at, COUNT(*)::int AS turn_count
       FROM siku_turns
      WHERE user_id = ANY($1)
      GROUP BY user_id`,
    [userIds],
  );
  const statsByUser = new Map(
    statsResult.rows.map((row) => [
      String(row.user_id),
      {
        firstTurnAt: toDate(row.first_turn_at),
        turnCount: Number(row.turn_count),
      },
    ]),
  );

  const dayMs = 86_400_000;
  const qualifiedAccepts: Date[] = [];
  for (const [userId, acceptedAt] of firstAcceptByUser) {
    const stats = statsByUser.get(userId);
    if (!stats) continue;
    const accountAgeDays = (acceptedAt.getTime() - stats.firstTurnAt.getTime()) / dayMs;
    if (accountAgeDays < config.minAccountAgeDays) continue;
    if (stats.turnCount < config.minUserTurns) continue;
    qualifiedAccepts.push(acceptedAt);
  }

  const firstAccept = qualifiedAccepts.length
    ? new Date(Math.min(...qualifiedAccepts.map((d) => d.getTime())))
    : null;

  // Bookkeeping SIEMPRE (dashboard §3.5) aunque no promocione todavía. No toca
  // updated_at: eso es del decay por hits.
  await pool.query(
    `UPDATE pattern_cache
        SET distinct_accepting_users = $2,
            first_accept_at = COALESCE(first_accept_at, $3)
      WHERE pattern_key = $1`,
    [patternKey, qualifiedAccepts.length, firstAccept],
  );

  // Criterio 1: N usuarios distintos cualificados.
  if (qualifiedAccepts.length < config.minDistinctUsers) return;

  // Criterio 2: ventana temporal entre primer y último accept cualificado.
  const times = qualifiedAccepts.map((d) => d.getTime());
  if (Math.max(...times) - Math.min(...times) < config.minWindowDays * dayMs) return;

  // Criterio 5: sin señal negativa dominante sobre TODAS las interacciones del patrón.
  // [F5] Para daily, un rating -1 (pulgar abajo del widget) también es señal negativa.
  const kindsResult = await pool.query(
    `SELECT fe.kind, fe.rating, COUNT(*)::int AS n
       FROM feedback_events fe
       JOIN siku_turns t ON t.id = fe.turn_id
      WHERE t.pattern_key = $1
      GROUP BY fe.kind, fe.rating`,
    [patternKey],
  );
  let total = 0;
  let negativeCount = 0;
  for (const row of kindsResult.rows) {
    const n = Number(row.n);
    total += n;
    const negativeRating = isDaily && row.kind === 'rating' && Number(row.rating) === -1;
    if (row.kind === 'rejected' || row.kind === 'accepted_with_edits' || negativeRating) {
      negativeCount += n;
    }
  }
  if (total > 0 && negativeCount / total > config.maxNegativeRatio) return;

  // Criterio 4 (calidad objetiva): re-validación VIGENTE en el momento de activar —
  // blocks por el validador (S1) o recomendación por Zod estricto (S2/F5). (La pata
  // LLM-judge del eval harness NO corre inline — desviación documentada en §8 F3.)
  if (isDaily) {
    if (!parseDailyRecommendation(pattern.blocks)) return;
  } else {
    const blocks = parseBlocks(pattern.blocks);
    const sport = SportSlugSchema.safeParse(pattern.sport);
    if (!blocks || !sport.success) return;
    const { validations, is_compilable } = validateSessionBlocks(blocks, sport.data);
    if (!is_compilable || validations.length > 0) return;
  }

  await pool.query(
    `UPDATE pattern_cache
        SET status = 'active', promoted_at = now(),
            distinct_accepting_users = $2, updated_at = now()
      WHERE pattern_key = $1 AND status = 'candidate'`,
    [patternKey, qualifiedAccepts.length],
  );
}

/** Decay temporal §3.4: activo sin hits (updated_at) en `decayDays` días → retired. */
async function sweepExpiredPatterns(pool: PatternDb, config: PatternCacheConfig): Promise<void> {
  await pool.query(
    `UPDATE pattern_cache
        SET status = 'retired', updated_at = now()
      WHERE status = 'active'
        AND updated_at < now() - make_interval(days => $1)`,
    [config.decayDays],
  );
}

/**
 * Hook de F3 sobre persistFeedback (fire-and-forget): con cada feedback nuevo
 * (a) turnos servidos → contadores post-servido + retiro §3.4;
 * (b) accepts orgánicos de generate → alta de candidato + evaluación de promoción §3.2;
 * (c) barrido oportunista del decay temporal.
 * NUNCA lanza; sin BD o con el kill switch es no-op.
 */
export async function evaluatePatternFeedback(
  // El ownership del turn_id ya lo verificó persistFeedback (anti-spoofing §2.3); el
  // userId se mantiene en la firma del hook por trazabilidad futura.
  _userId: string,
  event: FeedbackEvent,
  pool: PatternDb | null = getPool(),
  config: PatternCacheConfig = getPatternCacheConfig(),
): Promise<void> {
  if (!pool || !isPatternCacheEnabled()) return;
  try {
    const turn = await fetchTurn(pool, event.turn_id);
    if (!turn || !turn.patternKey) return;

    if (turn.model === PATTERN_CACHE_MODEL) {
      await recordPostServeFeedback(pool, config, turn.patternKey, event);
      return;
    }

    if (event.kind === 'accepted' && turn.requestKind === 'generate') {
      const isCandidate = await upsertCandidate(pool, turn, event.turn_id);
      if (isCandidate) await maybePromote(pool, config, turn.patternKey);
    }

    // [F5] S2 comunitario: un turno daily orgánico con señal positiva (CTA aplicada o
    // pulgar arriba del widget) alimenta el candidato de su firma de contexto.
    const dailyPositive =
      turn.requestKind === 'daily' &&
      (event.kind === 'accepted' || (event.kind === 'rating' && event.rating === 1));
    if (dailyPositive) {
      const isCandidate = await upsertDailyCandidate(pool, turn, event.turn_id);
      if (isCandidate) await maybePromote(pool, config, turn.patternKey);
    }

    await sweepExpiredPatterns(pool, config);
  } catch (err) {
    logIgnored('evaluatePatternFeedback', err);
  }
}
