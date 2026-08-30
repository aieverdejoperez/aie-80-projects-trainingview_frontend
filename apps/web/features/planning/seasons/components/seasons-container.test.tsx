import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
}

function renderWithQueryClient(ui: ReactElement) {
  const queryClient = makeQueryClient();
  return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
}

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
  useSubjectSeasons: () => testState.store.seasons,
  useOwnedSeasons: () => testState.store.seasons,
  useSeasonsHydrated: () => testState.store.hydrated,
  useSeasonsError: () => null,
}));

vi.mock('./seasons-creator', () => ({
  SeasonsCreatorView: () => <div data-testid="seasons-creator" />,
}));

// La rama SIN slug monta el listado real (queries + modales). Aquí se prueba
// SOLO la resolución de ruta, así que se sustituye por un marcador; sus propias
// pruebas viven en `seasons-list.test.tsx`.
vi.mock('./seasons-list', () => ({
  SeasonsListContainer: () => <div data-testid="seasons-list" />,
}));

import { SeasonsContainer } from './seasons-container';

describe('SeasonsContainer route resolution', () => {
  it('mounts the season creator for a resolved slug without requiring ?id', () => {
    renderWithQueryClient(<SeasonsContainer />);

    // sample-1 resuelve vía slug -> seasonId, así que entra en la rama de contenido
    // (SeasonsCreatorContainer), no en el error de "temporada no encontrada".
    expect(screen.getByTestId('seasons-creator')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('keeps a legacy id when the slug cannot be resolved yet', () => {
    testState.params = { seasonSlug: 'legacy-season' };
    testState.search = '?id=legacy-season-id';
    testState.store = { seasons: [], hydrated: true };

    renderWithQueryClient(<SeasonsContainer />);

    // El slug no resuelve contra el store, pero el fallback a ?id= legacy evita el
    // error de "temporada no encontrada" y sigue montando el flujo de contenido.
    expect(screen.getByTestId('seasons-creator')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('does not pass the slug as the season id for an unknown slug', () => {
    testState.params = { seasonSlug: 'missing-season' };
    testState.search = '';
    testState.store = { seasons: [], hydrated: true };

    renderWithQueryClient(<SeasonsContainer />);

    expect(screen.getByRole('alert')).toHaveTextContent('No encontramos esta temporada.');
    expect(screen.queryByTestId('season-detail-container')).not.toBeInTheDocument();
  });

  it('mounts the seasons LIST when the route has no slug (/season/seasons)', () => {
    // La regresión que arregla esta rama: sin slug devolvía el creator, así que
    // /season/seasons acababa en «Aún no hay temporadas» con la lista llena.
    testState.params = { seasonSlug: '' };
    testState.search = '';
    testState.store = { seasons: [], hydrated: true };

    renderWithQueryClient(<SeasonsContainer />);

    expect(screen.getByTestId('seasons-list')).toBeInTheDocument();
    expect(screen.queryByTestId('seasons-creator')).not.toBeInTheDocument();
  });

  it('waits for the season store before reporting an unknown slug', () => {
    testState.params = { seasonSlug: 'planning-anual-triatlon-ample1' };
    testState.search = '';
    testState.store = { seasons: [], hydrated: false };

    renderWithQueryClient(<SeasonsContainer />);

    expect(screen.getByRole('status')).toBeInTheDocument();
  });
});
