// Local (no-LLM) validation of SessionBlock[] against the 6 SIKU V5 rules from
// SESSION_SCHEMATIC_MODEL.md §7. Pure function — no network, no LLM call.
//
// HONESTY NOTE on rule 1 (material–style compatibility): the full compatibility
// matrix lives in an external, non-repo document ("tabla 7.4 SIKU V4",
// `Prompt_Entrenamiento_V4_Corregido.md` / the Word manual), which is not checked
// into this repo. Rather than fabricate plausible-looking pairs, this file seeds
// INCOMPATIBLE_MATERIAL_STYLE with only the single pair the spec doc states
// explicitly (PB × Mariposa) and is written to be trivially extended once the real
// table is transcribed. Do not add more pairs here without a cited source.

import type { SessionBlock, V6ExerciseNode } from '../schemas/session.schema';
import type { SikuValidation } from '../schemas/session.schema';
import type { SportSlug } from '../schemas/siku-context.schema';

export interface SessionValidationContext {
  /** Pool length for swim distance/timing rules. Default 25 — the notation's silent default. */
  poolLengthM?: number;
}

export interface SessionValidationResult {
  validations: SikuValidation[];
  is_compilable: boolean;
}

const Z5_MAX_SHARE = 0.15;
/** Absolute physical floor, not a "typical" pace — nobody completes a length faster than this. Used only as a sanity floor for rule 4, never as a target pace. */
const ELITE_MIN_SECONDS_PER_25M = 8;

// Rule 1 seed table — see HONESTY NOTE above. Keys are lowercase style tokens.
const INCOMPATIBLE_MATERIAL_STYLE: ReadonlyArray<{ material: string; style: string }> = [
  { material: 'pb', style: 'mariposa' },
];

function parseDurationToSeconds(value: string | undefined): number | null {
  if (!value) return null;
  const minSec = value.match(/^(\d+)'(\d+)''$/);
  if (minSec) return Number(minSec[1]) * 60 + Number(minSec[2]);
  const secOnly = value.match(/^(\d+)''$/);
  if (secOnly) return Number(secOnly[1]);
  const minOnly = value.match(/^(\d+)'$/);
  if (minOnly) return Number(minOnly[1]) * 60;
  return null;
}

function parseDistanceMeters(value: string | undefined): number | null {
  if (!value) return null;
  const match = value.match(/^(\d+(?:\.\d+)?)m$/);
  return match?.[1] ? Number(match[1]) : null;
}

function walkNodes(
  nodes: ReadonlyArray<V6ExerciseNode> | undefined,
  visit: (node: V6ExerciseNode, siblings: ReadonlyArray<V6ExerciseNode>) => void,
): void {
  if (!nodes) return;
  for (const node of nodes) {
    visit(node, nodes);
    walkNodes(node.children, visit);
  }
}

// ─── Rule 1: material–style coherence ──────────────────────────────────────
function checkMaterialStyleCoherence(blocks: SessionBlock[]): SikuValidation[] {
  const out: SikuValidation[] = [];
  for (const block of blocks) {
    walkNodes(block.nodes, (node) => {
      const style = node.style?.toLowerCase();
      const materials = (node.material ?? []).map((m) => m.toLowerCase());
      if (!style || materials.length === 0) return;
      const incompatible = INCOMPATIBLE_MATERIAL_STYLE.some(
        (pair) => materials.includes(pair.material) && style.includes(pair.style),
      );
      if (incompatible) {
        out.push({
          node_id: node.id,
          severity: 'error',
          code: 'MATERIAL_STYLE_INCOMPATIBLE',
          message: `Material "${node.material?.join('+')}" incompatible con estilo "${node.style}".`,
        });
      }
    });
  }
  return out;
}

// ─── Rule 2: asymmetric balance (unilateral drill without counterpart) ────
const LATERALITY_PATTERN = /\b(izquierd[oa]|derech[oa]|izq|der)\b/i;

function lateralityOf(text: string): 'left' | 'right' | null {
  const m = text.match(LATERALITY_PATTERN);
  if (!m || !m[1]) return null;
  const t = m[1].toLowerCase();
  return t.startsWith('izq') ? 'left' : 'right';
}

function checkAsymmetricBalance(blocks: SessionBlock[]): SikuValidation[] {
  const out: SikuValidation[] = [];
  for (const block of blocks) {
    walkNodes(block.nodes, (node, siblings) => {
      const haystack = `${node.style ?? ''} ${node.text ?? ''}`;
      if (!/unilateral/i.test(haystack) && !LATERALITY_PATTERN.test(haystack)) return;
      const side = lateralityOf(haystack);
      if (!side) return;
      const hasCounterpart = siblings.some((sibling) => {
        if (sibling.id === node.id) return false;
        const otherHaystack = `${sibling.style ?? ''} ${sibling.text ?? ''}`;
        return lateralityOf(otherHaystack) === (side === 'left' ? 'right' : 'left');
      });
      if (!hasCounterpart) {
        out.push({
          node_id: node.id,
          severity: 'warning',
          code: 'UNILATERAL_WITHOUT_COUNTERPART',
          message: `Ejercicio unilateral ("${haystack.trim()}") sin contrapartida del lado opuesto en el mismo grupo.`,
        });
      }
    });
  }
  return out;
}

// ─── Rule 3: Z5 volume share ───────────────────────────────────────────────
function checkZoneVolumeBalance(blocks: SessionBlock[]): SikuValidation[] {
  let totalWeight = 0;
  let z5Weight = 0;
  for (const block of blocks) {
    const weight = block.duration_min ?? block.distance_m ?? 0;
    if (weight <= 0) continue;
    totalWeight += weight;
    if (block.intensity === 'Z5') z5Weight += weight;
  }
  if (totalWeight === 0 || z5Weight === 0) return [];
  const share = z5Weight / totalWeight;
  if (share <= Z5_MAX_SHARE) return [];
  return [
    {
      node_id: 'session',
      severity: 'warning',
      code: 'ZONE_Z5_VOLUME_OVER_15_PERCENT',
      message: `Z5 representa ${Math.round(share * 100)}% del volumen total (máximo recomendado 15%).`,
    },
  ];
}

// ─── Rule 4: cycle time enough to complete at least one length ────────────
function checkCycleTimeCompletesLength(
  blocks: SessionBlock[],
  sport: SportSlug,
  poolLengthM: number,
): SikuValidation[] {
  if (sport !== 'swimming') return [];
  const out: SikuValidation[] = [];
  for (const block of blocks) {
    walkNodes(block.nodes, (node) => {
      if (node.kind !== 'exercise' || node.rest?.mode !== 'c') return;
      const distanceM = parseDistanceMeters(node.volume);
      const cycleSeconds = parseDurationToSeconds(node.rest.value);
      if (!distanceM || !cycleSeconds) return;
      const lengths = distanceM / poolLengthM;
      const minSecondsRequired = lengths * ELITE_MIN_SECONDS_PER_25M * (poolLengthM / 25);
      if (cycleSeconds < minSecondsRequired) {
        out.push({
          node_id: node.id,
          severity: 'warning',
          code: 'CYCLE_TIME_TOO_SHORT_FOR_LENGTH',
          message: `Ciclo de ${node.rest.value} es físicamente insuficiente para completar ${node.volume} (mínimo absoluto ~${Math.ceil(minSecondsRequired)}s).`,
        });
      }
    });
  }
  return out;
}

// ─── Rule 5: declared volume vs. compound pattern must match exactly ──────
function checkPatternVolumeMatch(blocks: SessionBlock[]): SikuValidation[] {
  const out: SikuValidation[] = [];
  for (const block of blocks) {
    walkNodes(block.nodes, (node) => {
      if (node.kind !== 'info' || node.prefix !== 'Patrón') return;
      const declaredTotal = parseDistanceMeters(node.volume);
      if (!declaredTotal || !node.text) return;
      const componentMatches = [...node.text.matchAll(/(\d+(?:\.\d+)?)m/g)];
      if (componentMatches.length === 0) return;
      const patternSum = componentMatches.reduce((sum, m) => sum + Number(m[1]), 0);
      if (patternSum === 0) return;
      if (declaredTotal % patternSum !== 0) {
        out.push({
          node_id: node.id,
          severity: 'error',
          code: 'PATTERN_VOLUME_MISMATCH',
          message: `Volumen total ${declaredTotal}m no es múltiplo exacto del patrón (${patternSum}m por ciclo). Requiere decisión del usuario.`,
        });
      }
    });
  }
  return out;
}

// ─── Rule 6: pool length vs. distance compatibility ────────────────────────
function checkPoolLengthCompatibility(
  blocks: SessionBlock[],
  sport: SportSlug,
  poolLengthM: number,
): SikuValidation[] {
  if (sport !== 'swimming') return [];
  const out: SikuValidation[] = [];
  for (const block of blocks) {
    walkNodes(block.nodes, (node) => {
      if (node.kind !== 'exercise') return;
      const distanceM = parseDistanceMeters(node.volume);
      if (!distanceM) return;
      if (distanceM % poolLengthM !== 0) {
        out.push({
          node_id: node.id,
          severity: 'warning',
          code: 'POOL_LENGTH_INCOMPATIBLE_DISTANCE',
          message: `${node.volume} no es múltiplo de la piscina (${poolLengthM}m) — deja medio largo suelto. Confirmar antes de continuar.`,
        });
      }
    });
  }
  return out;
}

export function validateSessionBlocks(
  blocks: SessionBlock[],
  sport: SportSlug,
  context: SessionValidationContext = {},
): SessionValidationResult {
  const poolLengthM = context.poolLengthM ?? 25;
  const validations: SikuValidation[] = [
    ...checkMaterialStyleCoherence(blocks),
    ...checkAsymmetricBalance(blocks),
    ...checkZoneVolumeBalance(blocks),
    ...checkCycleTimeCompletesLength(blocks, sport, poolLengthM),
    ...checkPatternVolumeMatch(blocks),
    ...checkPoolLengthCompatibility(blocks, sport, poolLengthM),
  ];

  return {
    validations,
    is_compilable: !validations.some((v) => v.severity === 'error'),
  };
}
