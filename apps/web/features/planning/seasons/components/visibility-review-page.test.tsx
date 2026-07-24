import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  mutate: vi.fn(),
  reviewQuery: {
    data: {
      review_token: 'review-token',
      target_is_public: true,
      counts: { public_count: 1, private_count: 1, unresolved_count: 1 },
      planifications: [
        {
          planification_id: 'plan-1',
          name: 'Plan principal',
          counts: { public_count: 1, private_count: 1, unresolved_count: 1 },
          activities: [{ activity_id: 'activity-1', name: 'Rodaje', state: 'public' }],
        },
      ],
    },
    isFetching: false,
    isError: false,
  },
  resetMutation: { mutate: vi.fn(), isPending: false },
}));

vi.mock('next/navigation', () => ({ useParams: () => ({ seasonSlug: 'sample-1' }) }));
vi.mock('@/features/planning/seasons', () => ({
  resolveSeasonIdFromSlug: () => 'sample-1',
  useOwnedSeasons: () => [{ id: 'sample-1', name: 'Temporada demo', active_planning_id: 'plan-1' }],
  useActivePlanQuery: () => ({ data: { id: 'plan-1' } }),
  useSeasonVisibilityQuery: () => ({ data: { isPublic: false } }),
  usePlanificationVisibilityQuery: () => ({ data: { effectiveIsPublic: false } }),
}));
vi.mock('../api/queries/use-visibility-review', () => ({
  useVisibilityReviewQuery: () => mocks.reviewQuery,
  useVisibilityResetMutation: () => mocks.resetMutation,
}));

import { VisibilityReviewPage } from './visibility-review-page';

describe('VisibilityReviewPage', () => {
  it('cancels without invoking reset and submits the reviewed token', () => {
    render(<VisibilityReviewPage />);

    fireEvent.click(screen.getAllByRole('button', { name: 'Hacer pública' })[0]!);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(mocks.resetMutation.mutate).not.toHaveBeenCalled();

    fireEvent.click(screen.getAllByRole('button', { name: 'Hacer pública' })[0]!);
    fireEvent.click(screen.getByRole('button', { name: 'Cambiar y volver a heredar' }));
    expect(mocks.resetMutation.mutate).toHaveBeenCalledWith({
      is_public: true,
      review_token: 'review-token',
      reset_descendants: true,
    });
  });

  it('disables all confirmation actions while reset is pending', () => {
    const view = render(<VisibilityReviewPage />);

    fireEvent.click(screen.getAllByRole('button', { name: 'Hacer pública' })[0]!);
    mocks.resetMutation.isPending = true;
    view.rerender(<VisibilityReviewPage />);
    expect(screen.getByRole('button', { name: 'Cambiar conservando' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cambiar y volver a heredar' })).toBeDisabled();
    mocks.resetMutation.isPending = false;
  });
});
