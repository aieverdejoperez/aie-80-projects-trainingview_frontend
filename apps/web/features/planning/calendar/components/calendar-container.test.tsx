// Test del container — reproduce el render real de /es/season/calendar.
// Mockea la query de eventos (único endpoint de calendario), el store de temporadas (que
// gobierna el gate de estado vacío) y next/navigation, para ejercer EXACTAMENTE el árbol que
// crashea en producción con
// `React.Children.only expected to receive a single React element child.`

import { describe, expect, it, vi } from 'vitest';

import { renderWithProviders, screen } from '@/tests/shared/render';

import calendarViewFx from '../api/mocks/fixtures/calendar-view.json';

// ── next/navigation ───────────────────────────────────────────────────────────
const searchParams = new URLSearchParams();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/es/season/calendar',
  useSearchParams: () => searchParams,
  useParams: () => ({}),
}));

// ── store de temporadas (gate del estado vacío) ───────────────────────────────
vi.mock('../../seasons/season-store', () => ({
  useOwnedSeasons: () => [{ id: 'season-1', name: 'Temporada 2026' }],
  useSeasonsHydrated: () => true,
}));

// ── queries ─────────────────────────────────────────────────────────────────--
vi.mock('../api/queries', () => ({
  useCalendarViewQuery: () => ({
    data: calendarViewFx,
    isPending: false,
    isError: false,
  }),
}));

import { CalendarContainer } from './calendar-container';

describe('CalendarContainer', () => {
  it('renderiza la pantalla del calendario sin lanzar React.Children.only', () => {
    renderWithProviders(<CalendarContainer />);
    expect(screen.getByText('Resumen de temporada')).toBeInTheDocument();
  });

  it('muestra el mes en mayúsculas y SIN la preposición "de"', () => {
    // El patrón es-ES de Intl con { month:'long', year:'numeric' } produce
    // "junio de 2026". El diseño pide "JUNIO 2026": mes y año se formatean por
    // separado. Este test fija el formato para que no vuelva a colarse el "de".
    renderWithProviders(<CalendarContainer />);

    const label = screen.getByText(
      /\b(ENERO|FEBRERO|MARZO|ABRIL|MAYO|JUNIO|JULIO|AGOSTO|SEPTIEMBRE|OCTUBRE|NOVIEMBRE|DICIEMBRE)\s\d{4}\b/,
    );

    expect(label).toBeInTheDocument();
    expect(label.textContent).not.toMatch(/\sde\s/);
    expect(label.textContent).toBe(label.textContent?.toUpperCase());
  });
});
