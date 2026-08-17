import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const { review } = vi.hoisted(() => ({
  review: {
    review_token: 'visibility-review:season-sample-1:public',
    target_is_public: true,
    counts: { public_count: 1, private_count: 1, unresolved_count: 1 },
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
}));

vi.mock('../contracts/visibility-review.contract', () => ({
  reviewSeasonVisibility: vi.fn().mockResolvedValue(review),
  resetSeasonVisibility: vi.fn().mockResolvedValue(review),
}));

import { TRAINING_VISIBILITY_KEY } from './use-planning';
import { useVisibilityResetMutation, useVisibilityReviewQuery } from './use-visibility-review';

function wrapper(queryClient: QueryClient) {
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}

describe('visibility review queries', () => {
  it('uses the training visibility key and retains activity details', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const { result } = renderHook(
      () =>
        useVisibilityReviewQuery({
          target: 'season',
          id: 'season-sample-1',
          isPublic: true,
          enabled: true,
        }),
      { wrapper: wrapper(queryClient) },
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.activities).toHaveLength(3);
    expect(
      queryClient.getQueryData([
        ...TRAINING_VISIBILITY_KEY,
        'review',
        'season',
        'season-sample-1',
        true,
      ]),
    ).toBeDefined();
  });

  it('invalidates every affected consumer after reset', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { mutations: { retry: false } },
    });
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries');
    const { result } = renderHook(
      () =>
        useVisibilityResetMutation({
          target: 'season',
          id: 'season-sample-1',
        }),
      { wrapper: wrapper(queryClient) },
    );

    result.current.mutate({
      is_public: true,
      review_token: 'visibility-review:season-sample-1:public',
      reset_descendants: true,
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    for (const queryKey of [
      TRAINING_VISIBILITY_KEY,
      ['season', 'list'],
      ['season'],
      ['plan'],
      ['planning', 'calendar'],
      ['planning', 'programming'],
      ['training-explorer'],
    ]) {
      expect(invalidateQueries).toHaveBeenCalledWith({ queryKey });
    }
  });
});
