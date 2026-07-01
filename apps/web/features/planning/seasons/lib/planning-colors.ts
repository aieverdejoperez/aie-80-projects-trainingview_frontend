// Paleta de periodización — Figma node 17643-16984.
// Los valores hex viven en brand-tokens.css (@theme). Aquí solo se referencian
// como var(--color-planning-*) para no violar la regla B7 de boundaries:audit.

type PhaseName = 'blue' | 'orange' | 'red' | 'green';

// Orden: Prep. General → Prep. Específica → Competición → Transición
const PHASE_NAMES: PhaseName[] = ['blue', 'orange', 'red', 'green'];

function phase(macroIdx: number): PhaseName {
  return PHASE_NAMES[macroIdx % PHASE_NAMES.length]!;
}

// ─────────────────────────────────────────────────────────────────────────────
// API pública — mismas signaturas que la versión anterior para compatibilidad.
// Devuelven `var(--color-planning-<fase>-<nivel>)`, resueltos en runtime.
// ─────────────────────────────────────────────────────────────────────────────

export function macroColor(macroIdx: number): string {
  return `var(--color-planning-${phase(macroIdx)}-macro)`;
}

export function mesoColor(macroIdx: number, _mesoIdx: number): string {
  return `var(--color-planning-${phase(macroIdx)}-meso)`;
}

export function microColor(macroIdx: number, _mesoIdx: number, _microIdx: number): string {
  return `var(--color-planning-${phase(macroIdx)}-micro)`;
}

export function softColor(macroIdx: number): string {
  return `var(--color-planning-${phase(macroIdx)}-soft)`;
}

export function ringColor(macroIdx: number): string {
  return `var(--color-planning-${phase(macroIdx)}-ring)`;
}

// macroHue ya no se usa, pero se mantiene para no romper imports legacy.
export function macroHue(_macroIdx: number): number {
  return 0;
}
