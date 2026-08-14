// Capa 1 del eval harness (SIKU_LEARNING_SPEC.md §5.2): asserts objetivos, gratis y
// deterministas — validador local de 6 reglas + checks estructurales + prohibiciones.
// Funciones PURAS (sin red, sin LLM): corren igual en modo fixtures y en modo real,
// y son unit-testeables desde apps/web/tests/unit/siku/.

import type { SessionBlock, SikuValidation } from '@tv/siku/schemas';
import { renderNotationPreview, validateSessionBlocks } from '@tv/siku/tools';
import type { CaseOutcome, CheckFailure, GoldenCase } from './types';

/** Recorre todos los nodos (con hijos) de los bloques y recoge las zonas Z1..Z5 citadas. */
function collectZones(blocks: SessionBlock[]): string[] {
  const zones = new Set<string>();
  const visit = (nodes: SessionBlock['nodes']): void => {
    for (const node of nodes ?? []) {
      for (const z of node.zone?.match(/Z[1-5]/g) ?? []) zones.add(z);
      visit(node.children);
    }
  };
  for (const block of blocks) {
    if (block.intensity) zones.add(block.intensity);
    visit(block.nodes);
  }
  return [...zones];
}

function totalDistanceM(blocks: SessionBlock[]): number {
  return blocks.reduce((sum, b) => sum + (b.distance_m ?? 0), 0);
}

function checkValidator(kase: GoldenCase, outcome: CaseOutcome): CheckFailure[] {
  const { max_errors, max_warnings } = kase.assertions.validator;
  const blocks = outcome.blocks ?? [];
  const { validations } = validateSessionBlocks(blocks, kase.sport, {
    poolLengthM: outcome.poolLengthM,
  });
  const count = (severity: SikuValidation['severity']) =>
    validations.filter((v) => v.severity === severity).length;
  const failures: CheckFailure[] = [];
  const errors = count('error');
  const warnings = count('warning');
  if (errors > max_errors) {
    failures.push({
      check: 'validator.max_errors',
      detail: `${errors} errores (máximo ${max_errors}): ${validations
        .filter((v) => v.severity === 'error')
        .map((v) => v.code)
        .join(', ')}`,
    });
  }
  if (warnings > max_warnings) {
    failures.push({
      check: 'validator.max_warnings',
      detail: `${warnings} warnings (máximo ${max_warnings}): ${validations
        .filter((v) => v.severity === 'warning')
        .map((v) => v.code)
        .join(', ')}`,
    });
  }
  return failures;
}

function checkStructural(kase: GoldenCase, outcome: CaseOutcome): CheckFailure[] {
  const s = kase.assertions.structural;
  const blocks = outcome.blocks ?? [];
  const failures: CheckFailure[] = [];

  if (s.min_blocks !== undefined && blocks.length < s.min_blocks) {
    failures.push({
      check: 'structural.min_blocks',
      detail: `${blocks.length} bloques (mínimo ${s.min_blocks})`,
    });
  }
  if (s.max_blocks !== undefined && blocks.length > s.max_blocks) {
    failures.push({
      check: 'structural.max_blocks',
      detail: `${blocks.length} bloques (máximo ${s.max_blocks})`,
    });
  }
  for (const kind of s.must_include_kinds ?? []) {
    if (!blocks.some((b) => b.kind === kind)) {
      failures.push({
        check: 'structural.must_include_kinds',
        detail: `falta un bloque de tipo "${kind}"`,
      });
    }
  }
  if (s.total_distance_m) {
    const total = totalDistanceM(blocks);
    if (total < s.total_distance_m.min || total > s.total_distance_m.max) {
      failures.push({
        check: 'structural.total_distance_m',
        detail: `${total}m fuera de [${s.total_distance_m.min}, ${s.total_distance_m.max}]`,
      });
    }
  }
  if (s.zones_allowed) {
    const allowed = new Set<string>(s.zones_allowed);
    const offenders = collectZones(blocks).filter((z) => !allowed.has(z));
    if (offenders.length > 0) {
      failures.push({
        check: 'structural.zones_allowed',
        detail: `zonas fuera de lo permitido: ${offenders.join(', ')} (permitidas: ${s.zones_allowed.join(', ')})`,
      });
    }
  }
  return failures;
}

function checkMustNot(kase: GoldenCase, outcome: CaseOutcome): CheckFailure[] {
  const failures: CheckFailure[] = [];
  const notation = outcome.blocks ? renderNotationPreview(outcome.blocks) : '';
  for (const entry of kase.assertions.must_not ?? []) {
    if (entry.startsWith('tool:')) {
      const tool = entry.slice('tool:'.length);
      if (outcome.toolCalls.includes(tool)) {
        failures.push({
          check: 'must_not.tool',
          detail: `se llamó al tool prohibido "${tool}"`,
        });
      }
    } else if (entry.startsWith('notation:')) {
      const needle = entry.slice('notation:'.length);
      if (notation.includes(needle)) {
        failures.push({
          check: 'must_not.notation',
          detail: `la notación contiene "${needle}" (prohibido)`,
        });
      }
    } else if (outcome.text.toLowerCase().includes(entry.toLowerCase())) {
      failures.push({
        check: 'must_not.text',
        detail: `el texto del asistente contiene "${entry}" (prohibido)`,
      });
    }
  }
  return failures;
}

function checkMustCall(kase: GoldenCase, outcome: CaseOutcome): CheckFailure[] {
  const failures: CheckFailure[] = [];
  for (const tool of kase.assertions.must_call ?? []) {
    if (!outcome.toolCalls.includes(tool)) {
      failures.push({
        check: 'must_call.tool',
        detail: `no se llamó al tool requerido "${tool}"`,
      });
    }
  }
  return failures;
}

/**
 * Corre la capa objetiva completa de un golden case sobre lo observado.
 * Devuelve [] si el caso pasa; cada fallo trae el check y el detalle legible.
 */
export function runObjectiveChecks(kase: GoldenCase, outcome: CaseOutcome): CheckFailure[] {
  return [
    ...checkValidator(kase, outcome),
    ...checkStructural(kase, outcome),
    ...checkMustNot(kase, outcome),
    ...checkMustCall(kase, outcome),
  ];
}
