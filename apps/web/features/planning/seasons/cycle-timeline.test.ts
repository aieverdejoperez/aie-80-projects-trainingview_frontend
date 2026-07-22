import { describe, expect, it, vi } from 'vitest';
import type { PlanningCreator } from './api/contracts/planning-creator.contract';
import { findTimelineGaps, proposeCycleCreation, proposeCycleUpdate } from './cycle-timeline';

vi.stubGlobal('crypto', { randomUUID: () => '99999999-9999-4999-8999-999999999999' });

function planning(): PlanningCreator {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    name: 'Plan',
    sport: 'running',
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
  it('creates on the day after the maximum sibling end up to the inclusive parent limit', () => {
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
    expect(result.planning.macrocycles[1]).toMatchObject({
      start_date: '2026-03-02',
      end_date: '2026-05-01',
    });
  });

  it('splits the final empty sibling when the parent limit is already reached', () => {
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
  });

  it('splits a sibling that has cycle children and clips the children into the new range', () => {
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
    // El mesociclo que sobresalía se recorta con su padre, no se pierde.
    expect(result.planning.macrocycles[0]!.mesocycles[0]!).toMatchObject({
      id: 'm',
      start_date: '2026-01-01',
      end_date: '2026-03-01',
    });
    expect(result.cascades).toEqual([
      {
        level: 'meso',
        macroId: 'a',
        cycleId: 'm',
        start_date: '2026-01-01',
        end_date: '2026-03-01',
      },
    ]);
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
    const mesocycles = result.planning.macrocycles[0]!.mesocycles;
    expect(mesocycles.map((cycle) => [cycle.start_date, cycle.end_date])).toEqual([
      ['2026-07-21', '2026-08-31'],
      ['2026-09-01', '2026-10-12'],
    ]);
    expect(mesocycles[0]!.microcycles[0]!).toMatchObject({
      id: 'micro',
      start_date: '2026-07-21',
      end_date: '2026-08-31',
    });
    expect(result.cascades).toEqual([
      {
        level: 'micro',
        macroId: 'macro',
        mesoId: 'meso',
        cycleId: 'micro',
        start_date: '2026-07-21',
        end_date: '2026-08-31',
      },
    ]);
  });

  it('never cuts before the last session of the sibling being split', () => {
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
              days: [{ id: 'd1', date: '2026-04-10', name: '', notes: '', sessions: [session()] }],
            },
          ],
        },
      ],
    });

    const result = proposeCycleCreation(source, 'macro');

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    // La mitad caería el 2026-03-01, pero hay una sesión el 2026-04-10.
    expect(result.planning.macrocycles.map((cycle) => [cycle.start_date, cycle.end_date])).toEqual([
      ['2026-01-01', '2026-04-10'],
      ['2026-04-11', '2026-05-01'],
    ]);
    const micro = result.planning.macrocycles[0]!.mesocycles[0]!.microcycles[0];
    expect(micro!.end_date).toBe('2026-04-10');
    expect(micro!.days.some((day) => day.date === '2026-04-10' && day.sessions.length === 1)).toBe(
      true,
    );
  });

  it('never drops a child that starts inside the half being freed', () => {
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
    const microcycles = result.planning.macrocycles[0]!.mesocycles[0]!.microcycles;
    expect(microcycles.map((cycle) => [cycle.id, cycle.start_date, cycle.end_date])).toEqual([
      ['x', '2026-01-01', '2026-02-01'],
      ['y', '2026-04-20', '2026-04-20'],
    ]);
  });

  it('clips microcycle days when a new microcycle needs room', () => {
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
              days: [{ id: 'd1', date: '2026-01-02', name: '', notes: '', sessions: [session()] }],
            },
          ],
        },
      ],
    });

    const result = proposeCycleCreation(source, 'micro', { macroId: 'a', mesoId: 'm' });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const microcycles = result.planning.macrocycles[0]!.mesocycles[0]!.microcycles;
    expect(microcycles.map((cycle) => [cycle.start_date, cycle.end_date])).toEqual([
      ['2026-01-01', '2026-01-05'],
      ['2026-01-06', '2026-01-10'],
    ]);
    expect(microcycles[0]!.days).toHaveLength(5);
    expect(microcycles[0]!.days[1]!.sessions).toHaveLength(1);
    // Los microciclos no tienen ciclos descendientes: nada que propagar.
    expect(result.cascades).toEqual([]);
  });

  it('only warns when the very last day of the parent already holds a session', () => {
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
              days: [{ id: 'd1', date: '2026-05-01', name: '', notes: '', sessions: [session()] }],
            },
          ],
        },
      ],
    });

    const result = proposeCycleCreation(source, 'macro');

    expect(result).toMatchObject({ ok: false });
    if (result.ok) return;
    expect(result.message).toContain('no queda ningún día libre');
  });

  it('warns when the sibling occupying the limit lasts a single day', () => {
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

    expect(result).toMatchObject({ ok: false });
    if (result.ok) return;
    expect(result.message).toContain('no queda ningún día libre');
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

    const result = proposeCycleUpdate(source, 'macro', 'a', { end_date: '2026-03-01' });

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

    const result = proposeCycleUpdate(source, 'macro', 'a', { end_date: '2026-02-15' });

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
