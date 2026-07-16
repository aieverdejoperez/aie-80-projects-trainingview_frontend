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

  it('warns instead of shrinking a sibling that has cycle children', () => {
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
          end_date: '2026-02-01',
          objectives: [],
          microcycles: [],
        },
      ],
    });

    const result = proposeCycleCreation(source, 'macro');

    expect(result).toMatchObject({ ok: false });
    if (result.ok) return;
    expect(result.message).toContain('contiene hijos');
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
    expect(
      findTimelineGaps(source.start_date, source.end_date, result.planning.macrocycles),
    ).toEqual([{ start_date: '2026-02-16', end_date: '2026-02-28', days: 13 }]);
  });

  it('does not report a gap between consecutive inclusive ranges', () => {
    expect(
      findTimelineGaps('2026-04-01', '2026-04-20', [
        { start_date: '2026-04-01', end_date: '2026-04-09' },
        { start_date: '2026-04-10', end_date: '2026-04-20' },
      ]),
    ).toEqual([]);
  });
});
