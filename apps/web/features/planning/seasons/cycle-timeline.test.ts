import { describe, expect, it, vi } from 'vitest';
import type { PlanningCreator } from './api/contracts/planning-creator.contract';
import {
  findTimelineGaps,
  fitPlanningWithinRange,
  proposeCycleCreation,
  proposeCycleUpdate,
} from './cycle-timeline';

vi.stubGlobal('crypto', {
  randomUUID: () => '99999999-9999-4999-8999-999999999999',
});

function planning(): PlanningCreator {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    name: 'Plan',
    start_date: '2026-01-01',
    end_date: '2026-05-01',
    macrocycles: [],
  };
}

function session() {
  return {
    id: 's1',
    name: 'Sesión',
    type: 'run',
    duration_min: 60,
    intensity: 'moderate' as const,
    description: '',
  };
}

describe('cycle timeline policy', () => {
  it('repairs legacy empty container time beyond the season without losing sessions', () => {
    const source = planning();
    source.end_date = '2026-06-30';
    source.macrocycles.push({
      id: 'macro',
      name: 'Macro',
      start_date: '2026-04-01',
      end_date: '2026-07-20',
      objectives: [],
      mesocycles: [
        {
          id: 'meso',
          name: 'Meso',
          type: 'preparation_general',
          start_date: '2026-04-01',
          end_date: '2026-06-15',
          objectives: [],
          microcycles: [
            {
              id: 'micro',
              name: 'Micro',
              focus: 'volume',
              notes: '',
              start_date: '2026-04-01',
              end_date: '2026-04-07',
              days: [
                {
                  id: 'day',
                  date: '2026-04-03',
                  name: '',
                  notes: '',
                  sessions: [session()],
                },
              ],
            },
          ],
        },
      ],
    });

    const result = fitPlanningWithinRange(source, '2026-01-01', '2026-06-30');

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.planning.end_date).toBe('2026-06-30');
    expect(result.planning.macrocycles[0]?.end_date).toBe('2026-06-30');
    expect(
      result.planning.macrocycles[0]?.mesocycles[0]?.microcycles[0]?.days[0]?.sessions,
    ).toHaveLength(1);
  });

  it('creates within the season by shortening empty container time', () => {
    const source = planning();
    source.macrocycles.push({
      id: 'a',
      name: 'A',
      start_date: '2026-01-01',
      end_date: '2026-03-01',
      objectives: [],
      mesocycles: [],
    });

    const result = proposeCycleCreation(source, 'macro');

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    // 90 días por defecto: el plan se extiende para dar cabida al nuevo macrociclo.
    expect(result.planning.macrocycles[1]).toMatchObject({
      start_date: '2026-01-31',
      end_date: '2026-05-01',
    });
    expect(result.planning.end_date).toBe('2026-05-01');
    expect(result.cascades).toEqual([]);
  });

  it('does not extend the plan when the parent limit is already reached', () => {
    const source = planning();
    source.macrocycles.push({
      id: 'a',
      name: 'A',
      start_date: '2026-01-01',
      end_date: '2026-05-01',
      objectives: [],
      mesocycles: [],
    });

    const result = proposeCycleCreation(source, 'macro');

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.planning.macrocycles.map((cycle) => [cycle.start_date, cycle.end_date])).toEqual([
      ['2026-01-01', '2026-03-01'],
      ['2026-03-02', '2026-05-01'],
    ]);
    expect(result.planning.end_date).toBe('2026-05-01');
  });

  it('shortens descendant containers without extending the plan', () => {
    const source = planning();
    source.macrocycles.push({
      id: 'a',
      name: 'A',
      start_date: '2026-01-01',
      end_date: '2026-05-01',
      objectives: [],
      mesocycles: [
        {
          id: 'm',
          name: 'M',
          type: 'preparation_general',
          start_date: '2026-01-01',
          end_date: '2026-05-01',
          objectives: [],
          microcycles: [],
        },
      ],
    });

    const result = proposeCycleCreation(source, 'macro');

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.planning.macrocycles.map((cycle) => [cycle.start_date, cycle.end_date])).toEqual([
      ['2026-01-01', '2026-03-01'],
      ['2026-03-02', '2026-05-01'],
    ]);
    // El mesociclo del hermano no se toca: el hueco sale de extender el plan.
    expect(result.planning.macrocycles[0]?.mesocycles[0]!).toMatchObject({
      id: 'm',
      start_date: '2026-01-01',
      end_date: '2026-03-01',
    });
    expect(result.planning.end_date).toBe('2026-05-01');
  });

  it('adds a mesocycle when the only sibling fills the macrocycle and already holds a microcycle', () => {
    // Caso real reportado: Macrociclo 1 (21 jul → 12 oct) con Mesociclo 1 ocupándolo
    // entero y un microciclo «Volumen» de 84 días dentro.
    const source = planning();
    source.macrocycles.push({
      id: 'macro',
      name: 'Macrociclo 1',
      start_date: '2026-07-21',
      end_date: '2026-10-12',
      objectives: [],
      mesocycles: [
        {
          id: 'meso',
          name: 'Mesociclo 1',
          type: 'preparation_general',
          start_date: '2026-07-21',
          end_date: '2026-10-12',
          objectives: [],
          microcycles: [
            {
              id: 'micro',
              name: 'Volumen',
              focus: 'volume',
              notes: '',
              start_date: '2026-07-21',
              end_date: '2026-10-12',
              days: [],
            },
          ],
        },
      ],
    });

    const result = proposeCycleCreation(source, 'meso', { macroId: 'macro' });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const mesocycles = result.planning.macrocycles[0]?.mesocycles;
    // El mesociclo existente no se parte: el macrociclo (y el plan) se extienden.
    expect(mesocycles.map((cycle) => [cycle.start_date, cycle.end_date])).toEqual([
      ['2026-07-21', '2026-08-31'],
      ['2026-09-01', '2026-10-12'],
    ]);
    expect(mesocycles[0]?.microcycles[0]!).toMatchObject({
      id: 'micro',
      start_date: '2026-07-21',
      end_date: '2026-08-31',
    });
    expect(result.planning.macrocycles[0]?.end_date).toBe('2026-10-12');
  });

  it('keeps every session intact while remaining inside the plan', () => {
    const source = planning();
    source.macrocycles.push({
      id: 'a',
      name: 'A',
      start_date: '2026-01-01',
      end_date: '2026-05-01',
      objectives: [],
      mesocycles: [
        {
          id: 'm',
          name: 'M',
          type: 'preparation_general',
          start_date: '2026-01-01',
          end_date: '2026-05-01',
          objectives: [],
          microcycles: [
            {
              id: 'micro',
              name: 'Micro',
              focus: 'volume',
              notes: '',
              start_date: '2026-01-01',
              end_date: '2026-05-01',
              days: [
                {
                  id: 'd1',
                  date: '2026-04-10',
                  name: '',
                  notes: '',
                  sessions: [session()],
                },
              ],
            },
          ],
        },
      ],
    });

    const result = proposeCycleCreation(source, 'macro');

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    // El hermano con sesiones no se recorta: el nuevo macrociclo nace tras él.
    expect(result.planning.macrocycles.map((cycle) => [cycle.start_date, cycle.end_date])).toEqual([
      ['2026-01-01', '2026-04-10'],
      ['2026-04-11', '2026-05-01'],
    ]);
    const micro = result.planning.macrocycles[0]?.mesocycles[0]?.microcycles[0];
    expect(micro?.end_date).toBe('2026-04-10');
    expect(micro?.days.some((day) => day.date === '2026-04-10' && day.sessions.length === 1)).toBe(
      true,
    );
  });

  it('clips only unused descendant time when making room', () => {
    const source = planning();
    source.macrocycles.push({
      id: 'a',
      name: 'A',
      start_date: '2026-01-01',
      end_date: '2026-05-01',
      objectives: [],
      mesocycles: [
        {
          id: 'm',
          name: 'M',
          type: 'preparation_general',
          start_date: '2026-01-01',
          end_date: '2026-05-01',
          objectives: [],
          microcycles: [
            {
              id: 'x',
              name: 'X',
              focus: 'volume',
              notes: '',
              start_date: '2026-01-01',
              end_date: '2026-02-01',
              days: [],
            },
            {
              id: 'y',
              name: 'Y',
              focus: 'volume',
              notes: '',
              start_date: '2026-04-20',
              end_date: '2026-05-01',
              days: [],
            },
          ],
        },
      ],
    });

    const result = proposeCycleCreation(source, 'macro');

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.planning.macrocycles.map((cycle) => [cycle.start_date, cycle.end_date])).toEqual([
      ['2026-01-01', '2026-04-20'],
      ['2026-04-21', '2026-05-01'],
    ]);
    const microcycles = result.planning.macrocycles[0]?.mesocycles[0]?.microcycles;
    expect(microcycles.map((cycle) => [cycle.id, cycle.start_date, cycle.end_date])).toEqual([
      ['x', '2026-01-01', '2026-02-01'],
      ['y', '2026-04-20', '2026-04-20'],
    ]);
  });

  it('extends the mesocycle when a new microcycle needs room', () => {
    const source = planning();
    source.macrocycles.push({
      id: 'a',
      name: 'A',
      start_date: '2026-01-01',
      end_date: '2026-05-01',
      objectives: [],
      mesocycles: [
        {
          id: 'm',
          name: 'M',
          type: 'preparation_general',
          start_date: '2026-01-01',
          end_date: '2026-01-10',
          objectives: [],
          microcycles: [
            {
              id: 'micro',
              name: 'Micro',
              focus: 'volume',
              notes: '',
              start_date: '2026-01-01',
              end_date: '2026-01-10',
              days: [
                {
                  id: 'd1',
                  date: '2026-01-02',
                  name: '',
                  notes: '',
                  sessions: [session()],
                },
              ],
            },
          ],
        },
      ],
    });

    const result = proposeCycleCreation(source, 'micro', {
      macroId: 'a',
      mesoId: 'm',
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const microcycles = result.planning.macrocycles[0]?.mesocycles[0]?.microcycles;
    // El microciclo existente no se recorta: el mesociclo padre se extiende.
    expect(microcycles.map((cycle) => [cycle.start_date, cycle.end_date])).toEqual([
      ['2026-01-01', '2026-01-10'],
      ['2026-01-11', '2026-01-17'],
    ]);
    expect(microcycles[0]?.days[0]?.sessions).toHaveLength(1);
    expect(microcycles[1]?.days).toHaveLength(7);
    expect(result.planning.macrocycles[0]?.mesocycles[0]?.end_date).toBe('2026-01-17');
    expect(result.cascades).toEqual([
      {
        level: 'meso',
        macroId: 'a',
        cycleId: 'm',
        start_date: '2026-01-01',
        end_date: '2026-01-17',
      },
    ]);
  });

  it('refuses to add a macro when the last season day contains a session', () => {
    const source = planning();
    source.macrocycles.push({
      id: 'a',
      name: 'A',
      start_date: '2026-01-01',
      end_date: '2026-05-01',
      objectives: [],
      mesocycles: [
        {
          id: 'm',
          name: 'M',
          type: 'preparation_general',
          start_date: '2026-01-01',
          end_date: '2026-05-01',
          objectives: [],
          microcycles: [
            {
              id: 'micro',
              name: 'Micro',
              focus: 'volume',
              notes: '',
              start_date: '2026-01-01',
              end_date: '2026-05-01',
              days: [
                {
                  id: 'd1',
                  date: '2026-05-01',
                  name: '',
                  notes: '',
                  sessions: [session()],
                },
              ],
            },
          ],
        },
      ],
    });

    const result = proposeCycleCreation(source, 'macro');

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.message).toContain('no queda ningún día libre');
  });

  it('refuses to add a macro when a one-day sibling occupies the limit', () => {
    const source = planning();
    source.macrocycles.push({
      id: 'a',
      name: 'A',
      start_date: '2026-01-01',
      end_date: '2026-04-30',
      objectives: [],
      mesocycles: [],
    });
    source.macrocycles.push({
      id: 'b',
      name: 'B',
      start_date: '2026-05-01',
      end_date: '2026-05-01',
      objectives: [],
      mesocycles: [],
    });

    const result = proposeCycleCreation(source, 'macro');

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.message).toContain('no queda ningún día libre');
  });

  it('falls back to splitting the sibling when the parent cannot extend', () => {
    // El macrociclo A no puede crecer: B empieza justo después y contiene hijos.
    const source = planning();
    source.macrocycles.push(
      {
        id: 'a',
        name: 'A',
        start_date: '2026-01-01',
        end_date: '2026-03-01',
        objectives: [],
        mesocycles: [
          {
            id: 'm1',
            name: 'M1',
            type: 'preparation_general',
            start_date: '2026-01-01',
            end_date: '2026-03-01',
            objectives: [],
            microcycles: [
              {
                id: 'x',
                name: 'X',
                focus: 'volume',
                notes: '',
                start_date: '2026-01-01',
                end_date: '2026-03-01',
                days: [],
              },
            ],
          },
        ],
      },
      {
        id: 'b',
        name: 'B',
        start_date: '2026-03-02',
        end_date: '2026-05-01',
        objectives: [],
        mesocycles: [
          {
            id: 'm2',
            name: 'M2',
            type: 'preparation_general',
            start_date: '2026-03-02',
            end_date: '2026-05-01',
            objectives: [],
            microcycles: [],
          },
        ],
      },
    );

    const result = proposeCycleCreation(source, 'meso', { macroId: 'a' });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    // M1 (60 días, vacío de sesiones) se parte por la mitad y su micro se recorta con él.
    const mesocycles = result.planning.macrocycles[0]?.mesocycles;
    expect(mesocycles.map((cycle) => [cycle.start_date, cycle.end_date])).toEqual([
      ['2026-01-01', '2026-01-30'],
      ['2026-01-31', '2026-03-01'],
    ]);
    expect(mesocycles[0]?.microcycles[0]!).toMatchObject({
      id: 'x',
      start_date: '2026-01-01',
      end_date: '2026-01-30',
    });
    expect(result.cascades).toEqual([
      {
        level: 'micro',
        macroId: 'a',
        mesoId: 'm1',
        cycleId: 'x',
        start_date: '2026-01-01',
        end_date: '2026-01-30',
      },
    ]);
  });

  it('steals overlap from an empty next sibling in the same atomic proposal', () => {
    const source = planning();
    source.macrocycles.push(
      {
        id: 'a',
        name: 'A',
        start_date: '2026-01-01',
        end_date: '2026-02-01',
        objectives: [],
        mesocycles: [],
      },
      {
        id: 'b',
        name: 'B',
        start_date: '2026-02-15',
        end_date: '2026-05-01',
        objectives: [],
        mesocycles: [],
      },
    );

    const result = proposeCycleUpdate(source, 'macro', 'a', {
      end_date: '2026-03-01',
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(
      result.planning.macrocycles.map((cycle) => [cycle.id, cycle.start_date, cycle.end_date]),
    ).toEqual([
      ['a', '2026-01-01', '2026-03-01'],
      ['b', '2026-03-02', '2026-05-01'],
    ]);
    expect(result.affectedIds).toEqual(['a', 'b']);
  });

  it('allows an update inside free time and reports resulting gaps', () => {
    const source = planning();
    source.macrocycles.push(
      {
        id: 'a',
        name: 'A',
        start_date: '2026-01-01',
        end_date: '2026-02-01',
        objectives: [],
        mesocycles: [],
      },
      {
        id: 'b',
        name: 'B',
        start_date: '2026-03-01',
        end_date: '2026-05-01',
        objectives: [],
        mesocycles: [],
      },
    );

    const result = proposeCycleUpdate(source, 'macro', 'a', {
      end_date: '2026-02-15',
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(findTimelineGaps(result.planning.macrocycles)).toEqual([
      { start_date: '2026-02-16', end_date: '2026-02-28', days: 13 },
    ]);
  });

  it('does not report a gap between consecutive inclusive ranges', () => {
    expect(
      findTimelineGaps([
        { start_date: '2026-04-01', end_date: '2026-04-09' },
        { start_date: '2026-04-10', end_date: '2026-04-20' },
      ]),
    ).toEqual([]);
  });

  it('does not report the unplanned span before the first cycle', () => {
    // Temporada de enero a diciembre con un único macrociclo que arranca en julio:
    // el tramo enero-junio está sin planificar, no es un hueco entre niveles.
    expect(findTimelineGaps([{ start_date: '2026-07-13', end_date: '2026-10-11' }])).toEqual([]);
  });

  it('does not report the unplanned span after the last cycle', () => {
    expect(
      findTimelineGaps([
        { start_date: '2026-01-01', end_date: '2026-01-31' },
        { start_date: '2026-02-01', end_date: '2026-02-28' },
      ]),
    ).toEqual([]);
  });

  it('reports nothing when there are no cycles yet', () => {
    expect(findTimelineGaps([])).toEqual([]);
  });

  it('still reports interior gaps between non-adjacent cycles', () => {
    expect(
      findTimelineGaps([
        { start_date: '2026-03-01', end_date: '2026-03-10' },
        { start_date: '2026-03-21', end_date: '2026-03-31' },
      ]),
    ).toEqual([{ start_date: '2026-03-11', end_date: '2026-03-20', days: 10 }]);
  });

  it('ignores a cycle fully contained in another instead of inventing a gap', () => {
    expect(
      findTimelineGaps([
        { start_date: '2026-03-01', end_date: '2026-03-31' },
        { start_date: '2026-03-05', end_date: '2026-03-10' },
      ]),
    ).toEqual([]);
  });
});
