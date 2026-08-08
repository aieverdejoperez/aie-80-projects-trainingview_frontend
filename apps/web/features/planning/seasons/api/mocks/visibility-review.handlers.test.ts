import { setupServer } from 'msw/node';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const server = setupServer();

beforeAll(async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = 'http://localhost/api/v1';
  const { visibilityReviewHandlers } = await import('./visibility-review.handlers');
  server.use(...visibilityReviewHandlers);
  server.listen({ onUnhandledRequest: 'error' });
});

afterAll(() => {
  server.close();
  process.env.NEXT_PUBLIC_API_BASE_URL = undefined;
});

describe('visibility review MSW handlers', () => {
  it('returns counts and activity details for a season', async () => {
    const response = await fetch(
      'http://localhost/api/v1/season/sample-1/visibility/review?is_public=true',
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.review_token).toBe('visibility-review:sample-1:public');
    expect(body.counts).toEqual({
      public_count: 2,
      private_count: 2,
      unresolved_count: 2,
    });
    expect(body.planifications[0].activities).toHaveLength(3);
  });

  it('keeps overrides when confirmed with reset_descendants false', async () => {
    const response = await fetch(
      'http://localhost/api/v1/planification/plan-sample-1/visibility/reset',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          is_public: true,
          review_token: 'visibility-review:plan-sample-1:public',
          reset_descendants: false,
        }),
      },
    );

    expect(response.status).toBe(200);
    const review = await fetch(
      'http://localhost/api/v1/planification/plan-sample-1/visibility/review?is_public=true',
    );
    expect((await review.json()).counts).toEqual({
      public_count: 1,
      private_count: 1,
      unresolved_count: 1,
    });
  });

  it('clears only descendant exceptions and makes a stale token safe', async () => {
    const stale = await fetch('http://localhost/api/v1/season/sample-1/visibility/reset', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        is_public: false,
        review_token: 'old-token',
        reset_descendants: true,
      }),
    });
    expect(stale.status).toBe(409);

    const reset = await fetch('http://localhost/api/v1/season/sample-1/visibility/reset', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        is_public: true,
        review_token: 'visibility-review:sample-1:public',
        reset_descendants: true,
      }),
    });
    expect(reset.status).toBe(200);
    expect((await reset.json()).counts).toEqual({
      public_count: 0,
      private_count: 0,
      unresolved_count: 2,
    });
  });
});
