import { describe, expect, it } from 'vitest';
import { dedupeExplorerItems } from '../../components/training-explorer-view-props';
import { ActivityReadSchema } from './activity-read.contract';
import { PlanificationReadSchema } from './planification-read.contract';
import { SeasonReadSchema } from './season-read.contract';
import {
  TrainingReadScopeSchema,
  normalizeOwnerUserId,
  normalizeTrainingScope,
  toTrainingSearchParams,
} from './training-scope.contract';

describe('training explorer contracts', () => {
  it('defaults missing scope to own and rejects unknown scopes', () => {
    expect(normalizeTrainingScope(undefined)).toBe('own');
    expect(normalizeTrainingScope('PUBLIC')).toBe('public');
    expect(() => TrainingReadScopeSchema.parse('private')).toThrow();
  });

  it('keeps public projections free of sensitive fields', () => {
    const activity = ActivityReadSchema.parse({
      id: 'ffffffff-ffff-4fff-8fff-ffffffffffff',
      name: 'Sesión pública',
      sport: 'cycling',
      start_at_utc: '2026-07-29T07:00:00Z',
      access_mode: 'public',
      summary: 'Resumen público',
    });
    expect(activity).not.toHaveProperty('raw_input');
    expect(activity).not.toHaveProperty('measurements');
  });

  it('does not expose a private parent in a public planification', () => {
    const planification = PlanificationReadSchema.parse({
      id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
      name: 'Planificación pública',
      access_mode: 'public',
      cycles: [],
    });
    expect(planification).not.toHaveProperty('season_id');
    expect(planification).not.toHaveProperty('season_name');
  });

  it('validates owner/public unions and rejects sensitive fields', () => {
    expect(
      SeasonReadSchema.parse({
        id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        name: 'Temporada',
        sport: 'running',
        start_date: '2026-01-01',
        end_date: '2026-12-31',
        access_mode: 'owner',
        owner_user_id: '11111111-1111-4111-8111-111111111111',
        status: 'active',
      }).access_mode,
    ).toBe('owner');
    expect(() =>
      ActivityReadSchema.parse({
        id: 'ffffffff-ffff-4fff-8fff-ffffffffffff',
        name: 'Pública',
        sport: 'cycling',
        start_at_utc: '2026-07-29T07:00:00Z',
        access_mode: 'public',
        summary: 'ok',
        measurements: [],
        result: 'secret',
      }),
    ).toThrow();
  });

  it('normalizes owner filters and deduplicates all scope', () => {
    expect(normalizeOwnerUserId('not-a-uuid')).toBeUndefined();
    expect(
      toTrainingSearchParams({
        scope: 'public',
        ownerUserId: '11111111-1111-4111-8111-111111111111',
        cursor: 'page-2',
      }),
    ).toMatchObject({
      scope: 'public',
      owner_user_id: '11111111-1111-4111-8111-111111111111',
      cursor: 'page-2',
    });
    const items = dedupeExplorerItems([
      { id: 'a', name: 'Pública', access_mode: 'public' } as never,
      { id: 'a', name: 'Propia', access_mode: 'owner' } as never,
    ]);
    expect(items).toHaveLength(1);
    expect(items[0]?.access_mode).toBe('owner');
  });
});
