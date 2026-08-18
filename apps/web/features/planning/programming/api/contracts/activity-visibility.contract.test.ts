import { describe, expect, it } from 'vitest';
import {
  ActivityVisibilityResponseSchema,
  SetActivityVisibilityRequestSchema,
} from './activity-visibility.contract';

describe('activity visibility contract', () => {
  it('accepts null, true and false with every allowed origin', () => {
    for (const configured of [null, true, false]) {
      for (const resolved_from of ['activity', 'planification', 'season', 'safe_default']) {
        expect(
          ActivityVisibilityResponseSchema.parse({
            activity_id: 'activity-1',
            configured_is_public: configured,
            effective_is_public: configured ?? false,
            resolved_from,
          }).activityId,
        ).toBe('activity-1');
      }
    }
  });

  it('rejects invalid origins and request values', () => {
    expect(() =>
      ActivityVisibilityResponseSchema.parse({
        activity_id: 'activity-1',
        configured_is_public: null,
        effective_is_public: false,
        resolved_from: 'unknown',
      }),
    ).toThrow();
    expect(() => SetActivityVisibilityRequestSchema.parse({ is_public: 'public' })).toThrow();
  });
});
