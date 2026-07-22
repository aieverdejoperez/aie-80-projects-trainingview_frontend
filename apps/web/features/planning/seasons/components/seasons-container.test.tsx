import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const testState = vi.hoisted(() => ({
  params: { seasonSlug: 'planning-anual-triatlon-ample1' },
  search: '',
  store: {
    seasons: [
      {
        id: 'sample-1',
        name: 'Planning anual triatlón 2026',
        sport: 'triathlon',
      },
    ],
    hydrated: true,
  },
}));

vi.mock('next/navigation', () => ({
  useParams: () => testState.params,
  useSearchParams: () => new URLSearchParams(testState.search),
}));

vi.mock('../season-store', () => ({
  useSeasonStore: (selector: (state: typeof testState.store) => unknown) =>
    selector(testState.store),
}));

vi.mock('@/components/seasons/siku-plan-chat', () => ({
  SikuPlanChat: () => null,
}));

vi.mock('./season-detail-container', () => ({
  SeasonDetailContainer: ({ id }: { id: string }) => (
    <div data-testid="season-detail-container">{id}</div>
  ),
}));

vi.mock('./seasons-creator', () => ({
  SeasonsCreatorView: () => <div data-testid="seasons-creator" />,
}));

import { SeasonsContainer } from './seasons-container';

describe('SeasonsContainer route resolution', () => {
  it('mounts the active-season detail without requiring ?id', () => {
    render(<SeasonsContainer />);

    expect(screen.getByTestId('season-detail-container')).toHaveTextContent('sample-1');
    expect(screen.queryByTestId('seasons-creator')).not.toBeInTheDocument();
  });

  it('keeps a legacy id when the slug cannot be resolved yet', () => {
    testState.params = { seasonSlug: 'legacy-season' };
    testState.search = '?id=legacy-season-id';
    testState.store = { seasons: [], hydrated: true };

    render(<SeasonsContainer />);

    expect(screen.getByTestId('season-detail-container')).toHaveTextContent('legacy-season-id');
  });

  it('does not pass the slug as the season id for an unknown slug', () => {
    testState.params = { seasonSlug: 'missing-season' };
    testState.search = '';
    testState.store = { seasons: [], hydrated: true };

    render(<SeasonsContainer />);

    expect(screen.getByRole('alert')).toHaveTextContent('No encontramos esta temporada.');
    expect(screen.queryByTestId('season-detail-container')).not.toBeInTheDocument();
  });

  it('waits for the season store before reporting an unknown slug', () => {
    testState.params = { seasonSlug: 'planning-anual-triatlon-ample1' };
    testState.search = '';
    testState.store = { seasons: [], hydrated: false };

    render(<SeasonsContainer />);

    expect(screen.getByRole('status')).toHaveTextContent('Cargando temporada…');
  });
});
