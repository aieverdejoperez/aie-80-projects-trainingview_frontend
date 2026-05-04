// Sistema de paleta jerárquica para R013 Periodización.
//
// Filosofía:
//   - Cada MACROCICLO tiene un hue base distinto del catálogo TV.
//   - Sus MESOCICLOS heredan el mismo hue con lightness un escalón superior
//     y variación tonal sutil entre hermanos del mismo macro.
//   - Sus MICROCICLOS heredan el hue con lightness más claro aún, también
//     con variación tonal entre hermanos del mismo meso.
//   - El resultado: contraste vertical fuerte (macro oscuro · meso medio ·
//     micro claro) y horizontal sutil (variantes tonales que diferencian
//     hermanos sin romper la familia visual del macro padre).
//
// Color space: OKLCH para garantizar contraste perceptual uniforme entre
// niveles y armonía cross-tema (los 19 themes TV pueden invertir lightness
// pero mantienen ratios). Cumple BRAND_SYSTEM §7 (sin hex literales).

// ─────────────────────────────────────────────────────────────────────────────
// Catálogo de hues — alineado con sport colors TV. 8 macros antes de repetir.
// El primer hue es el navy brand (h ≈ 265) para que el "Macro 1" arranque
// con la identidad principal.
// ─────────────────────────────────────────────────────────────────────────────

const MACRO_HUES = [
  265, // navy brand
  185, // teal accent
  25,  // running red
  45,  // cycling amber
  280, // strength purple
  200, // sky info
  150, // success green
  330, // yoga pink
] as const;

export function macroHue(macroIdx: number): number {
  return MACRO_HUES[macroIdx % MACRO_HUES.length]!;
}

// ─────────────────────────────────────────────────────────────────────────────
// Generadores de color por nivel
// ─────────────────────────────────────────────────────────────────────────────

/** Macro — base oscura, alta saturación. Identidad de la familia. */
export function macroColor(macroIdx: number): string {
  const h = macroHue(macroIdx);
  return `oklch(38% 0.15 ${h})`;
}

/**
 * Meso — lightness un escalón sobre macro (≈+15%). Variación tonal sutil
 * por índice de meso dentro del macro: lightness oscila entre 52% y 62%,
 * chroma entre 0.13 y 0.16. Mantiene harmonía con macro padre.
 */
export function mesoColor(macroIdx: number, mesoIdx: number): string {
  const h = macroHue(macroIdx);
  const lSteps = [52, 56, 60, 58, 54, 62] as const;
  const cSteps = [0.16, 0.14, 0.13, 0.15, 0.13, 0.14] as const;
  const l = lSteps[mesoIdx % lSteps.length]!;
  const c = cSteps[mesoIdx % cSteps.length]!;
  return `oklch(${l}% ${c} ${h})`;
}

/**
 * Micro — lightness aún más claro (≈+15% sobre meso). Variación tonal por
 * índice del micro dentro del meso: lightness 68%-78%, chroma 0.09-0.11.
 * Sigue siendo legible sobre fondos claros y se distingue de los mesos.
 */
export function microColor(
  macroIdx: number,
  _mesoIdx: number,
  microIdx: number,
): string {
  const h = macroHue(macroIdx);
  const lSteps = [68, 72, 76, 70, 74, 78, 72] as const;
  const cSteps = [0.11, 0.10, 0.09, 0.11, 0.10, 0.09, 0.10] as const;
  const l = lSteps[microIdx % lSteps.length]!;
  const c = cSteps[microIdx % cSteps.length]!;
  return `oklch(${l}% ${c} ${h})`;
}

/**
 * Color "soft" — versión muy clara para fondos sutiles, hover states o
 * pills semánticas. Lightness ≈ 96% mismo hue.
 */
export function softColor(macroIdx: number): string {
  const h = macroHue(macroIdx);
  return `oklch(96% 0.03 ${h})`;
}

/**
 * Color "ring" — versión saturada para indicadores de selección (ring,
 * borde activo). Lightness 50%, chroma 0.18.
 */
export function ringColor(macroIdx: number): string {
  const h = macroHue(macroIdx);
  return `oklch(50% 0.18 ${h})`;
}
