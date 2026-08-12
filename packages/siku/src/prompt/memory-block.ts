// Bloque de memoria por atleta para el system prompt (SIKU_LEARNING_SPEC.md §4.2 —
// F4). Función PURA (sin pg, sin env): siku-service lee `athlete_memory.facts` de su
// Postgres y llama a buildMemoryBlock; el resultado entra como `memoryBlock` en
// buildSystemPrompt SOLO para el userId autenticado del request.
//
// Reglas duras (§4.1/§4.2):
// - Umbral seen >= 3 (MEMORY_MIN_SEEN): una edición aislada no es una preferencia.
//   Excepción: `restrictions` (declaradas explícitamente por el usuario) entran
//   siempre — son la señal de seguridad, no una inferencia.
// - Presupuesto <= 300 tokens (MEMORY_BLOCK_MAX_TOKENS), truncado por PRIORIDAD:
//   restricciones (seguridad) → preferencias por confidence·recencia → material →
//   respuesta a la carga. Lo que no cabe se cae por el final.

import type {
  AthleteMemoryFacts,
  MemoryPreference,
} from '../schemas/athlete-memory.schema';

/** §4.1: un fact solo entra al prompt con seen >= 3. */
export const MEMORY_MIN_SEEN = 3;

/** §4.2: presupuesto máximo del bloque en tokens (estimados). */
export const MEMORY_BLOCK_MAX_TOKENS = 300;

export const MEMORY_BLOCK_HEADER = '## Lo que SIKU sabe de este atleta (aprendido de su uso)';

/**
 * Estimación conservadora de tokens (~3.5 chars/token en castellano con notación
 * deportiva). Heurística deliberada: el presupuesto de §4.2 es un tope de diseño, no
 * una factura exacta — redondear al alza garantiza no pasarse.
 */
export function estimateTokenCount(text: string): number {
  return Math.ceil(text.length / 3.5);
}

/** Peso confidence·recencia (§4.2) para ordenar preferencias antes de truncar. */
function preferencePriority(pref: MemoryPreference, now: Date): number {
  const daysSince = Math.max(0, (now.getTime() - Date.parse(pref.last_seen)) / 86_400_000);
  const recency = 1 / (1 + daysSince / 30); // 1.0 hoy → 0.5 a 30 días → 0.25 a 90 días
  return pref.confidence * recency;
}

function isoDay(iso: string): string {
  return iso.slice(0, 10);
}

/**
 * Renderiza el bloque de §4.2 o null si ningún fact supera el umbral (en cuyo caso el
 * system prompt no cambia ni un byte). Determinista para un `now` dado.
 */
export function buildMemoryBlock(facts: AthleteMemoryFacts, now: Date = new Date()): string | null {
  // Orden de prioridad (el truncado corta SIEMPRE por el final):
  const lines: string[] = [];

  // 1. Restricciones declaradas — seguridad, nunca se infieren y nunca se filtran por seen.
  for (const restriction of facts.restrictions) {
    lines.push(
      `- Declaró: ${restriction.fact} (${isoDay(restriction.declared_at)}) — evitar sobrecarga específica.`,
    );
  }

  // 2. Preferencias con seen >= 3, ordenadas por confidence·recencia.
  const preferences = facts.preferences
    .filter((p) => p.seen >= MEMORY_MIN_SEEN)
    .sort((a, b) => preferencePriority(b, now) - preferencePriority(a, now));
  for (const pref of preferences) {
    lines.push(`- ${pref.fact} (visto ${pref.seen} veces)`);
  }

  // 3. Material/equipamiento con seen >= 3.
  for (const item of facts.equipment.filter((e) => e.seen >= MEMORY_MIN_SEEN)) {
    lines.push(`- ${item.fact}`);
  }

  // 4. Respuesta a la carga con seen >= 3.
  for (const item of facts.load_response.filter((l) => l.seen >= MEMORY_MIN_SEEN)) {
    lines.push(`- ${item.fact} (visto ${item.seen} veces)`);
  }

  if (lines.length === 0) return null;

  // Truncado por presupuesto: se acumulan líneas en orden de prioridad hasta agotar
  // los 300 tokens estimados (el header cuenta).
  let block = MEMORY_BLOCK_HEADER;
  for (const line of lines) {
    const candidate = `${block}\n${line}`;
    if (estimateTokenCount(candidate) > MEMORY_BLOCK_MAX_TOKENS) break;
    block = candidate;
  }

  // Si ni una sola línea cupo (facts patológicamente largos), mejor nada que un
  // header vacío.
  return block === MEMORY_BLOCK_HEADER ? null : block;
}
