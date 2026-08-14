// Repositorio de persistencia de siku-service (SIKU_LEARNING_SPEC.md §2.4 — F1):
// siku_turns (telemetría + audit trail §12.3 del SIKU_SPEC), usage_ledger (§11.1) y
// feedback_events (§2.3 del LEARNING_SPEC).
//
// Contrato de TODAS las funciones públicas: NUNCA lanzan y NUNCA bloquean la respuesta
// al usuario — los callers las invocan fire-and-forget (`void persistX(...)`). Sin
// SIKU_DATABASE_URL (getPool() === null) son no-ops con log claro (patrón §11.1).

import { createHash } from 'node:crypto';
import { contextBucket, normalizeRequest } from '@tv/siku/learning';
import type { FeedbackEvent, SikuContext, SikuMessage } from '@tv/siku/schemas';
import type { SikuTurnSummary } from '@tv/siku/types';
import { learnFromFeedback } from './athlete-memory';
import { getPool } from './db';
import { buildPatternKey, computeKbVersion, evaluatePatternFeedback } from './pattern-cache';

export function sha256Hex(input: string): string {
  return createHash('sha256').update(input, 'utf8').digest('hex');
}

/** Último mensaje user del historial (la "petición" del turno) como texto plano. */
function lastUserText(messages: SikuMessage[]): string {
  for (let i = messages.length - 1; i >= 0; i--) {
    const msg = messages[i];
    if (msg?.role !== 'user') continue;
    if (typeof msg.content === 'string') return msg.content;
    return msg.content
      .filter((block) => block.type === 'text')
      .map((block) => (block as { text: string }).text)
      .join('\n');
  }
  return '';
}

export interface PersistTurnInput {
  userId: string;
  surface: string;
  context: SikuContext;
  messages: SikuMessage[];
  /** System prompt completo (KB incluido) — su hash es el kb_version de §3.4. */
  systemPrompt: string;
  summary: SikuTurnSummary;
  conversationId?: string;
}

/**
 * Inserta la fila de siku_turns + UPSERT incremental de usage_ledger tras cada turno.
 * Best-effort: cualquier fallo se loggea y se traga (jamás afecta al stream).
 */
export async function persistTurn(input: PersistTurnInput): Promise<void> {
  const pool = getPool();
  if (!pool) return; // no-op — getPool() ya loggeó el motivo una vez.

  const { userId, surface, context, messages, systemPrompt, summary, conversationId } = input;
  try {
    const rawRequest = lastUserText(messages);
    const promptHash = sha256Hex(normalizeRequest(rawRequest));
    // kb_version = hash del conocimiento vigente (KB + system prompt + validador van
    // todos embebidos en el system prompt renderizado) — invalidación §3.4. Fórmula
    // única compartida con el servido de F3 (pattern-cache.computeKbVersion).
    const kbVersion = computeKbVersion(systemPrompt);
    // [F3, §3.1/§3.2] pattern_key estampada en cada turno 'generate': es lo que
    // permite agregar accepts de usuarios distintos POR PATRÓN en la promoción.
    const patternKey =
      summary.requestKind === 'generate'
        ? buildPatternKey(context.sport, 'generate', rawRequest, contextBucket(context))
        : null;

    if (conversationId) {
      let title = null;
      const raw = rawRequest.trim();
      if (raw.length > 0) {
        if (raw.length <= 40) title = raw;
        else {
          const substr = raw.substring(0, 40);
          const lastSpace = substr.lastIndexOf(' ');
          title = lastSpace > 0 ? substr.substring(0, lastSpace) + '...' : substr + '...';
        }
      }

      await pool.query(
        `INSERT INTO siku_conversations (id, user_id, surface, title, message_count)
				 VALUES ($1, $2, $3, $4, 1)
				 ON CONFLICT (id) DO UPDATE SET
				   updated_at = now(),
				   message_count = siku_conversations.message_count + 1,
				   title = COALESCE(siku_conversations.title, EXCLUDED.title)`,
        [conversationId, userId, surface, title],
      );
    }

    await pool.query(
      `INSERT INTO siku_turns
         (id, user_id, surface, request_kind, tier, model, escalated, prompt_hash,
          context_bucket, raw_request, output_blocks, validator_errors,
          validator_warnings, input_tokens, output_tokens, latency_ms, tool_calls,
          kb_version, sport, pattern_key, conversation_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21)
       ON CONFLICT (id) DO NOTHING`,
      [
        summary.turnId,
        userId,
        surface,
        summary.requestKind,
        // [F2, §6.1] tier = tier INICIAL de la política; escalated marca si Router v2
        // subió de tier a mitad de turno (la tasa de escalado es la salud de T1).
        summary.tier,
        summary.model,
        summary.escalated,
        promptHash,
        contextBucket(context),
        // [D2, Carles 2026-07-03] Se guarda TODO el dato crudo: es la materia prima
        // para analizar y mejorar el modelo (pattern cache F3, evals F2). La política
        // de retención/TTL se fijará con la DPIA (D5) — hasta entonces, sin recorte.
        rawRequest,
        summary.outputBlocks === null ? null : JSON.stringify(summary.outputBlocks),
        summary.validatorErrors,
        summary.validatorWarnings,
        summary.inputTokens,
        summary.outputTokens,
        summary.latencyMs,
        JSON.stringify(summary.toolCalls),
        kbVersion,
        context.sport,
        patternKey,
        conversationId || null,
      ],
    );

    await pool.query(
      `INSERT INTO usage_ledger (user_id, day, model, input_tokens, output_tokens, turns)
       VALUES ($1, CURRENT_DATE, $2, $3, $4, 1)
       ON CONFLICT (user_id, day, model) DO UPDATE SET
         input_tokens  = usage_ledger.input_tokens  + EXCLUDED.input_tokens,
         output_tokens = usage_ledger.output_tokens + EXCLUDED.output_tokens,
         turns         = usage_ledger.turns + 1`,
      [userId, summary.model, summary.inputTokens, summary.outputTokens],
    );
  } catch (err) {
    console.error(
      '[siku] persistTurn falló (ignorado — la persistencia nunca rompe el stream):',
      err instanceof Error ? err.message : err,
    );
  }
}

// ─── S2 Daily Recommender (SIKU_SPEC.md §4.2, Fase 3) ───────────────────────────────

export interface PersistDailyTurnInput {
  userId: string;
  /** UUID emitido como `turn_id` en la respuesta JSON (ancla de feedback F1). */
  turnId: string;
  /** YYYY-MM-DD UTC del día generado — determinismo per-day per-user (§4.2). */
  day: string;
  model: string;
  /** true si la fallback chain §5 escaló T1→T2 durante la generación. */
  escalated: boolean;
  inputTokens: number;
  outputTokens: number;
  latencyMs: number;
  /** System prompt de S2 — su hash es el kb_version (misma fórmula que /stream). */
  systemPrompt: string;
  /** Deporte principal del snapshot del atleta, si el proxy AppApi lo trajo. */
  sport: string | null;
  /** La recomendación emitida — se guarda entera (A5: todo el dato crudo). */
  recommendation: unknown;
  /** [F5] Firma discreta del snapshot (dailyContextSignature) → context_bucket. */
  contextSignature: string;
  /** [F5] buildDailyPatternKey(sport, firma) — agrega accepts POR PATRÓN comunitario. */
  patternKey: string | null;
}

/**
 * Telemetría del turno S2 → siku_turns (surface 'daily_recommender', request_kind
 * 'daily') + UPSERT de usage_ledger. Mismo contrato que persistTurn: NUNCA lanza,
 * fire-and-forget, no-op sin SIKU_DATABASE_URL.
 *
 * Diferencias deliberadas con un turno de /stream: no hay petición del usuario
 * (raw_request NULL, prompt_hash = hash del marcador del día); el context_bucket es
 * la FIRMA discreta del snapshot y la pattern_key sale de ella (S2 comunitario F5,
 * implementado 2026-07-03 — pattern-cache.buildDailyPatternKey).
 */
export async function persistDailyTurn(input: PersistDailyTurnInput): Promise<void> {
  const pool = getPool();
  if (!pool) return;

  try {
    await pool.query(
      `INSERT INTO siku_turns
         (id, user_id, surface, request_kind, tier, model, escalated, prompt_hash,
          context_bucket, raw_request, output_blocks, validator_errors,
          validator_warnings, input_tokens, output_tokens, latency_ms, tool_calls,
          kb_version, sport, pattern_key)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20)
       ON CONFLICT (id) DO NOTHING`,
      [
        input.turnId,
        input.userId,
        'daily_recommender',
        'daily',
        'T1', // tier INICIAL de la política (§5: S2 daily siempre T1); escalated marca el salto
        input.model,
        input.escalated,
        sha256Hex(`daily:${input.day}`),
        input.contextSignature,
        null, // sin petición del usuario — S2 es GET sin texto (§4.2)
        JSON.stringify(input.recommendation),
        0,
        0,
        input.inputTokens,
        input.outputTokens,
        input.latencyMs,
        JSON.stringify([{ name: 'daily.recommend', ts: new Date().toISOString() }]),
        computeKbVersion(input.systemPrompt),
        input.sport,
        input.patternKey,
      ],
    );

    await pool.query(
      `INSERT INTO usage_ledger (user_id, day, model, input_tokens, output_tokens, turns)
       VALUES ($1, CURRENT_DATE, $2, $3, $4, 1)
       ON CONFLICT (user_id, day, model) DO UPDATE SET
         input_tokens  = usage_ledger.input_tokens  + EXCLUDED.input_tokens,
         output_tokens = usage_ledger.output_tokens + EXCLUDED.output_tokens,
         turns         = usage_ledger.turns + 1`,
      [input.userId, input.model, input.inputTokens, input.outputTokens],
    );
  } catch (err) {
    console.error(
      '[siku] persistDailyTurn falló (ignorado — la persistencia nunca rompe la respuesta):',
      err instanceof Error ? err.message : err,
    );
  }
}

/**
 * Inserta un feedback_event verificando ANTES que el turn_id pertenece al userId del
 * token (anti-spoofing §2.3: un usuario no puede votar turnos ajenos — clave para el
 * anti-poisoning de §3.2). Best-effort: nunca lanza; el endpoint responde 202 siempre.
 */
export async function persistFeedback(userId: string, event: FeedbackEvent): Promise<void> {
  const pool = getPool();
  if (!pool) return; // no-op — sin BD el feedback se acepta (202) pero no se guarda.

  try {
    const owner = await pool.query('SELECT user_id FROM siku_turns WHERE id = $1', [event.turn_id]);
    if (owner.rowCount === 0) {
      console.warn(`[siku] feedback descartado — turn_id desconocido: ${event.turn_id}`);
      return;
    }
    if (owner.rows[0].user_id !== userId) {
      console.warn(
        `[siku] feedback descartado — turn_id ${event.turn_id} no pertenece al usuario ${userId} (anti-spoofing §2.3)`,
      );
      return;
    }

    // UNIQUE (turn_id, kind) → un voto por tipo y turno; repetir es no-op (anti-spam).
    const inserted = await pool.query(
      `INSERT INTO feedback_events (turn_id, user_id, kind, edit_diff, rating)
       VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (turn_id, kind) DO NOTHING
       RETURNING id`,
      [
        event.turn_id,
        userId,
        event.kind,
        event.edit_diff === undefined ? null : JSON.stringify(event.edit_diff),
        event.rating ?? null,
      ],
    );

    // [F3, SIKU_LEARNING_SPEC.md §3.2/§3.4] Hook del pattern cache: cada feedback
    // NUEVO (el ON CONFLICT no dispara — un voto repetido no re-cuenta) dispara la
    // evaluación de candidatos/promoción, los contadores post-servido y el barrido de
    // decay. Fire-and-forget: evaluatePatternFeedback nunca lanza y sin BD es no-op.
    if (inserted.rowCount === 1) {
      void evaluatePatternFeedback(userId, event);
      // [F4, SIKU_LEARNING_SPEC.md §4.1] Extractor de memoria por atleta, mismo patrón
      // fire-and-forget que el hook F3 (sin cron): NO-OP total salvo que el gate DPIA
      // (SIKU_ATHLETE_MEMORY_ENABLED) esté encendido Y el usuario tenga consent_at.
      void learnFromFeedback(userId, event);
    }
  } catch (err) {
    console.error(
      '[siku] persistFeedback falló (ignorado — el endpoint ya respondió 202):',
      err instanceof Error ? err.message : err,
    );
  }
}
