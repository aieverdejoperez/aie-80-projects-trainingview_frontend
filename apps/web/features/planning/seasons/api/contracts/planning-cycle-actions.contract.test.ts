import { describe, expect, it } from 'vitest';

import {
  CreateSessionPlanRequestSchema,
  CycleScheduleBulkRequestSchema,
  UpdateMicrocycleRequestSchema,
  UpdateSessionPlanRequestSchema,
} from './planning-cycle-actions.contract';

describe('planning tree action contracts', () => {
  it('accepts a non-negative target_tss update', () => {
    expect(UpdateMicrocycleRequestSchema.parse({ target_tss: 420 })).toEqual({
      target_tss: 420,
    });
  });

  it('rejects a negative target_tss update', () => {
    expect(() => UpdateMicrocycleRequestSchema.parse({ target_tss: -1 })).toThrow();
  });

  it('accepts the basic TV-779 session plan payload', () => {
    expect(() =>
      CreateSessionPlanRequestSchema.parse({
        name: 'Long run',
        type: 'training',
        date: '2026-01-03',
        duration_min: 120,
        intensity: 'moderate',
        category: 'sport',
        sport_discipline_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      }),
    ).not.toThrow();
  });

  it('allows the backend to infer a discipline when creating a session plan', () => {
    expect(() =>
      CreateSessionPlanRequestSchema.parse({
        name: 'Long run',
        type: 'training',
        date: '2026-01-03',
        duration_min: 120,
      }),
    ).not.toThrow();
  });

  it('allows partial session plan updates', () => {
    expect(UpdateSessionPlanRequestSchema.parse({ intensity: 'high' })).toEqual({
      intensity: 'high',
    });
  });

  it('accepts athlete-configured zone and subzone codes', () => {
    const parsed = CreateSessionPlanRequestSchema.parse({
      name: 'Threshold intervals',
      type: 'training',
      date: '2026-01-03',
      duration_min: 60,
      sport_discipline_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      zones: [
        { zone: 'Z0A', minutes: 15 },
        { zone: 'Z3B', minutes: 45 },
      ],
    });

    expect(parsed.zones).toEqual([
      { zone: 'Z0A', minutes: 15 },
      { zone: 'Z3B', minutes: 45 },
    ]);
  });

  it('rejects zone labels that are not snapshot codes', () => {
    expect(() =>
      CreateSessionPlanRequestSchema.parse({
        name: 'Invalid zones',
        type: 'training',
        date: '2026-01-03',
        duration_min: 60,
        zones: [{ zone: 'threshold', minutes: 60 }],
      }),
    ).toThrow();
  });

  it('accepts an atomic schedule change with an update and a creation', () => {
    const parsed = CycleScheduleBulkRequestSchema.parse({
      level: 'macro',
      cycles: [
        {
          id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
          create: false,
          name: 'Base',
          start_date: '2026-01-01',
          end_date: '2026-07-01',
        },
        {
          id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
          create: true,
          name: 'Competición',
          start_date: '2026-07-01',
          end_date: '2027-01-01',
        },
      ],
    });

    expect(parsed.cycles).toHaveLength(2);
  });
});
