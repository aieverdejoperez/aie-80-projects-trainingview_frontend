import { describe, expect, it } from 'vitest';

import { VisibilityResetRequestSchema, VisibilityReviewSchema } from './visibility-review.contract';

describe('visibility review contracts', () => {
  it('parses aggregate and activity-level exception details', () => {
    const result = VisibilityReviewSchema.parse({
      review_token: 'review-1',
      target_is_public: false,
      counts: { public_count: 1, private_count: 2, unresolved_count: 1 },
      planifications: [
        {
          planification_id: 'plan-1',
          name: 'Plan principal',
          counts: { public_count: 1, private_count: 2, unresolved_count: 1 },
          activities: [
            { activity_id: 'activity-1', name: 'Rodaje', state: 'public' },
            { activity_id: 'activity-2', name: 'Series', state: 'private' },
            {
              activity_id: 'activity-3',
              name: 'Incoherente',
              state: 'unresolved',
            },
          ],
        },
      ],
    });

    expect(result.review_token).toBe('review-1');
    expect(result.planifications[0]?.activities[2]?.state).toBe('unresolved');
  });

  it('rejects reset payload with an empty token or unknown fields', () => {
    expect(() =>
      VisibilityResetRequestSchema.parse({
        is_public: true,
        review_token: '',
        reset_descendants: true,
      }),
    ).toThrow();
    expect(() =>
      VisibilityResetRequestSchema.parse({
        is_public: true,
        review_token: 'valid',
        reset_descendants: true,
        descendant_ids: ['activity-1'],
      }),
    ).toThrow();
  });
});
