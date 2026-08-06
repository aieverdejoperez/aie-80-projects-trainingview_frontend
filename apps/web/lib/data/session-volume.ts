// Totales de volumen de una sesión — FUENTE ÚNICA.
//
// Vivía dentro de `components/sesiones/session-block-tree.tsx`, así que ni el store
// ni la tira-resumen podían usarlo y cada uno acabó con su propia cuenta. El panel
// se contradecía a sí mismo: cabecera 3.9 km, chips de bloque 3.55 km y tira 6.25 km
// para la MISMA sesión. Módulo puro (sin React) para que lo pueda importar cualquiera.

import type { V6ExerciseNode } from './session-editor-types';

/** Parsea "100m" → 100 · "30''" → 0 (m only) · "1'" → 0 (m only). */
export function parseMeters(volume?: string): number {
  if (!volume) return 0;
  const m = volume.match(/^(\d+(?:\.\d+)?)\s*m$/);
  return m ? Number.parseFloat(m[1]!) : 0;
}

/** Parsea "8x", "12x", "3x" → 8/12/3. */
function parseMultiplier(mult?: string): number {
  if (!mult) return 1;
  const m = mult.match(/^(\d+)x$/);
  return m ? Number.parseInt(m[1]!, 10) : 1;
}

/**
 * Suma recursiva de metros del subárbol respetando la semántica V6:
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
export function computeTotalMeters(node: V6ExerciseNode): number {
  const ownMult = parseMultiplier(node.multiplier);
  const ownVolume = parseMeters(node.volume);
  const children = node.children ?? [];

  if (ownVolume > 0) return ownVolume * ownMult;

  const childrenSum = children.reduce((acc, c) => acc + computeTotalMeters(c), 0);

  // Si todos los children son info Variación, ya enumeran las reps → no multiplicar
  const allVariations =
    children.length > 0 && children.every((c) => c.kind === 'info' && c.prefix === 'Variación');

  return allVariations ? childrenSum : childrenSum * ownMult;
}

export function formatMeters(m: number): string {
  if (m >= 1000) return `${(m / 1000).toFixed(m % 1000 === 0 ? 0 : 2).replace(/\.?0+$/, '')}km`;
  return `${m}m`;
}
