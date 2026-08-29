// Regresión del BUCLE INFINITO de /season/<seasonSlug>/… (React error 185).
//
// Mecanismo original (todo junto reventaba el error boundary):
//   1. `useActiveSeason` devolvía un objeto literal NUEVO en cada render cuando
//      la activa no estaba en la lista → el `useEffect` del layout, que la tiene
//      en deps, se re-ejecutaba en CADA render.
//   2. Con la lista vacía el destino era `buildSeasonSlug({id:'', name:''})` = ''
//      → `router.replace('/es/season//calendar/programming')`, un slug que
//      tampoco resuelve → replace otra vez → "Maximum update depth exceeded".
//
// Estos tests fijan las tres invariantes: identidad estable, no redirigir nunca
// a un slug que no resuelve, y estado vacío digno para el usuario sin temporadas.

import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  type SeasonRef,
  useActiveSeason,
  useOwnedSeasons,
  useSeasonStore,
} from '@/features/planning/seasons';
import { renderWithProviders, screen } from '@/tests/shared/render';

const replace = vi.fn();
const push = vi.fn();
let currentSlug = 'temporada-2026-2db800';
const currentPathname = '/es/season/temporada-2026-2db800/programming/week';

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    replace,
    push,
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
  }),
  usePathname: () => currentPathname,
  useParams: () => ({ seasonSlug: currentSlug }),
  useSearchParams: () => new URLSearchParams(''),
}));

vi.mock('@/features/auth/api/queries', () => ({
  useAuthMeQuery: () => ({ data: { id: 'user-1' } }),
}));

// El header de visibilidad dispara su propia query; irrelevante para el bucle.
vi.mock('@/features/planning/seasons/components/season-visibility-control', () => ({
  SeasonVisibilityControl: () => null,
}));

import SeasonSlugLayout from '@/app/(app)/season/[seasonSlug]/layout';

const SEASON_A: SeasonRef = { id: 'plan_aaaaaa_1a2b3c', name: 'Temporada A' };

function seed(seasons: SeasonRef[], activeSeasonId: string) {
  useSeasonStore.setState({
    seasons,
    activeSeasonId,
    hydrated: true,
    ownerUserId: 'user-1',
  });
}

beforeEach(() => {
  replace.mockClear();
  push.mockClear();
  currentSlug = 'temporada-2026-2db800';
  useSeasonStore.setState({
    seasons: [],
    activeSeasonId: '',
    hydrated: false,
    ownerUserId: null,
  });
});

describe('SeasonSlugLayout — no puede entrar en bucle de redirects', () => {
  it('usuario SIN temporadas: no navega y muestra el estado vacío', () => {
    seed([], '');

    renderWithProviders(
      <SeasonSlugLayout>
        <div>contenido</div>
      </SeasonSlugLayout>,
    );

    // Antes del fix: replace('/es/season//calendar/programming') en cada render.
    expect(replace).not.toHaveBeenCalled();
    expect(screen.getByTestId('season-empty-state')).toBeInTheDocument();
    expect(screen.queryByText('contenido')).not.toBeInTheDocument();
  });

  it('slug ajeno + activa fantasma: muestra estado no encontrado y permite ir a temporada disponible', () => {
    // La activa apunta a una temporada que ya no está en la lista:
    seed([SEASON_A], 'ya-no-existe');

    const { rerender } = renderWithProviders(
      <SeasonSlugLayout>
        <div>contenido</div>
      </SeasonSlugLayout>,
    );
    for (let i = 0; i < 5; i += 1) {
      rerender(
        <SeasonSlugLayout>
          <div>contenido</div>
        </SeasonSlugLayout>,
      );
    }

    expect(screen.getByText('Temporada no encontrada')).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();

    const fallbackBtn = screen.getByRole('button', {
      name: /Ir a mi temporada activa/i,
    });
    fallbackBtn.click();

    expect(replace).toHaveBeenCalledTimes(1);
    const href = replace.mock.calls[0]?.[0] as string;
    expect(href).toBe('/es/season/temporada-a-1a2b3c/programming/week');
  });

  it('lista aún no hidratada: espera, no redirige a ciegas', () => {
    useSeasonStore.setState({
      seasons: [],
      activeSeasonId: '',
      hydrated: false,
      ownerUserId: 'user-1',
    });

    renderWithProviders(
      <SeasonSlugLayout>
        <div>contenido</div>
      </SeasonSlugLayout>,
    );

    expect(replace).not.toHaveBeenCalled();
    expect(screen.getByText('contenido')).toBeInTheDocument();
  });

  it('slug canónico: ni redirige ni oculta el contenido', () => {
    currentSlug = 'temporada-a-1a2b3c';
    seed([SEASON_A], SEASON_A.id);

    renderWithProviders(
      <SeasonSlugLayout>
        <div>contenido</div>
      </SeasonSlugLayout>,
    );

    expect(replace).not.toHaveBeenCalled();
    expect(screen.getByText('contenido')).toBeInTheDocument();
  });
});

describe('identidad estable de los selectores del season-store', () => {
  it('useActiveSeason devuelve la MISMA referencia entre renders sin temporadas', () => {
    seed([], '');

    const { result, rerender } = renderHook(() => useActiveSeason('user-1'));
    const first = result.current;
    rerender();
    rerender();

    // Antes del fix era un objeto literal nuevo por render → efectos en bucle.
    expect(result.current).toBe(first);
  });

  it('useOwnedSeasons devuelve la MISMA lista vacía si la caché es de otro usuario', () => {
    seed([SEASON_A], SEASON_A.id);

    const { result, rerender } = renderHook(() => useOwnedSeasons('otro-usuario'));
    const first = result.current;
    rerender();

    // zustand v5 no memoiza el selector: un `[]` inline sería una snapshot nueva
    // en cada render y React re-renderizaría sin fin (React error 185).
    expect(result.current).toBe(first);
    expect(result.current).toEqual([]);
  });
});
