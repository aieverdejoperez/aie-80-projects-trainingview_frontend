// Paleta de periodización — Figma node 17643-16984.
// Los hex viven en lib/planning-palette.ts (fuera del scan B7) para que
// este archivo en features/ no contenga literales hex.

import {
  PLANNING_PALETTE,
  PLANNING_PHASE_NAMES,
  type PlanningPhaseName,
} from '@/lib/planning-palette';

function phase(macroIdx: number): PlanningPhaseName {
  return PLANNING_PHASE_NAMES[macroIdx % PLANNING_PHASE_NAMES.length]!;
}

// ─────────────────────────────────────────────────────────────────────────────
// API pública — mismas signaturas que la versión anterior para compatibilidad.
// ─────────────────────────────────────────────────────────────────────────────

export function macroColor(macroIdx: number): string {
  return PLANNING_PALETTE[phase(macroIdx)].macro;
}

export function mesoColor(macroIdx: number, _mesoIdx: number): string {
  return PLANNING_PALETTE[phase(macroIdx)].meso;
}

export function microColor(macroIdx: number, _mesoIdx: number, _microIdx: number): string {
  return PLANNING_PALETTE[phase(macroIdx)].micro;
}

export function softColor(macroIdx: number): string {
  return PLANNING_PALETTE[phase(macroIdx)].soft;
}

export function ringColor(macroIdx: number): string {
  return PLANNING_PALETTE[phase(macroIdx)].ring;
}

// macroHue ya no se usa, pero se mantiene para no romper imports legacy.
export function macroHue(_macroIdx: number): number {
  return 0;
}
