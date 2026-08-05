import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { VisibilityReview } from '../api/contracts/visibility-review.contract';

const mocks = vi.hoisted(() => ({
  mutate: vi.fn(),
  resetMutationOptions: null as null | {
    onConflict?: () => void;
    onError?: (error: unknown) => void;
  },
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
    } as VisibilityReview | null,
    isFetching: false,
    isError: false,
    refetch: vi.fn().mockResolvedValue({ isSuccess: true }),
  },
  resetMutation: { mutate: vi.fn(), isPending: false },
}));

vi.mock('next/navigation', () => ({
  useParams: () => ({ seasonSlug: 'sample-1' }),
}));
vi.mock('@/features/planning/seasons', () => ({
  resolveSeasonIdFromSlug: () => 'sample-1',
  useOwnedSeasons: () => [{ id: 'sample-1', name: 'Temporada demo', active_planning_id: 'plan-1' }],
  useActivePlanQuery: () => ({ data: { id: 'plan-1' } }),
  useSeasonVisibilityQuery: () => ({ data: { isPublic: false } }),
  usePlanificationVisibilityQuery: () => ({
    data: { effectiveIsPublic: false },
  }),
}));
vi.mock('../api/queries/use-visibility-review', () => ({
  useVisibilityReviewQuery: () => mocks.reviewQuery,
  useVisibilityResetMutation: (options: {
    onConflict?: () => void;
    onError?: (error: unknown) => void;
  }) => {
    mocks.resetMutationOptions = options;
    return mocks.resetMutation;
  },
}));

import { VisibilityReviewPage } from './visibility-review-page';

describe('VisibilityReviewPage', () => {
  beforeEach(() => {
    mocks.mutate.mockReset();
    mocks.resetMutation.mutate.mockReset();
    mocks.resetMutation.isPending = false;
    mocks.resetMutationOptions = null;
    mocks.reviewQuery.data = {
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
    };
    mocks.reviewQuery.isFetching = false;
    mocks.reviewQuery.isError = false;
    mocks.reviewQuery.refetch.mockResolvedValue({ isSuccess: true });
  });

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

  it('shows loading and disables the flow while the review is fetching', () => {
    const view = render(<VisibilityReviewPage />);
    fireEvent.click(screen.getAllByRole('button', { name: 'Hacer pública' })[0]!);

    mocks.reviewQuery.isFetching = true;
    view.rerender(<VisibilityReviewPage />);

    expect(screen.getByRole('status')).toHaveTextContent('Cargando revisión de visibilidad');
    expect(screen.getAllByRole('button', { name: 'Hacer pública' })[0]).toBeDisabled();
  });

  it('shows the review error without exposing a confirmation action', () => {
    const view = render(<VisibilityReviewPage />);
    fireEvent.click(screen.getAllByRole('button', { name: 'Hacer pública' })[0]!);

    mocks.reviewQuery.data = null;
    mocks.reviewQuery.isError = true;
    view.rerender(<VisibilityReviewPage />);

    expect(screen.getByRole('alert')).toHaveTextContent('No se pudo revisar la visibilidad');
    expect(
      screen.queryByRole('button', { name: 'Cambiar y volver a heredar' }),
    ).not.toBeInTheDocument();
  });

  it('refreshes the review and reopens confirmation after a conflict', async () => {
    render(<VisibilityReviewPage />);
    fireEvent.click(screen.getAllByRole('button', { name: 'Hacer pública' })[0]!);
    expect(mocks.resetMutationOptions?.onConflict).toBeDefined();

    act(() => {
      mocks.resetMutationOptions?.onConflict?.();
    });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(mocks.resetMutation.mutate).not.toHaveBeenCalled();
    expect(mocks.reviewQuery.refetch).toHaveBeenCalled();
    await waitFor(() => expect(screen.getByRole('dialog')).toBeInTheDocument());
  });

  it('disables all confirmation actions while reset is pending', () => {
    const view = render(<VisibilityReviewPage />);

    fireEvent.click(screen.getAllByRole('button', { name: 'Hacer pública' })[0]!);
    mocks.resetMutation.isPending = true;
    view.rerender(<VisibilityReviewPage />);
    expect(screen.getByRole('button', { name: /Cambiar conservando/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cambiar y volver a heredar' })).toBeDisabled();
  });
});
