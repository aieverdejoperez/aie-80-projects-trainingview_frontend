// Test del container — reproduce el render real de /es/season/programming.
// Mockea la query de eventos (único endpoint de programmingio), el store de temporadas (que
// gobierna el gate de estado vacío) y next/navigation, para ejercer EXACTAMENTE el árbol que
// crashea en producción con
// `React.Children.only expected to receive a single React element child.`

import { describe, expect, it, vi } from 'vitest';

import { renderWithProviders, screen } from '@/tests/shared/render';

import programmingViewFx from '../api/mocks/fixtures/programming-view.json';

// ── next/navigation ───────────────────────────────────────────────────────────
const searchParams = new URLSearchParams();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/es/season/programming',
  useSearchParams: () => searchParams,
  useParams: () => ({}),
}));

// ── store de temporadas (gate del estado vacío) ───────────────────────────────
vi.mock('../../seasons/season-store', () => ({
  useOwnedSeasons: () => [{ id: 'season-1', name: 'Temporada 2026' }],
  useSubjectSeasons: () => [{ id: 'season-1', name: 'Temporada 2026' }],
  useSeasonsHydrated: () => true,
}));

// ── queries ─────────────────────────────────────────────────────────────────--
vi.mock('../api/queries', () => ({
  useProgrammingViewQuery: () => ({
    data: programmingViewFx,
    isPending: false,
    isError: false,
  }),
}));

import { ProgrammingContainer } from './programming-container';

describe('ProgrammingContainer', () => {
  it('renderiza la pantalla del programmingio sin lanzar React.Children.only', () => {
    renderWithProviders(<ProgrammingContainer />);
  });

  it('muestra el mes en mayúsculas y SIN la preposición "de"', () => {
    // El patrón es-ES de Intl con { month:'long', year:'numeric' } produce
    // "junio de 2026". El diseño pide "JUNIO 2026": mes y año se formatean por
    // separado. Este test fija el formato para que no vuelva a colarse el "de".
    renderWithProviders(<ProgrammingContainer />);

    const label = screen.getByText(
      /\b(ENERO|FEBRERO|MARZO|ABRIL|MAYO|JUNIO|JULIO|AGOSTO|SEPTIEMBRE|OCTUBRE|NOVIEMBRE|DICIEMBRE)\s\d{4}\b/,
    );

    expect(label).toBeInTheDocument();
    expect(label.textContent).not.toMatch(/\sde\s/);
    expect(label.textContent).toBe(label.textContent?.toUpperCase());
  });
});
