// Normalización de la petición del usuario para prompt_hash / pattern_key
// (SIKU_LEARNING_SPEC.md §3.1 — F1 la usa para `siku_turns.prompt_hash`; F3 reutilizará
// exactamente la misma función para la clave del pattern cache).
//
// Funciones PURAS, sin dependencias de runtime (ni node:crypto ni fetch): el sha256 se
// aplica en apps/siku-service (node) sobre el string que devuelve normalizeRequest().
// La lista de stopwords está versionada (STOPWORDS_VERSION) porque cambiarla invalida
// la comparabilidad de hashes históricos.

import type { SikuContext } from '../schemas/siku-context.schema';

export const STOPWORDS_VERSION = 1;

// Lista CERRADA de cortesía/relleno — solo palabras que jamás cambian el significado
// deportivo de la petición. Ampliarla exige subir STOPWORDS_VERSION.
const COURTESY_STOPWORDS = new Set([
  'porfa',
  'porfavor',
  'quiero',
  'quisiera',
  'hazme',
  'dame',
  'ponme',
  'crea',
  'creame',
  'genera',
  'generame',
  'una',
  'un',
  'de',
  'la',
  'el',
  'los',
  'las',
  'sesion',
  'entrenamiento',
  'entreno',
  'por',
  'favor',
  'me',
  'gustaria',
  // Filler posicional sin carga semántica deportiva ("en Z3", "en piscina"). OJO:
  // 'con'/'sin' NO son stopwords — cambian el significado (con aletas ≠ sin aletas).
  'en',
]);

/** ¿El token es "ordinal" (series/cifras cuyo ORDEN importa: 8x50, z3, 200m, 30'')? */
function isOrdinalToken(token: string): boolean {
  return /\d/.test(token);
}

function stripAccents(text: string): string {
  // Elimina marcas combinantes (categoría Unicode M) tras descomponer con NFD.
  return text.normalize('NFD').replace(/\p{M}/gu, '');
}

/**
 * Canoniza notación deportiva (§3.1 paso 2):
 * - `8 x 50` / `8×50` → `8x50`
 * - `z 3` → `z3`
 * - unidades: `mts`/`mt` → `m`; `seg`/`segs`/`s` (tras cifra) → ``; `min`/`mins` → `'`
 */
function canonizeNotation(text: string): string {
  return (
    text
      // 8 x 50 | 8×50 | 8 × 50 → 8x50
      .replace(/(\d+)\s*[x×]\s*(\d+)/g, '$1x$2')
      // z 3 → z3
      .replace(/\bz\s+(\d)/g, 'z$1')
      // 400 mts / 400mt → 400m
      .replace(/(\d+)\s*mts?\b/g, '$1m')
      // 30 seg / 30segs / 30 s → 30
      .replace(/(\d+)\s*(?:segs?|s)\b/g, '$1')
      // 5 min / 5mins → 5'
      .replace(/(\d+)\s*mins?\b/g, "$1'")
  );
}

/**
 * Normaliza la petición cruda del usuario a su forma canónica hasheable
 * (SIKU_LEARNING_SPEC.md §3.1). Determinista y estable frente a variaciones de
 * cortesía, acentos, espaciado y orden de restricciones no ordinales.
 */
export function normalizeRequest(rawRequest: string): string {
  const base = canonizeNotation(stripAccents(rawRequest).toLowerCase().replace(/\s+/g, ' ').trim());

  const tokens = base
    .split(' ')
    .map((t) => t.replace(/[¡!¿?.,;:]+$/g, '').replace(/^[¡!¿?.,;:]+/g, ''))
    .filter((t) => t.length > 0)
    .filter((t) => !COURTESY_STOPWORDS.has(t));

  // §3.1 paso 4: los ordinales (series/cifras) mantienen SU orden relativo y van
  // primero; los no ordinales (material, estilo, restricciones) se ordenan
  // alfabéticamente detrás. Así el hash es invariante a la frase ("8x50 con aletas
  // espalda" ≡ "espalda con aletas 8x50") sin perder el orden de las series.
  const ordinal = tokens.filter((t) => isOrdinalToken(t));
  const nonOrdinal = tokens.filter((t) => !isOrdinalToken(t)).sort();

  return [...ordinal, ...nonOrdinal].join(' ');
}

/**
 * Texto de la petición preparado para EMBEDDING semántico (caché semántica —
 * SIKU_SELF_IMPROVEMENT_STRATEGY.md, palanca #1). Comparte la limpieza de
 * `normalizeRequest` (acentos, minúsculas, canoniza notación, quita cortesía) PERO
 * conserva el ORDEN de los tokens: el reordenado alfabético de `normalizeRequest` está
 * pensado para un hash EXACTO invariante a la frase; para un embedding, reordenar
 * destroza la señal semántica (el modelo lee secuencia). Se usa SOLO para el vector, no
 * para el pattern_key exacto (que sigue con `normalizeRequest`).
 */
export function embeddableRequest(rawRequest: string): string {
  const base = canonizeNotation(stripAccents(rawRequest).toLowerCase().replace(/\s+/g, ' ').trim());
  return base
    .split(' ')
    .map((t) => t.replace(/[¡!¿?.,;:]+$/g, '').replace(/^[¡!¿?.,;:]+/g, ''))
    .filter((t) => t.length > 0)
    .filter((t) => !COURTESY_STOPWORDS.has(t))
    .join(' ');
}

export type TsbBucket = 'muy_fatigado' | 'fatigado' | 'neutro' | 'fresco' | 'sin_datos';

function tsbBucket(tsb: number | undefined): TsbBucket {
  if (tsb === undefined) return 'sin_datos';
  if (tsb < -20) return 'muy_fatigado';
  if (tsb <= -6) return 'fatigado';
  if (tsb <= 5) return 'neutro';
  return 'fresco';
}

/**
 * Bucket discreto de contexto (§3.1): TSB por tramos + longitud de piscina. Pocos
 * valores posibles a propósito — con contexto crudo no habría dos hashes iguales jamás.
 * `poolLengthM` no viaja en SikuContext hoy → 'na' salvo que el caller lo conozca.
 */
export function contextBucket(context: SikuContext, poolLengthM?: 25 | 50): string {
  const pool = poolLengthM === 25 || poolLengthM === 50 ? String(poolLengthM) : 'na';
  return `${tsbBucket(context.currentLoadMetrics?.tsb)}|pool${pool}`;
}
