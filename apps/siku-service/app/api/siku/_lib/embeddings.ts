// Cliente de EMBEDDINGS para la caché semántica (SIKU_SELF_IMPROVEMENT_STRATEGY.md —
// palanca #1). Mismo SDK `openai` y misma OPENAI_API_KEY que _lib/open-model.ts; por
// defecto `text-embedding-3-small` (1536d, ~$0.02/1M — despreciable). Objetivo futuro:
// embedding local self-host en N2 (misma soberanía que el modelo propio) vía
// SIKU_EMBEDDING_BASE_URL.
//
// CONTRATO FAIL-OPEN (igual que toda la capa de caché): si SIKU_SEMANTIC_CACHE != 'on',
// falta OPENAI_API_KEY, o la llamada falla → devuelve null y el flujo cae al camino LLM
// normal. JAMÁS lanza ni rompe /stream. Con la env OFF (default) no se instancia cliente
// ni se hace una sola llamada de red: el comportamiento es byte-idéntico al de hoy.

import OpenAI from 'openai';

const DEFAULT_EMBEDDING_MODEL = 'text-embedding-3-small';
const DEFAULT_THRESHOLD = 0.92;

/** Gate maestro: la caché semántica solo actúa con `SIKU_SEMANTIC_CACHE=on`. */
export function isSemanticCacheEnabled(): boolean {
  return process.env.SIKU_SEMANTIC_CACHE === 'on';
}

/** Umbral de similitud coseno para servir (conservador — falso positivo = servir mal). */
export function getSemanticThreshold(): number {
  const raw = process.env.SIKU_SEMANTIC_CACHE_THRESHOLD;
  if (raw === undefined || raw === '') return DEFAULT_THRESHOLD;
  const value = Number(raw);
  return Number.isFinite(value) && value > 0 && value <= 1 ? value : DEFAULT_THRESHOLD;
}

let client: OpenAI | null | undefined;

function getClient(): OpenAI | null {
  if (client !== undefined) return client;
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    client = null;
    return client;
  }
  const baseURL = process.env.SIKU_EMBEDDING_BASE_URL || undefined;
  client = new OpenAI({ apiKey, baseURL });
  return client;
}

// Dedup en memoria por texto: dentro de un proceso, la misma query no se re-embebe.
// Cota dura para no crecer sin límite (se vacía al llegar al tope — LRU sería overkill).
const inMemo = new Map<string, number[]>();
const MAX_MEMO = 500;

/**
 * Embebe `text`. Devuelve el vector o null (fail-open). El caller lo pasa al SQL como
 * literal `'[..]'::vector` (ver toVectorLiteral) — pgvector no requiere lib JS.
 */
export async function embedRequest(text: string): Promise<number[] | null> {
  if (!isSemanticCacheEnabled()) return null;
  const key = text.trim();
  if (!key) return null;
  const memo = inMemo.get(key);
  if (memo) return memo;

  const openai = getClient();
  if (!openai) return null;

  try {
    const model = process.env.SIKU_EMBEDDING_MODEL || DEFAULT_EMBEDDING_MODEL;
    const res = await openai.embeddings.create({ model, input: key });
    const vector = res.data[0]?.embedding;
    if (!Array.isArray(vector) || vector.length === 0) return null;
    if (inMemo.size >= MAX_MEMO) inMemo.clear();
    inMemo.set(key, vector);
    return vector;
  } catch (err) {
    console.error(
      '[siku] embeddings: fallo (ignorado — fail-open al camino LLM):',
      err instanceof Error ? err.message : err,
    );
    return null;
  }
}

/** Serializa un vector al literal pgvector `'[0.1,0.2,…]'`. */
export function toVectorLiteral(vector: number[]): string {
  return `[${vector.join(',')}]`;
}

/** Solo tests: resetea cliente memoizado + caché en memoria. */
export function __resetEmbeddingsForTests(): void {
  client = undefined;
  inMemo.clear();
}
