// Capa de LECTURA del panel admin — la primera del servicio (persistence.ts solo
// escribe). SQL directo sobre el Postgres propio; cada función recibe el pool
// (inyectable en tests, mismo patrón estructural que BudgetDb/MemoryDb).
//
// PII (§12.2/D2): `raw_request` (texto libre del usuario) SOLO sale en el detalle de
// un turno (getTurnDetail) — nunca en listados. El listado del panel es metadatos.

export interface AdminDb {
  query(
    queryText: string,
    values?: unknown[],
  ): Promise<{ rows: Array<Record<string, unknown>>; rowCount: number | null }>;
}

/** pg devuelve BIGINT/COUNT como string — normaliza a number para el JSON del panel. */
function num(value: unknown): number {
  const n = Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
}

function iso(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const date = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/** Modelo sintético de los turnos servidos de caché (mismo literal que token-budget). */
const CACHE_MODEL = 'pattern-cache';

// ─── Overview ────────────────────────────────────────────────────────────────

export interface OverviewToday {
  turns: number;
  input_tokens: number;
  output_tokens: number;
  cache_hits: number;
  active_users: number;
}

export async function getOverviewToday(pool: AdminDb): Promise<OverviewToday> {
  const result = await pool.query(
    `SELECT COALESCE(SUM(turns), 0)         AS turns,
            COALESCE(SUM(input_tokens), 0)  AS input_tokens,
            COALESCE(SUM(output_tokens), 0) AS output_tokens,
            COALESCE(SUM(cache_hits), 0)    AS cache_hits,
            COUNT(DISTINCT user_id)         AS active_users
       FROM usage_ledger
      WHERE day = CURRENT_DATE`,
  );
  const row = result.rows[0] ?? {};
  return {
    turns: num(row.turns),
    input_tokens: num(row.input_tokens),
    output_tokens: num(row.output_tokens),
    cache_hits: num(row.cache_hits),
    active_users: num(row.active_users),
  };
}

/** Output tokens LLM (excluye caché) gastados HOY por todos los usuarios. */
export async function getGlobalSpentToday(pool: AdminDb): Promise<number> {
  const result = await pool.query(
    `SELECT COALESCE(SUM(output_tokens), 0) AS spent
       FROM usage_ledger WHERE day = CURRENT_DATE AND model <> $1`,
    [CACHE_MODEL],
  );
  return num(result.rows[0]?.spent);
}

export interface PatternCounts {
  active: number;
  candidate: number;
  retired: number;
}

export async function getPatternCounts(pool: AdminDb): Promise<PatternCounts> {
  const result = await pool.query(
    'SELECT status, COUNT(*) AS count FROM pattern_cache GROUP BY status',
  );
  const counts: PatternCounts = { active: 0, candidate: 0, retired: 0 };
  for (const row of result.rows) {
    const status = String(row.status) as keyof PatternCounts;
    if (status in counts) counts[status] = num(row.count);
  }
  return counts;
}

export async function getMemoryAthleteCount(pool: AdminDb): Promise<number> {
  const result = await pool.query('SELECT COUNT(*) AS count FROM athlete_memory');
  return num(result.rows[0]?.count);
}

// ─── Uso ─────────────────────────────────────────────────────────────────────

export interface UsageDay {
  day: string;
  input_tokens: number;
  output_tokens: number;
  turns: number;
  cache_hits: number;
  models: Array<{ model: string; output_tokens: number }>;
}

export async function getUsageByDay(pool: AdminDb, days: number): Promise<UsageDay[]> {
  const result = await pool.query(
    `SELECT day, model,
            SUM(input_tokens)  AS input_tokens,
            SUM(output_tokens) AS output_tokens,
            SUM(turns)         AS turns,
            SUM(cache_hits)    AS cache_hits
       FROM usage_ledger
      WHERE day > CURRENT_DATE - make_interval(days => $1)
      GROUP BY day, model
      ORDER BY day DESC, model`,
    [days],
  );
  const byDay = new Map<string, UsageDay>();
  for (const row of result.rows) {
    const day = String(row.day instanceof Date ? row.day.toISOString().slice(0, 10) : row.day);
    const entry = byDay.get(day) ?? {
      day,
      input_tokens: 0,
      output_tokens: 0,
      turns: 0,
      cache_hits: 0,
      models: [],
    };
    entry.input_tokens += num(row.input_tokens);
    entry.output_tokens += num(row.output_tokens);
    entry.turns += num(row.turns);
    entry.cache_hits += num(row.cache_hits);
    entry.models.push({
      model: String(row.model),
      output_tokens: num(row.output_tokens),
    });
    byDay.set(day, entry);
  }
  return [...byDay.values()];
}

export interface UsageUser {
  user_id: string;
  input_tokens: number;
  output_tokens: number;
  turns: number;
  cache_hits: number;
}

export async function getTopUsers(
  pool: AdminDb,
  days: number,
  limit: number,
): Promise<UsageUser[]> {
  const result = await pool.query(
    `SELECT user_id,
            SUM(input_tokens)  AS input_tokens,
            SUM(output_tokens) AS output_tokens,
            SUM(turns)         AS turns,
            SUM(cache_hits)    AS cache_hits
       FROM usage_ledger
      WHERE day > CURRENT_DATE - make_interval(days => $1)
      GROUP BY user_id
      ORDER BY SUM(output_tokens) DESC
      LIMIT $2`,
    [days, limit],
  );
  return result.rows.map((row) => ({
    user_id: String(row.user_id),
    input_tokens: num(row.input_tokens),
    output_tokens: num(row.output_tokens),
    turns: num(row.turns),
    cache_hits: num(row.cache_hits),
  }));
}

// ─── Turnos ──────────────────────────────────────────────────────────────────

/** Columnas del LISTADO — deliberadamente SIN raw_request (PII solo en detalle). */
const TURN_LIST_COLUMNS = `id, user_id, surface, request_kind, tier, model, escalated,
       validator_errors, validator_warnings, input_tokens, output_tokens, latency_ms,
       sport, pattern_key, created_at`;

export interface TurnListItem {
  id: string;
  user_id: string;
  surface: string;
  request_kind: string;
  tier: string | null;
  model: string | null;
  escalated: boolean;
  validator_errors: number;
  validator_warnings: number;
  input_tokens: number;
  output_tokens: number;
  latency_ms: number;
  sport: string | null;
  pattern_key: string | null;
  created_at: string | null;
}

function mapTurnListItem(row: Record<string, unknown>): TurnListItem {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    surface: String(row.surface),
    request_kind: String(row.request_kind),
    tier: row.tier === null || row.tier === undefined ? null : String(row.tier),
    model: row.model === null || row.model === undefined ? null : String(row.model),
    escalated: row.escalated === true,
    validator_errors: num(row.validator_errors),
    validator_warnings: num(row.validator_warnings),
    input_tokens: num(row.input_tokens),
    output_tokens: num(row.output_tokens),
    latency_ms: num(row.latency_ms),
    sport: row.sport === null || row.sport === undefined ? null : String(row.sport),
    pattern_key:
      row.pattern_key === null || row.pattern_key === undefined ? null : String(row.pattern_key),
    created_at: iso(row.created_at),
  };
}

export interface TurnFilters {
  userId?: string;
  surface?: string;
  days: number;
  limit: number;
  offset: number;
}

export async function listTurns(
  pool: AdminDb,
  filters: TurnFilters,
): Promise<{ total: number; items: TurnListItem[] }> {
  const where: string[] = ['created_at > now() - make_interval(days => $1)'];
  const values: unknown[] = [filters.days];
  if (filters.userId) {
    values.push(filters.userId);
    where.push(`user_id = $${values.length}`);
  }
  if (filters.surface) {
    values.push(filters.surface);
    where.push(`surface = $${values.length}`);
  }
  const whereSql = where.join(' AND ');

  const countResult = await pool.query(
    `SELECT COUNT(*) AS total FROM siku_turns WHERE ${whereSql}`,
    values,
  );

  const listValues = [...values, filters.limit, filters.offset];
  const listResult = await pool.query(
    `SELECT ${TURN_LIST_COLUMNS}
       FROM siku_turns
      WHERE ${whereSql}
      ORDER BY created_at DESC
      LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
    listValues,
  );

  return {
    total: num(countResult.rows[0]?.total),
    items: listResult.rows.map(mapTurnListItem),
  };
}

export interface TurnDetail extends TurnListItem {
  raw_request: string | null;
  output_blocks: unknown;
  tool_calls: unknown;
  kb_version: string | null;
  prompt_hash: string | null;
  context_bucket: string | null;
  feedback: Array<{
    kind: string;
    rating: number | null;
    edit_diff: unknown;
    created_at: string | null;
  }>;
}

export async function getTurnDetail(pool: AdminDb, id: string): Promise<TurnDetail | null> {
  const result = await pool.query(
    `SELECT ${TURN_LIST_COLUMNS}, raw_request, output_blocks, tool_calls, kb_version,
            prompt_hash, context_bucket
       FROM siku_turns WHERE id = $1`,
    [id],
  );
  const row = result.rows[0];
  if (!row) return null;

  const feedbackResult = await pool.query(
    `SELECT kind, rating, edit_diff, created_at
       FROM feedback_events WHERE turn_id = $1 ORDER BY created_at`,
    [id],
  );

  return {
    ...mapTurnListItem(row),
    raw_request:
      row.raw_request === null || row.raw_request === undefined ? null : String(row.raw_request),
    output_blocks: row.output_blocks ?? null,
    tool_calls: row.tool_calls ?? null,
    kb_version:
      row.kb_version === null || row.kb_version === undefined ? null : String(row.kb_version),
    prompt_hash:
      row.prompt_hash === null || row.prompt_hash === undefined ? null : String(row.prompt_hash),
    context_bucket:
      row.context_bucket === null || row.context_bucket === undefined
        ? null
        : String(row.context_bucket),
    feedback: feedbackResult.rows.map((fe) => ({
      kind: String(fe.kind),
      rating: fe.rating === null || fe.rating === undefined ? null : num(fe.rating),
      edit_diff: fe.edit_diff ?? null,
      created_at: iso(fe.created_at),
    })),
  };
}

// ─── Feedback agregado ───────────────────────────────────────────────────────

export interface FeedbackWeekRow {
  week: string;
  surface: string;
  kind: string;
  count: number;
}

export async function getFeedbackWeekly(pool: AdminDb, weeks: number): Promise<FeedbackWeekRow[]> {
  const result = await pool.query(
    `SELECT week, surface, kind, count
       FROM siku_feedback_weekly
      WHERE week > CURRENT_DATE - make_interval(weeks => $1)
      ORDER BY week DESC, surface, kind`,
    [weeks],
  );
  return result.rows.map((row) => ({
    week: String(row.week instanceof Date ? row.week.toISOString().slice(0, 10) : row.week),
    surface: String(row.surface),
    kind: String(row.kind),
    count: num(row.count),
  }));
}

// ─── Pattern cache ───────────────────────────────────────────────────────────

export interface PatternRow {
  pattern_key: string;
  sport: string | null;
  request_kind: string | null;
  context_bucket: string | null;
  status: string;
  distinct_accepting_users: number;
  first_accept_at: string | null;
  promoted_at: string | null;
  hit_count: number;
  post_serve_accepts: number;
  post_serve_rejects: number;
  kb_version: string | null;
  notation_preview: string | null;
  updated_at: string | null;
}

export async function listPatterns(pool: AdminDb, status?: string): Promise<PatternRow[]> {
  const values: unknown[] = [];
  let whereSql = '';
  if (status) {
    values.push(status);
    whereSql = 'WHERE status = $1';
  }
  // Todas las columnas SALVO blocks: el IR completo no aporta al panel y pesa.
  const result = await pool.query(
    `SELECT pattern_key, sport, request_kind, context_bucket, status,
            distinct_accepting_users, first_accept_at, promoted_at, hit_count,
            post_serve_accepts, post_serve_rejects, kb_version, notation_preview, updated_at
       FROM pattern_cache ${whereSql}
      ORDER BY updated_at DESC
      LIMIT 500`,
    values,
  );
  return result.rows.map((row) => ({
    pattern_key: String(row.pattern_key),
    sport: row.sport === null || row.sport === undefined ? null : String(row.sport),
    request_kind:
      row.request_kind === null || row.request_kind === undefined ? null : String(row.request_kind),
    context_bucket:
      row.context_bucket === null || row.context_bucket === undefined
        ? null
        : String(row.context_bucket),
    status: String(row.status),
    distinct_accepting_users: num(row.distinct_accepting_users),
    first_accept_at: iso(row.first_accept_at),
    promoted_at: iso(row.promoted_at),
    hit_count: num(row.hit_count),
    post_serve_accepts: num(row.post_serve_accepts),
    post_serve_rejects: num(row.post_serve_rejects),
    kb_version:
      row.kb_version === null || row.kb_version === undefined ? null : String(row.kb_version),
    notation_preview:
      row.notation_preview === null || row.notation_preview === undefined
        ? null
        : String(row.notation_preview),
    updated_at: iso(row.updated_at),
  }));
}

export interface HitRateWeekRow {
  week: string;
  cache_hits: number;
  llm_generates: number;
  hit_rate: number | null;
}

export async function getHitRateWeekly(pool: AdminDb): Promise<HitRateWeekRow[]> {
  const result = await pool.query(
    'SELECT week, cache_hits, llm_generates, hit_rate FROM siku_pattern_hit_rate_weekly ORDER BY week DESC LIMIT 26',
  );
  return result.rows.map((row) => ({
    week: String(row.week instanceof Date ? row.week.toISOString().slice(0, 10) : row.week),
    cache_hits: num(row.cache_hits),
    llm_generates: num(row.llm_generates),
    hit_rate: row.hit_rate === null || row.hit_rate === undefined ? null : Number(row.hit_rate),
  }));
}

/** Retira un patrón (decisión humana del panel). false = pattern_key inexistente. */
export async function retirePattern(pool: AdminDb, patternKey: string): Promise<boolean> {
  const result = await pool.query(
    "UPDATE pattern_cache SET status = 'retired', updated_at = now() WHERE pattern_key = $1",
    [patternKey],
  );
  return (result.rowCount ?? 0) > 0;
}

// ─── Memoria por atleta ──────────────────────────────────────────────────────

export interface MemoryAthleteRow {
  user_id: string;
  consent_at: string | null;
  updated_at: string | null;
  fact_count: number;
}

export async function listMemoryAthletes(pool: AdminDb): Promise<MemoryAthleteRow[]> {
  // fact_count = suma de las 4 categorías del JSONB (facts es objeto, no array).
  const result = await pool.query(
    `SELECT user_id, consent_at, updated_at,
            COALESCE(jsonb_array_length(facts->'preferences'), 0)
          + COALESCE(jsonb_array_length(facts->'equipment'), 0)
          + COALESCE(jsonb_array_length(facts->'load_response'), 0)
          + COALESCE(jsonb_array_length(facts->'restrictions'), 0) AS fact_count
       FROM athlete_memory
      ORDER BY updated_at DESC NULLS LAST
      LIMIT 500`,
  );
  return result.rows.map((row) => ({
    user_id: String(row.user_id),
    consent_at: iso(row.consent_at),
    updated_at: iso(row.updated_at),
    fact_count: num(row.fact_count),
  }));
}
