import { describe, expect, it } from 'vitest';
import {
  PlanificationVisibilityResponseSchema,
  SetPlanificationVisibilityRequestSchema,
} from './planification-visibility.contract';

describe('planification visibility contract', () => {
  it.each([null, false, true])('accepts configured_is_public=%s', (configured) => {
    expect(
      PlanificationVisibilityResponseSchema.parse({
        planification_id: 'plan-1',
        configured_is_public: configured,
        effective_is_public: configured ?? false,
      }),
    ).toMatchObject({
      planificationId: 'plan-1',
      configuredIsPublic: configured,
    });
  });

  it('rejects an invalid response', () => {
    expect(() =>
      PlanificationVisibilityResponseSchema.parse({
        planification_id: 'plan-1',
        configured_is_public: 'public',
        effective_is_public: true,
      }),
    ).toThrow();
  });

  it('accepts null in the request to restore inheritance', () => {
    expect(SetPlanificationVisibilityRequestSchema.parse({ is_public: null })).toEqual({
      is_public: null,
    });
  });
});
