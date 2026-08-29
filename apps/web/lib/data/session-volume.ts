// Totales de volumen de una sesión — FUENTE ÚNICA.
//
// Vivía dentro de `components/sesiones/session-block-tree.tsx`, así que ni el store
// ni la tira-resumen podían usarlo y cada uno acabó con su propia cuenta. El panel
// se contradecía a sí mismo: cabecera 3.9 km, chips de bloque 3.55 km y tira 6.25 km
// para la MISMA sesión. Módulo puro (sin React) para que lo pueda importar cualquiera.
//
// GENERALIZACIÓN POR DEPORTE (para el editor de creación de pasos): natación mide su
// `volume` en distancia (m/km), running/ciclismo también, pero fuerza mide en
// repeticiones y movilidad en tiempo. `parseMeters`/`computeTotalMeters`/`formatMeters`
// se quedan TAL CUAL (son wrappers de `family: 'distance'`, cero cambio de comportamiento
// para lo que ya los llama) y se añade la versión parametrizada por familia de unidad.

import type { ActivityType } from './calendar-types';
import type { V6ExerciseNode } from './session-editor-types';

export type VolumeFamily = 'distance' | 'time' | 'reps';

/**
 * Familia de unidad del `volume` de un nodo, por deporte. Los deportes de apoyo
 * (physio/nutrition/psychology/recovery/rest) no prescriben series — no tienen editor
 * de nodos, pero si alguna vez se les mide algo es tiempo, nunca distancia ni reps.
 */
const FAMILY_BY_SPORT: Record<ActivityType, VolumeFamily> = {
  swimming: 'distance',
  running: 'distance',
  trail: 'distance',
  cycling: 'distance',
  'cycling-road': 'distance',
  brick: 'distance',
  strength: 'reps',
  mobility: 'time',
  physio: 'time',
  nutrition: 'time',
  psychology: 'time',
  recovery: 'time',
  rest: 'time',
};

export function unitFamilyOf(sportId: ActivityType): VolumeFamily {
  return FAMILY_BY_SPORT[sportId] ?? 'distance';
}

/** Parsea "8x", "12x", "3x" → 8/12/3. */
function parseMultiplier(mult?: string): number {
  if (!mult) return 1;
  const m = mult.match(/^(\d+)x$/);
  return m ? Number.parseInt(m[1]!, 10) : 1;
}

/**
 * Parsea `volume` a un número en la unidad BASE de su familia — metros para distancia,
 * minutos para tiempo, unidades enteras para repeticiones. Reconoce la notación que YA
 * usa el modelo V6 en todo el resto del árbol (comentario de `V6ExerciseNode.volume`):
 * `"100m"`, `"2.5km"`, `"45'"` (minutos), `"30''"` (segundos, comilla doble tipográfica),
 * `"12reps"`.
 */
export function parseVolumeAmount(volume: string | undefined, family: VolumeFamily): number {
  if (!volume) return 0;

  if (family === 'distance') {
    const km = volume.match(/^(\d+(?:[.,]\d+)?)\s*km$/i);
    if (km) return Number.parseFloat((km[1] || '0').replace(',', '.')) * 1000;
    const m = volume.match(/^(\d+(?:[.,]\d+)?)\s*m$/i);
    return m ? Number.parseFloat((m[1] || '0').replace(',', '.')) : 0;
  }

  if (family === 'time') {
    // Segundos primero: "30''" también cumpliría un regex de minutos mal anclado.
    const seconds = volume.match(/^(\d+(?:[.,]\d+)?)\s*''$/);
    if (seconds) return Number.parseFloat((seconds[1] || '0').replace(',', '.')) / 60;
    const minutes = volume.match(/^(\d+(?:[.,]\d+)?)\s*'$/);
    return minutes ? Number.parseFloat((minutes[1] || '0').replace(',', '.')) : 0;
  }

  // reps: la cifra inicial, ignorando el sufijo ("12reps" → 12).
  const reps = volume.match(/^(\d+)/);
  return reps ? Number.parseInt(reps[1]!, 10) : 0;
}

/** Parsea "100m" → 100 · "30''" → 0 (m only) · "1'" → 0 (m only). */
export function parseMeters(volume?: string): number {
  return parseVolumeAmount(volume, 'distance');
}

/**
 * Suma recursiva del subárbol respetando la semántica V6 (misma regla para las 3
 * familias de unidad):
 *
 * - Si el nodo tiene `volume` propio Y children → el volume es el total real;
 *   los children son detalle/variación (NO suman). Total = multiplier × volume.
 *   Ej: `12x50m` con variación interna → 12 × 50 = 600m.
 *
 * - Si el nodo tiene multiplier SIN volume Y todos los children son
 *   `info Variación` → los children enumeran las reps del multiplicador
 *   (NO se multiplica). Total = sum(children).
 *   Ej: `3x` con 3 Variaciones (1º BLOQUE, 2º BLOQUE, 3º BLOQUE) = sum.
 *
 * - Si el nodo tiene multiplier SIN volume Y children son ejercicios →
 *   multiplier aplica a la suma. Ej: `3x` con (4x200m + 100m suave) = 3×900.
 */
export function computeTotalAmount(node: V6ExerciseNode, family: VolumeFamily): number {
  const ownMult = parseMultiplier(node.multiplier);
  const ownVolume = parseVolumeAmount(node.volume, family);
  const children = node.children ?? [];

  if (ownVolume > 0) return ownVolume * ownMult;

  const childrenSum = children.reduce((acc, c) => acc + computeTotalAmount(c, family), 0);

  // Si todos los children son info Variación, ya enumeran las reps → no multiplicar
  const allVariations =
    children.length > 0 && children.every((c) => c.kind === 'info' && c.prefix === 'Variación');

  return allVariations ? childrenSum : childrenSum * ownMult;
}

export function computeTotalMeters(node: V6ExerciseNode): number {
  return computeTotalAmount(node, 'distance');
}

export function formatMeters(m: number): string {
  if (m >= 1000) return `${(m / 1000).toFixed(m % 1000 === 0 ? 0 : 2).replace(/\.?0+$/, '')}km`;
  return `${m}m`;
}

/** Minutos → `"45'"` · `"1h20"` · `"30''"` cuando no llega al minuto entero. */
function formatTime(totalMinutes: number): string {
  if (totalMinutes >= 60) {
    const h = Math.floor(totalMinutes / 60);
    const m = Math.round(totalMinutes % 60);
    return m === 0 ? `${h}h` : `${h}h${String(m).padStart(2, '0')}`;
  }
  if (totalMinutes > 0 && totalMinutes < 1) {
    return `${Math.round(totalMinutes * 60)}''`;
  }
  return `${Math.round(totalMinutes)}'`;
}

/** Formatea un total ya calculado en la unidad base de su familia. */
export function formatAmount(value: number, family: VolumeFamily): string {
  if (family === 'distance') return formatMeters(value);
  if (family === 'time') return formatTime(value);
  return `${value} reps`;
}
