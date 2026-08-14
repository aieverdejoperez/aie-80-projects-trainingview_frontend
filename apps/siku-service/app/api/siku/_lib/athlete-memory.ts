// Memoria por atleta F4 (SIKU_LEARNING_SPEC.md §4) — qué SIKU aprende de cada usuario,
// cómo entra al prompt y los derechos RGPD de lectura/borrado.
//
// ⚠️ GATE DPIA (D5 ABIERTA, §4.3): TODO el aprendizaje y la inyección al prompt viven
// detrás de la env `SIKU_ATHLETE_MEMORY_ENABLED` (default OFF — opt-in explícito con
// 'true'). Con el gate APAGADO: no se aprende nada y no se inyecta nada al prompt.
// EXCEPCIÓN deliberada: leer (GET) y borrar (DELETE) la memoria propia funciona
// SIEMPRE — el derecho RGPD de acceso/supresión no depende de que la captura esté
// activa. NO encender en prod hasta que la DPIA (§12.2 del SIKU_SPEC) esté aprobada.
//
// Contratos de esta capa (mismos que persistence.ts / pattern-cache.ts):
// - Las funciones del camino caliente (learnFromFeedback, loadMemoryBlockForPrompt)
//   NUNCA lanzan: fallo → log + no-op / null. Las de los endpoints GET/DELETE sí
//   propagan errores de BD (el route los mapea a 503 — mentir en un borrado RGPD no
//   es aceptable).
// - Sin SIKU_DATABASE_URL (getPool() === null) todo degrada: aprender/inyectar es
//   no-op, GET devuelve memoria vacía y DELETE responde ok (no hay nada almacenado).
// - Pool inyectable con default getPool(): los tests pasan un fake de pg.
//
// [Desviación documentada vs §4.1 "job nocturno + extractor T1 (haiku)", ver §8 F4]:
// el extractor es DETERMINISTA y corre como hook fire-and-forget sobre
// persistFeedback (mismo patrón que la promoción F3 — sin cron ni timers globales).
// Deriva facts SOLO de los campos estructurados del edit_diff (material/zone/volume),
// jamás de texto libre — ni PII de terceros ni prosa sin acotar pueden entrar. El
// extractor LLM (haiku, output forzado a schema) se enchufará en este mismo punto
// cuando la DPIA cierre y haya ANTHROPIC_API_KEY operativa.

import { buildMemoryBlock } from '@tv/siku/prompt';
import {
  type AthleteMemoryFacts,
  AthleteMemoryFactsSchema,
  type FeedbackEvent,
  V6ExerciseNodeSchema,
  emptyAthleteMemoryFacts,
} from '@tv/siku/schemas';
import { getPool } from './db';

// ─── Gate DPIA (D5) ─────────────────────────────────────────────────────────

/** Default OFF: solo el literal 'true' enciende la captura + inyección (D5 abierta). */
export function isAthleteMemoryEnabled(): boolean {
  return process.env.SIKU_ATHLETE_MEMORY_ENABLED === 'true';
}

// ─── Acceso a BD inyectable (pg mockeable en tests) ─────────────────────────

/** Subconjunto estructural de pg.Pool que usa esta capa (idéntico a PatternDb). */
export interface MemoryDb {
  query(
    queryText: string,
    values?: unknown[],
  ): Promise<{ rows: Array<Record<string, unknown>>; rowCount: number | null }>;
}

/** §4.3 retención: facts sin refuerzo en 12 meses se purgan al siguiente refresco. */
const RETENTION_DAYS = 365;

function logIgnored(scope: string, err: unknown): void {
  console.error(
    `[siku] athlete-memory: ${scope} falló (ignorado — la memoria nunca rompe el flujo):`,
    err instanceof Error ? err.message : err,
  );
}

function toIsoOrNull(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const date = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function parseFacts(raw: unknown): AthleteMemoryFacts {
  const value = typeof raw === 'string' ? safeJsonParse(raw) : raw;
  const parsed = AthleteMemoryFactsSchema.safeParse(value);
  if (parsed.success) return parsed.data;
  // Fila legacy con `{}` (DEFAULT del DDL) o payload corrupto: se trata como vacía —
  // el shape estricto es el contrato, nada fuera de él entra al prompt.
  return emptyAthleteMemoryFacts();
}

function safeJsonParse(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

// ─── Lectura (GET — derecho RGPD, funciona con gate apagado) ────────────────

export interface AthleteMemoryRead {
  facts: AthleteMemoryFacts;
  consentAt: string | null;
  updatedAt: string | null;
}

/**
 * Lo que SIKU sabe de este usuario, legible (§4.3 transparencia). Sin BD configurada
 * no hay nada almacenado → memoria vacía. Errores de BD SÍ se propagan (el route
 * responde 503 — un GET RGPD no debe fingir "no sé nada" ante un fallo).
 */
export async function readAthleteMemory(
  userId: string,
  pool: MemoryDb | null = getPool(),
): Promise<AthleteMemoryRead> {
  if (!pool)
    return {
      facts: emptyAthleteMemoryFacts(),
      consentAt: null,
      updatedAt: null,
    };

  const result = await pool.query(
    'SELECT facts, consent_at, updated_at FROM athlete_memory WHERE user_id = $1',
    [userId],
  );
  const row = result.rows[0];
  if (!row)
    return {
      facts: emptyAthleteMemoryFacts(),
      consentAt: null,
      updatedAt: null,
    };
  return {
    facts: parseFacts(row.facts),
    consentAt: toIsoOrNull(row.consent_at),
    updatedAt: toIsoOrNull(row.updated_at),
  };
}

// ─── Borrado (DELETE — derecho RGPD, funciona con gate apagado) ─────────────

/**
 * Borrado TOTAL inmediato (§4.3): elimina la fila entera (facts + consentimiento).
 * Errores de BD se propagan — jamás responder "borrado" sin haberlo hecho.
 */
export async function deleteAthleteMemory(
  userId: string,
  pool: MemoryDb | null = getPool(),
): Promise<void> {
  if (!pool) return; // sin BD no hay nada almacenado — el borrado es trivialmente cierto.
  await pool.query('DELETE FROM athlete_memory WHERE user_id = $1', [userId]);
}

// ─── Inyección al prompt (§4.2 — SOLO con gate encendido y consentimiento) ──

/**
 * Bloque de memoria para el system prompt del userId AUTENTICADO. Devuelve null (y el
 * prompt no cambia un byte) si: gate DPIA apagado, sin BD, sin fila, sin
 * consent_at, ningún fact supera seen>=3, o cualquier error (best-effort: la memoria
 * jamás rompe el stream). El presupuesto <=300 tokens y el truncado por prioridad
 * viven en buildMemoryBlock (@tv/siku/prompt).
 */
export async function loadMemoryBlockForPrompt(
  userId: string,
  pool: MemoryDb | null = getPool(),
  now: Date = new Date(),
): Promise<string | null> {
  if (!isAthleteMemoryEnabled() || !pool) return null;
  try {
    const result = await pool.query(
      'SELECT facts, consent_at FROM athlete_memory WHERE user_id = $1',
      [userId],
    );
    const row = result.rows[0];
    // Sin consentimiento explícito no se inyecta nada (defensa en profundidad: sin
    // consentimiento tampoco debería existir la fila, §4.3).
    if (!row || row.consent_at === null || row.consent_at === undefined) return null;
    return buildMemoryBlock(parseFacts(row.facts), now);
  } catch (err) {
    logIgnored('loadMemoryBlockForPrompt', err);
    return null;
  }
}

// ─── Extractor determinista de facts (§4.1) ─────────────────────────────────

export interface FactCandidate {
  category: 'preferences' | 'equipment' | 'load_response';
  fact: string;
}

/** Corta un valor estructurado (material, estilo) a token corto y seguro. */
function shortToken(value: string): string {
  return value.trim().slice(0, 40);
}

function materialsOf(node: { material?: ReadonlyArray<string> }): string[] {
  return (node.material ?? []).map(shortToken).filter((m) => m.length > 0);
}

function zoneNumber(zone: string | undefined): number | null {
  const match = zone?.match(/^z(\d)$/i);
  return match ? Number(match[1]) : null;
}

function volumeNumber(volume: string | undefined): number | null {
  const match = volume?.match(/^(\d+(?:\.\d+)?)/);
  return match ? Number(match[1]) : null;
}

/**
 * Deriva candidatos a fact de UN evento de feedback, solo de campos estructurados del
 * edit_diff (before/after re-validados con V6ExerciseNodeSchema — lo que no parsea se
 * ignora). Deduplicado dentro del evento: una sesión editada suma como máximo 1 al
 * `seen` de cada fact (el umbral seen>=3 significa "3 sesiones distintas", no "3
 * nodos de la misma sesión"). `restrictions` NUNCA sale de aquí — solo declaración
 * explícita del usuario (§4.1), y esa superficie de captura llega con la UI de
 * consentimiento.
 */
export function extractFactCandidates(event: FeedbackEvent): FactCandidate[] {
  if (event.kind !== 'accepted_with_edits' || !event.edit_diff) return [];

  const seen = new Set<string>();
  const candidates: FactCandidate[] = [];
  const push = (category: FactCandidate['category'], fact: string) => {
    const key = `${category}|${fact}`;
    if (seen.has(key)) return;
    seen.add(key);
    candidates.push({ category, fact });
  };

  for (const diff of event.edit_diff) {
    const before = V6ExerciseNodeSchema.safeParse(diff.before);
    const after = V6ExerciseNodeSchema.safeParse(diff.after);

    if (diff.action === 'removed' && before.success) {
      // Nodo eliminado por el usuario: el material que llevaba es señal de "no lo usa".
      for (const material of materialsOf(before.data)) {
        push('equipment', `no usa: ${material}`);
      }
      continue;
    }

    if (diff.action !== 'modified' || !before.success || !after.success) continue;

    const beforeMaterials = new Set(materialsOf(before.data));
    const afterMaterials = new Set(materialsOf(after.data));
    for (const material of beforeMaterials) {
      if (!afterMaterials.has(material)) push('equipment', `no usa: ${material}`);
    }
    for (const material of afterMaterials) {
      if (!beforeMaterials.has(material)) {
        push('preferences', `prefiere incluir material: ${material}`);
      }
    }

    const beforeZone = zoneNumber(before.data.zone);
    const afterZone = zoneNumber(after.data.zone);
    if (beforeZone !== null && afterZone !== null && afterZone < beforeZone) {
      push('load_response', 'suele rebajar la intensidad propuesta');
    }
    if (beforeZone !== null && afterZone !== null && afterZone > beforeZone) {
      push('load_response', 'suele subir la intensidad propuesta');
    }

    const beforeVolume = volumeNumber(before.data.volume);
    const afterVolume = volumeNumber(after.data.volume);
    if (beforeVolume !== null && afterVolume !== null && afterVolume < beforeVolume) {
      push('load_response', 'suele recortar el volumen propuesto');
    }
  }

  return candidates;
}

// ─── Merge + retención + topes (§4.1/§4.3) ──────────────────────────────────

const MAX_ENTRIES = {
  preferences: 15,
  equipment: 20,
  load_response: 10,
} as const;

function withinRetention(lastSeenIso: string, now: Date): boolean {
  return now.getTime() - Date.parse(lastSeenIso) <= RETENTION_DAYS * 86_400_000;
}

/**
 * Aplica candidatos sobre los facts existentes: seen++ (o alta con seen=1), refresco
 * de last_seen/confidence, purga de retención de 12 meses (§4.3, oportunista en cada
 * refresco — mismo patrón que el decay F3) y topes por categoría (al desbordar cae la
 * entrada con menos seen; a igualdad, la más antigua). Pura y exportada para tests.
 */
export function mergeFactCandidates(
  facts: AthleteMemoryFacts,
  candidates: FactCandidate[],
  now: Date,
): AthleteMemoryFacts {
  const nowIso = now.toISOString();
  // Copias superficiales: la función no muta `facts` (pura de verdad, no solo de nombre).
  const merged: AthleteMemoryFacts = {
    preferences: facts.preferences
      .filter((p) => withinRetention(p.last_seen, now))
      .map((p) => ({ ...p })),
    equipment: facts.equipment
      .filter((e) => withinRetention(e.last_seen, now))
      .map((e) => ({ ...e })),
    load_response: facts.load_response
      .filter((l) => withinRetention(l.last_seen, now))
      .map((l) => ({ ...l })),
    // Las restricciones declaradas no caducan solas: solo el usuario las borra
    // (DELETE total hoy; edición granular llegará con la UI de Ajustes).
    restrictions: facts.restrictions.map((r) => ({ ...r })),
  };

  for (const candidate of candidates) {
    if (candidate.category === 'preferences') {
      const existing = merged.preferences.find((p) => p.fact === candidate.fact);
      if (existing) {
        existing.seen += 1;
        existing.last_seen = nowIso;
        existing.confidence = Math.min(1, existing.seen / 5);
      } else {
        merged.preferences.push({
          fact: candidate.fact,
          seen: 1,
          confidence: 0.2,
          last_seen: nowIso,
        });
      }
    } else {
      const list = merged[candidate.category];
      const existing = list.find((entry) => entry.fact === candidate.fact);
      if (existing) {
        existing.seen += 1;
        existing.last_seen = nowIso;
      } else {
        // `equipment` acota fact a 60 chars (schema); los templates del extractor ya
        // caben, pero recortamos defensivamente por si el token crece.
        list.push({
          fact: candidate.fact.slice(0, 60),
          seen: 1,
          last_seen: nowIso,
        });
      }
    }
  }

  const bySignal = <T extends { seen: number; last_seen: string }>(a: T, b: T) =>
    b.seen - a.seen || Date.parse(b.last_seen) - Date.parse(a.last_seen);
  merged.preferences = merged.preferences.sort(bySignal).slice(0, MAX_ENTRIES.preferences);
  merged.equipment = merged.equipment.sort(bySignal).slice(0, MAX_ENTRIES.equipment);
  merged.load_response = merged.load_response.sort(bySignal).slice(0, MAX_ENTRIES.load_response);

  return merged;
}

// ─── Hook de aprendizaje (fire-and-forget desde persistFeedback) ────────────

/**
 * Aprende del feedback recién insertado. NO-OP TOTAL si: gate DPIA apagado
 * (SIKU_ATHLETE_MEMORY_ENABLED != 'true' — ni una query), sin BD, el evento no
 * produce candidatos, o el usuario no tiene fila con consent_at (sin consentimiento
 * no se escribe NADA, §4.3 — la fila la creará la UI de consentimiento). Nunca lanza.
 */
export async function learnFromFeedback(
  userId: string,
  event: FeedbackEvent,
  pool: MemoryDb | null = getPool(),
  now: Date = new Date(),
): Promise<void> {
  if (!isAthleteMemoryEnabled() || !pool) return;
  try {
    const candidates = extractFactCandidates(event);
    if (candidates.length === 0) return;

    const result = await pool.query(
      'SELECT facts, consent_at FROM athlete_memory WHERE user_id = $1',
      [userId],
    );
    const row = result.rows[0];
    if (!row || row.consent_at === null || row.consent_at === undefined) return;

    const merged = mergeFactCandidates(parseFacts(row.facts), candidates, now);
    // El shape estricto es el contrato también a la salida: si el merge produjera
    // algo inválido, mejor no escribir que corromper la fila.
    const validated = AthleteMemoryFactsSchema.safeParse(merged);
    if (!validated.success) {
      logIgnored('learnFromFeedback (shape inválido tras merge)', validated.error.message);
      return;
    }

    await pool.query(
      `UPDATE athlete_memory SET facts = $2, updated_at = now()
        WHERE user_id = $1 AND consent_at IS NOT NULL`,
      [userId, JSON.stringify(validated.data)],
    );
  } catch (err) {
    logIgnored('learnFromFeedback', err);
  }
}
