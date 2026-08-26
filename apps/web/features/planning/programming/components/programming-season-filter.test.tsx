// El programmingio debe pintar SOLO la temporada de la URL.
//
// Bug que fija este test (reportado en beta 2026-07-27): dos temporadas distintas mostraban
// exactamente los mismos eventos, porque el container llamaba a la query sin el filtro
// `seasonId` y agregaba todo el rango del usuario. El selector de temporada del layout sí
// navegaba y sí sincronizaba el store — el eslabón roto era la query.
//
// Se ejercita el cableado real: el slug híbrido de la URL (`nombre-sufijo de id`) se resuelve
// contra la lista de temporadas del store con `resolveSeasonIdFromSlug` (NO se mockea: es la
// pieza que convierte slug en identificador) y el resultado viaja como filtro server-side.

import { describe, expect, it, vi } from 'vitest';

import { renderWithProviders } from '@/tests/shared/render';

const h = vi.hoisted(() => ({
  slug: '',
  calls: [] as Array<{ params: Record<string, unknown>; enabled: boolean }>,
}));

// Dos temporadas reales del usuario. Los sufijos de id son lo que el slug lleva al final.
const SEASON_A = {
  id: '11111111-1111-4111-8111-aaaaaaaa07afe9',
  name: 'QA repro 400',
};
const SEASON_B = {
  id: '22222222-2222-4222-8222-bbbbbbbb133450',
  name: 'Temporada 2026',
};

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/es/season/programming',
  useSearchParams: () => new URLSearchParams(),
  useParams: () => ({ seasonSlug: h.slug }),
}));

vi.mock('../../seasons/season-store', () => ({
  useOwnedSeasons: () => [SEASON_A, SEASON_B],
  useSubjectSeasons: () => [SEASON_A, SEASON_B],
  useSeasonsHydrated: () => true,
}));

vi.mock('../api/queries', () => ({
  useProgrammingViewQuery: (params: Record<string, unknown>, enabled = true) => {
    h.calls.push({ params, enabled });
    return { data: [], isPending: false, isError: false };
  },
}));

import { ProgrammingContainer } from './programming-container';

function renderConSlug(slug: string) {
  h.slug = slug;
  h.calls = [];
  renderWithProviders(<ProgrammingContainer activeView="programming" />);
  return h.calls.at(-1);
}

describe('ProgrammingContainer · filtro de temporada', () => {
  it('acota la query a la temporada del slug de la URL', () => {
    const call = renderConSlug('qa-repro-400-07afe9');

    expect(call?.params.seasonId).toBe(SEASON_A.id);
    expect(call?.enabled).toBe(true);
  });

  it('⭐ dos temporadas distintas piden datos distintos (el bug: pedían lo mismo)', () => {
    const a = renderConSlug('qa-repro-400-07afe9');
    const b = renderConSlug('temporada-2026-133450');

    expect(a?.params.seasonId).toBe(SEASON_A.id);
    expect(b?.params.seasonId).toBe(SEASON_B.id);
    expect(a?.params.seasonId).not.toBe(b?.params.seasonId);
  });

  it('con un slug que no resuelve NO pide datos, en vez de pintar el rango entero', () => {
    // El layout canonicaliza el slug inválido; hasta entonces, pedir sin filtro mostraría
    // eventos de otras temporadas como si fuesen de esta.
    const call = renderConSlug('temporada-inventada-zzzzzz');

    expect(call?.enabled).toBe(false);
    expect(call?.params.seasonId).toBeUndefined();
  });

  it('el rango UTC sigue viajando junto al filtro', () => {
    const call = renderConSlug('qa-repro-400-07afe9');

    expect(typeof call?.params.fromUtc).toBe('string');
    expect(typeof call?.params.toUtc).toBe('string');
  });
});
