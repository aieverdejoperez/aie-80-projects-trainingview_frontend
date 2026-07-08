// @vitest-environment node
//
// S3 Plan Mutator (SIKU_SPEC.md §7.2). Guardas:
// (1) integridad del registry — la superficie plan_mutator expone los 4 tools planning.*
//     (+ platform.info + nav.*) y ninguno es de otra superficie;
// (2) el bridge frontend (plan-tool-bridge.ts) aplica/omite mutaciones según la
//     confirmación del usuario y valida el input con los schemas Zod (patrón S1).

import { type PlanStateSnapshot, executePlanTool } from '@/features/siku/plan-tool-bridge';
import { getToolsForSurface } from '@tv/siku/tools';
import { describe, expect, it, vi } from 'vitest';

const SNAPSHOT: PlanStateSnapshot = {
  planning_id: 'plan_1',
  name: 'Temporada test',
  sport: 'running',
  start_date: '2026-01-01',
  end_date: '2026-12-31',
  macrocycles: [
    {
      id: 'macro_1',
      name: 'Base',
      mesocycles: [
        {
          id: 'meso_1',
          name: 'Prep general',
          type: 'preparation_general',
          microcycles: [
            {
              id: 'micro_1',
              name: 'Semana 1',
              focus: 'volume',
              start_date: '2026-01-01',
              end_date: '2026-01-07',
              days: [{ id: 'day_1', date: '2026-01-01', sessions: [] }],
            },
          ],
        },
      ],
    },
  ],
};

function makeDeps() {
  return {
    getPlanState: vi.fn(() => SNAPSHOT),
    updateSession: vi.fn(),
    addSession: vi.fn(),
    removeSession: vi.fn(),
    navigate: vi.fn(),
    openInfoModal: vi.fn(async () => true),
    reportFeedback: vi.fn(),
  };
}

const LOC = {
  macro_id: 'macro_1',
  meso_id: 'meso_1',
  micro_id: 'micro_1',
  day_id: 'day_1',
};

describe('registry · superficie plan_mutator', () => {
  const names = getToolsForSurface('plan_mutator').map((t) => t.name);

  it('expone los 4 tools planning.* de S3', () => {
    for (const name of [
      'planning.get_state',
      'planning.update_session',
      'planning.add_session',
      'planning.remove_session',
    ]) {
      expect(names).toContain(name);
    }
  });

  it('mantiene platform.info y navegación transversales', () => {
    expect(names).toContain('platform.info');
    expect(names).toContain('nav.navigate');
  });

  it('no filtra tools de S1 (session.*) en la superficie de temporadas', () => {
    expect(names.some((n) => n.startsWith('session.'))).toBe(false);
  });
});

describe('plan-tool-bridge · planning.get_state', () => {
  it('devuelve el snapshot del store sin confirmación', async () => {
    const deps = makeDeps();
    const out = await executePlanTool(
      { id: '1', name: 'planning.get_state', input: {} },
      { ...deps, requestConfirmation: vi.fn(async () => true) },
    );
    expect(out).toEqual(SNAPSHOT);
    expect(deps.getPlanState).toHaveBeenCalledOnce();
  });
});

describe('plan-tool-bridge · planning.update_session', () => {
  it('aplica la mutación cuando el usuario confirma', async () => {
    const deps = makeDeps();
    const requestConfirmation = vi.fn(async () => true);
    const out = await executePlanTool(
      {
        id: '2',
        name: 'planning.update_session',
        input: {
          ...LOC,
          session_id: 'sess_1',
          patch: { duration_min: 45, intensity: 'high' },
        },
      },
      { ...deps, requestConfirmation },
    );
    expect(requestConfirmation).toHaveBeenCalledOnce();
    expect(deps.updateSession).toHaveBeenCalledWith(
      {
        macroId: 'macro_1',
        mesoId: 'meso_1',
        microId: 'micro_1',
        dayId: 'day_1',
        sessionId: 'sess_1',
      },
      { duration_min: 45, intensity: 'high' },
    );
    expect(deps.reportFeedback).toHaveBeenCalledWith('accepted');
    expect(out).toEqual({ applied: true });
  });

  it('omite la mutación cuando el usuario cancela', async () => {
    const deps = makeDeps();
    const out = await executePlanTool(
      {
        id: '3',
        name: 'planning.update_session',
        input: { ...LOC, session_id: 'sess_1', patch: { duration_min: 45 } },
      },
      { ...deps, requestConfirmation: vi.fn(async () => false) },
    );
    expect(deps.updateSession).not.toHaveBeenCalled();
    expect(deps.reportFeedback).toHaveBeenCalledWith('rejected');
    expect(out).toEqual({ skipped: true });
  });

  it('rechaza input inválido sin tocar el store', async () => {
    const deps = makeDeps();
    const out = await executePlanTool(
      {
        id: '4',
        name: 'planning.update_session',
        input: { macro_id: 'macro_1' },
      },
      { ...deps, requestConfirmation: vi.fn(async () => true) },
    );
    expect(deps.updateSession).not.toHaveBeenCalled();
    expect(out).toMatchObject({ error: 'invalid_input' });
  });
});

describe('plan-tool-bridge · add / remove', () => {
  it('add_session confirmado pasa el contenido propuesto', async () => {
    const deps = makeDeps();
    const session = {
      name: 'Rodaje',
      type: 'endurance',
      duration_min: 60,
      intensity: 'low' as const,
    };
    const out = await executePlanTool(
      { id: '5', name: 'planning.add_session', input: { ...LOC, session } },
      { ...deps, requestConfirmation: vi.fn(async () => true) },
    );
    expect(deps.addSession).toHaveBeenCalledWith(
      {
        macroId: 'macro_1',
        mesoId: 'meso_1',
        microId: 'micro_1',
        dayId: 'day_1',
      },
      session,
    );
    expect(out).toEqual({ applied: true });
  });

  it('remove_session confirmado elimina por locator completo', async () => {
    const deps = makeDeps();
    const out = await executePlanTool(
      {
        id: '6',
        name: 'planning.remove_session',
        input: { ...LOC, session_id: 'sess_1' },
      },
      { ...deps, requestConfirmation: vi.fn(async () => true) },
    );
    expect(deps.removeSession).toHaveBeenCalledWith({
      macroId: 'macro_1',
      mesoId: 'meso_1',
      microId: 'micro_1',
      dayId: 'day_1',
      sessionId: 'sess_1',
    });
    expect(out).toEqual({ applied: true });
  });
});
