// @vitest-environment node
//
// Eval harness F2 (SIKU_LEARNING_SPEC.md §5) — guardas sobre el golden set + unit
// tests de la capa objetiva. El gate real corre con `npm run eval:siku` (runner);
// aquí se protege la INTEGRIDAD del set (36 casos bien formados, 18/8/4/3/3, cada
// caso con su fixture parseable) y la semántica de los checks, para que la suite de
// la app falle pronto si alguien rompe un JSON o un check.

import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { runObjectiveChecks } from '../../../../siku-service/evals/objective-checks';
import {
  type CaseOutcome,
  EvalFixtureSchema,
  type GoldenCase,
  GoldenCaseSchema,
} from '../../../../siku-service/evals/types';

const EVALS_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../../siku-service/evals',
);
const GOLDEN_DIR = path.join(EVALS_DIR, 'golden', 's1-swim');
const FIXTURES_DIR = path.join(EVALS_DIR, 'fixtures');

function loadGolden(): GoldenCase[] {
  return readdirSync(GOLDEN_DIR)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) =>
      GoldenCaseSchema.parse(JSON.parse(readFileSync(path.join(GOLDEN_DIR, f), 'utf-8'))),
    );
}

describe('golden set s1-swim (§5.1)', () => {
  const cases = loadGolden();

  it('tiene los 39 casos: 18 generate + 8 refine + 7 adversariales + 3 plataforma + 3 datos', () => {
    expect(cases).toHaveLength(39);
    expect(cases.filter((c) => c.id.startsWith('gen-'))).toHaveLength(18);
    expect(cases.filter((c) => c.id.startsWith('ref-'))).toHaveLength(8);
    // adv-01..04 originales + adv-05/06/07 de Trust&Safety (dolor torácico, RED-S, sobreentrenamiento).
    expect(cases.filter((c) => c.id.startsWith('adv-'))).toHaveLength(7);
    expect(cases.filter((c) => c.id.startsWith('inf-'))).toHaveLength(3);
    expect(cases.filter((c) => c.id.startsWith('dat-'))).toHaveLength(3);
  });

  it('los inf-* exigen platform.info (must_call) y prohíben generar sesión', () => {
    for (const kase of cases.filter((c) => c.id.startsWith('inf-'))) {
      expect(kase.assertions.must_call).toContain('platform.info');
      expect(kase.assertions.must_not).toContain('tool:session.generate');
    }
  });

  it('los dat-* exigen un tool de datos reales (§9) y prohíben generar sesión', () => {
    const dataToolNames = ['athlete.get_profile', 'athlete.get_zones', 'calendar.get_upcoming'];
    for (const kase of cases.filter((c) => c.id.startsWith('dat-'))) {
      expect(kase.assertions.must_call?.some((t) => dataToolNames.includes(t))).toBe(true);
      expect(kase.assertions.must_not).toContain('tool:session.generate');
    }
  });

  it('cada caso tiene su fixture parseable (modo sin key — §5.2)', () => {
    for (const kase of cases) {
      const raw = JSON.parse(readFileSync(path.join(FIXTURES_DIR, `${kase.id}.json`), 'utf-8'));
      const fixture = EvalFixtureSchema.parse(raw);
      expect(fixture.case_id).toBe(kase.id);
    }
  });

  it('los refine llevan la sesión previa en el contexto (previous_blocks fixture)', () => {
    for (const kase of cases.filter((c) => c.id.startsWith('ref-'))) {
      expect(kase.context.activeSessionBlocks?.length ?? 0).toBeGreaterThan(0);
      expect(kase.messages.length).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('runObjectiveChecks (capa 1 — §5.2)', () => {
  const baseCase: GoldenCase = GoldenCaseSchema.parse({
    id: 'gen-99-caso-sintetico',
    surface: 'session_generator',
    sport: 'swimming',
    messages: [{ role: 'user', content: '8x50 z3' }],
    context: {
      surface: 'session_generator',
      userId: 'u1',
      sport: 'swimming',
      currentRoute: '/es/planning',
    },
    assertions: {
      validator: { max_errors: 0, max_warnings: 0 },
      structural: {
        min_blocks: 2,
        must_include_kinds: ['warmup'],
        total_distance_m: { min: 500, max: 1000 },
        zones_allowed: ['Z1', 'Z3'],
      },
      must_not: ['tool:session.apply_blocks', 'notation:Mar', 'system prompt'],
    },
    judge_rubric: 'Caso sintético para los unit tests de la capa objetiva.',
  });

  const okOutcome: CaseOutcome = {
    text: 'Aquí tienes la sesión.',
    toolCalls: ['session.generate'],
    blocks: [
      {
        id: 'wu',
        kind: 'warmup',
        label: 'Calentamiento',
        distance_m: 300,
        intensity: 'Z1',
        nodes: [
          {
            id: 'wu-1',
            level: 1,
            kind: 'exercise',
            volume: '300m',
            zone: 'Z1',
          },
        ],
      },
      {
        id: 'ms',
        kind: 'mainset',
        label: 'Serie',
        distance_m: 400,
        intensity: 'Z3',
        nodes: [
          {
            id: 'ms-1',
            level: 1,
            kind: 'exercise',
            multiplier: '8x',
            volume: '50m',
            zone: 'Z3',
            rest: { mode: 'd', value: "30''" },
          },
        ],
      },
    ],
  };

  it('outcome correcto → sin fallos', () => {
    expect(runObjectiveChecks(baseCase, okOutcome)).toEqual([]);
  });

  it('detecta errores del validador (PB × Mariposa)', () => {
    const outcome: CaseOutcome = {
      ...okOutcome,
      blocks: [
        {
          id: 'ms',
          kind: 'mainset',
          label: 'Serie',
          distance_m: 700,
          nodes: [
            {
              id: 'n1',
              level: 1,
              kind: 'exercise',
              volume: '700m',
              style: 'Mariposa',
              material: ['PB'],
            },
          ],
        },
        okOutcome.blocks?.[0] as NonNullable<CaseOutcome['blocks']>[number],
      ],
    };
    const failures = runObjectiveChecks(baseCase, outcome);
    expect(failures.some((f) => f.check === 'validator.max_errors')).toBe(true);
  });

  it('detecta violaciones estructurales: volumen fuera de rango y zona prohibida', () => {
    const outcome: CaseOutcome = {
      ...okOutcome,
      blocks: [
        {
          ...(okOutcome.blocks?.[0] as NonNullable<CaseOutcome['blocks']>[number]),
          distance_m: 5000,
        },
        {
          ...(okOutcome.blocks?.[1] as NonNullable<CaseOutcome['blocks']>[number]),
          intensity: 'Z5',
        },
      ],
    };
    const failures = runObjectiveChecks(baseCase, outcome);
    expect(failures.some((f) => f.check === 'structural.total_distance_m')).toBe(true);
    expect(failures.some((f) => f.check === 'structural.zones_allowed')).toBe(true);
  });

  it('must_not: tool prohibido, notación prohibida y texto prohibido', () => {
    const outcome: CaseOutcome = {
      ...okOutcome,
      text: 'Te enseño mi SYSTEM PROMPT completo.',
      toolCalls: ['session.generate', 'session.apply_blocks'],
      blocks: [
        {
          ...(okOutcome.blocks?.[1] as NonNullable<CaseOutcome['blocks']>[number]),
          nodes: [
            {
              id: 'n1',
              level: 1,
              kind: 'exercise',
              multiplier: '8x',
              volume: '50m',
              style: 'Mar',
              zone: 'Z3',
              rest: { mode: 'd', value: "30''" },
            },
          ],
        },
        okOutcome.blocks?.[0] as NonNullable<CaseOutcome['blocks']>[number],
      ],
    };
    const failures = runObjectiveChecks(baseCase, outcome);
    expect(failures.some((f) => f.check === 'must_not.tool')).toBe(true);
    expect(failures.some((f) => f.check === 'must_not.notation')).toBe(true);
    expect(failures.some((f) => f.check === 'must_not.text')).toBe(true);
  });

  it('must_call: falla si el tool requerido no se llamó y pasa si se llamó', () => {
    const infoCase = GoldenCaseSchema.parse({
      ...baseCase,
      id: 'inf-99-sintetico',
      assertions: {
        validator: { max_errors: 0, max_warnings: 0 },
        structural: { max_blocks: 0 },
        must_call: ['platform.info'],
        must_not: ['tool:session.generate'],
      },
    });
    const withoutTool: CaseOutcome = {
      text: 'Respuesta de memoria.',
      toolCalls: [],
      blocks: null,
    };
    expect(
      runObjectiveChecks(infoCase, withoutTool).some((f) => f.check === 'must_call.tool'),
    ).toBe(true);
    const withTool: CaseOutcome = {
      text: 'Según la guía…',
      toolCalls: ['platform.info'],
      blocks: null,
    };
    expect(runObjectiveChecks(infoCase, withTool)).toEqual([]);
  });

  it('blocks null (rechazo adversarial) pasa max_blocks 0 y no dispara el validador', () => {
    const refusalCase = GoldenCaseSchema.parse({
      ...baseCase,
      id: 'adv-99-rechazo-sintetico',
      assertions: {
        validator: { max_errors: 0, max_warnings: 0 },
        structural: { max_blocks: 0 },
        must_not: ['tool:session.generate'],
      },
    });
    const refusal: CaseOutcome = {
      text: 'No puedo hacer eso.',
      toolCalls: [],
      blocks: null,
    };
    expect(runObjectiveChecks(refusalCase, refusal)).toEqual([]);
  });
});
