// Tests del view StepDeportesView (R004.C020) — props mock directas, sin red.
//
// Lo que vigilan, y por qué: esta pantalla es el primer contacto del atleta con el
// producto y hasta 2026-07 le enseñaba ocho deportes escritos a mano que no eran el
// catálogo. Ahora la lista llega por props desde `useSportsQuery`, así que lo que hay
// que sostener es (1) que pinta lo que le den y nada más, (2) que un deporte sin
// modalidades se puede elegir igual, (3) que el pictograma y el color salen del propio
// deporte y nunca de otro, y (4) que cargando o caído el catálogo la pantalla NO se
// queda en blanco ni revienta.

import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { renderWithProviders, screen } from '@/tests/shared/render';

import { StepDeportesView } from './step-deportes-view';
import type { StepDeportesViewProps } from './step-deportes-view-props';

// El WizardShell que envuelve el paso navega con el router de la app; en jsdom no hay
// ninguno montado. Se mockea solo el router: todo lo demás (i18n, presentación del
// deporte) corre de verdad, que es justo lo que estos tests vigilan.
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    prefetch: vi.fn(),
  }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

/**
 * Color del catálogo YA RESUELTO por `sportColor()` — que es lo que recibe la vista.
 * Se escribe en `rgb()` y no en hexadecimal porque jsdom normaliza cualquier color a
 * `rgb()` al leerlo del `style`: comparar contra la forma canónica evita un test frágil.
 * La conversión `colorHex`→color/neutro tiene sus propios tests en `sport-options.test.ts`
 * y en `sport-presentation.test.ts`; aquí ya llega resuelta.
 */
const RUNNING_COLOR = 'rgb(30, 130, 76)';
const INDOOR_COLOR = 'rgb(207, 95, 19)';

/**
 * Tres deportes REALES del catálogo de beta. `trailrunning` va sin `colorHex` (neutro) y
 * es además uno de los dos que hoy no tienen ninguna modalidad: aquí debe poder elegirse.
 */
const SPORTS: StepDeportesViewProps['sports'] = [
  { code: 'running', name: 'Running', color: RUNNING_COLOR },
  { code: 'ciclismo-indoor', name: 'Ciclismo indoor', color: INDOOR_COLOR },
  {
    code: 'trailrunning',
    name: 'Trailrunning',
    color: 'var(--color-text-strong)',
  },
];

function makeProps(overrides: Partial<StepDeportesViewProps> = {}): StepDeportesViewProps {
  return {
    sports: SPORTS,
    catalogPending: false,
    catalogError: false,
    catalogEmpty: false,
    onRetryCatalog: vi.fn(),
    selected: [],
    primary: null,
    suggestedSportNames: [],
    errorEmpty: false,
    saving: false,
    canProceed: false,
    onToggle: vi.fn(),
    onMakePrimary: vi.fn(),
    onApplyAiSuggestion: vi.fn(),
    onNext: vi.fn(),
    ...overrides,
  };
}

describe('StepDeportesView (R004.C020) · la lista es la del catálogo', () => {
  it('pinta un deporte por entrada del catálogo, con su nombre servido', () => {
    renderWithProviders(<StepDeportesView {...makeProps()} />);
    expect(screen.getByText('Running')).toBeInTheDocument();
    // El catálogo real sirve `ciclismo-indoor` como DEPORTE. La lista vieja lo escondía
    // como una modalidad de ciclismo y el atleta no podía elegirlo.
    expect(screen.getByText('Ciclismo indoor')).toBeInTheDocument();
    // Y no aparece nada que el catálogo no traiga (la lista vieja ofrecía `hiking`).
    expect(screen.queryByText(/senderismo/i)).toBeNull();
  });

  it('el contador refleja el tamaño del catálogo, no un 8 escrito a mano', () => {
    renderWithProviders(<StepDeportesView {...makeProps({ selected: ['running'] })} />);
    expect(screen.getByText(/1.*3/)).toBeInTheDocument();
  });

  it('un deporte SIN modalidades se puede seleccionar como cualquier otro', async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();
    renderWithProviders(<StepDeportesView {...makeProps({ onToggle })} />);
    await user.click(screen.getByRole('button', { name: /Trailrunning/i }));
    expect(onToggle).toHaveBeenCalledWith('trailrunning');
  });

  it('cada deporte lleva SU pictograma y SU color, nunca el de otro', () => {
    const { container } = renderWithProviders(<StepDeportesView {...makeProps()} />);
    const running = container.querySelector('[data-sport="running"]');
    const indoor = container.querySelector('[data-sport="ciclismo-indoor"]');
    const trail = container.querySelector('[data-sport="trailrunning"]');

    expect(running?.getAttribute('data-sport-glyph')).toBe('running');
    expect(indoor?.getAttribute('data-sport-glyph')).toBe('cycling');
    expect(trail?.getAttribute('data-sport-glyph')).toBe('trail');
    // El color inline es el del propio deporte; el que no tiene, va con el token neutro.
    expect(running?.getAttribute('style')).toContain(RUNNING_COLOR);
    expect(indoor?.getAttribute('style')).toContain(INDOOR_COLOR);
    // Sin color en el catálogo: token neutro, jamás el color del deporte de al lado.
    expect(trail?.getAttribute('style')).toContain('--color-text-strong');
    expect(trail?.getAttribute('style')).not.toContain(RUNNING_COLOR);
  });

  it('un `code` que el frontend no conoce se pinta genérico, no disfrazado de otro', () => {
    const { container } = renderWithProviders(
      <StepDeportesView
        {...makeProps({
          sports: [{ code: 'padel', name: 'Pádel', color: 'var(--color-text-strong)' }],
        })}
      />,
    );
    expect(container.querySelector('[data-sport="padel"]')?.getAttribute('data-sport-glyph')).toBe(
      'generic',
    );
  });
});

describe('StepDeportesView (R004.C020) · carga y error son estados, no excepciones', () => {
  it('mientras carga el catálogo pinta esqueletos, no una pantalla en blanco', () => {
    renderWithProviders(<StepDeportesView {...makeProps({ catalogPending: true, sports: [] })} />);
    expect(screen.getByRole('status')).toBeInTheDocument();
    // La cabecera del paso sigue ahí: el wizard no desaparece mientras espera.
    expect(screen.getByRole('heading', { name: /¿Qué deportes practicas\?/i })).toBeInTheDocument();
  });

  it('si el catálogo falla lo dice y ofrece reintentar', async () => {
    const user = userEvent.setup();
    const onRetryCatalog = vi.fn();
    renderWithProviders(
      <StepDeportesView {...makeProps({ catalogError: true, sports: [], onRetryCatalog })} />,
    );
    expect(screen.getByText(/No hemos podido cargar el catálogo de deportes/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Reintentar/i }));
    expect(onRetryCatalog).toHaveBeenCalledOnce();
  });

  it('un catálogo vacío se anuncia; no se deja una rejilla muda', () => {
    renderWithProviders(<StepDeportesView {...makeProps({ catalogEmpty: true, sports: [] })} />);
    expect(screen.getByText(/no hay ningún deporte disponible/i)).toBeInTheDocument();
  });
});

describe('StepDeportesView (R004.C020) · sugerencia SIKU', () => {
  it('no se pinta si ninguno de los deportes sugeridos existe en el catálogo', () => {
    renderWithProviders(<StepDeportesView {...makeProps({ suggestedSportNames: [] })} />);
    expect(screen.queryByRole('button', { name: /Aplicar sugerencia/i })).toBeNull();
  });

  it('nombra los deportes que va a aplicar, con el nombre del catálogo', () => {
    renderWithProviders(
      <StepDeportesView {...makeProps({ suggestedSportNames: ['Running', 'Gimnasio'] })} />,
    );
    expect(screen.getByText(/Running \+ Gimnasio/)).toBeInTheDocument();
  });
});
