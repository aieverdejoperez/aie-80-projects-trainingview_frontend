import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HTTPError } from 'ky';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ROUTES } from '@/lib/routes/gen';
import { renderWithProviders } from '@/tests/shared/render';
import { withSeasonSlug } from '../lib/season-slug';

// ─── Fixtures y estado mutable de los mocks ──────────────────────────────────

const SEASON_SLUG = 'planning-anual-triatlon-ample1';

function makeHttpError(status: number, statusText: string) {
  return new HTTPError(
    new Response(null, { status, statusText }),
    new Request('http://localhost/plan/missing-plan'),
    {} as never,
  );
}

function queryStub(overrides: Record<string, unknown> = {}) {
  return {
    data: undefined,
    isLoading: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
    ...overrides,
  };
}

function mutationStub() {
  return {
    mutate: vi.fn(),
    isPending: false,
    isError: false,
    error: null,
    reset: vi.fn(),
  };
}

const testState = vi.hoisted(() => ({
  params: {
    seasonSlug: 'planning-anual-triatlon-ample1',
    planId: 'missing-plan',
  } as Record<string, string>,
  push: vi.fn(),
  planDetail: {} as Record<string, unknown>,
  versions: {} as Record<string, unknown>,
}));

// `noop` no puede venir de un import: `vi.mock`/`vi.hoisted` se ejecutan ANTES de los
// imports del fichero, y usarlo ahí revienta con «Cannot access before initialization».
// Se declara dentro de un `vi.hoisted`, que sí viaja arriba con ellos.
const noop = vi.hoisted(() => () => {
  /* el test no ejercita este callback */
});

const planningState = vi.hoisted(() => {
  const state = {
    active: {
      id: 'plan-store',
      name: 'Planificación v1',
      sport: 'triathlon',
      start_date: '2026-01-01',
      end_date: '2026-12-31',
    },
    past: [] as unknown[],
    future: [] as unknown[],
    isDirty: false,
    renamePlanning: noop,
    setSport: noop,
    setRange: noop,
    undo: noop,
    redo: noop,
    hydratePlanning: noop,
    setActivePlanning: noop,
  };
  return state;
});

vi.mock('next/navigation', () => ({
  useParams: () => testState.params,
  useRouter: () => ({ push: testState.push, replace: testState.push }),
  // Sin sujeto en la URL = el propio usuario (`lib/coaching/subject.ts`), que es el caso
  // que este test cubre: el board lee de aquí a quién se está mirando.
  useSearchParams: () => new URLSearchParams(),
  // `usePathname` NO estaba, y por eso los cinco tests de este fichero fallaban: el mock
  // sustituye el módulo ENTERO, así que lo que no se declara aquí deja de existir para
  // todo el árbol montado — y `renderWithProviders` monta `LocaleProvider`, que lo llama
  // para saber el idioma de la URL. El fallo no tenía nada que ver con lo que el test
  // comprueba, que es lo que lo hacía difícil de leer.
  usePathname: () => '/es/season/temporada/plan',
}));

vi.mock('../api/queries', () => ({
  usePlanDetailQuery: () => testState.planDetail,
  usePlanVersionsQuery: () => testState.versions,
  useUpdatePlanMutation: () => mutationStub(),
  useActivatePlanMutation: () => mutationStub(),
  useCreatePlanMutation: () => mutationStub(),
}));

vi.mock('../season-store', () => ({
  useActiveSeason: () => ({
    id: 'season-1',
    name: 'Planning anual triatlón 2026',
    sport: 'triathlon',
  }),
}));

vi.mock('../store', () => {
  const usePlanningCreatorStore = (selector: (s: typeof planningState) => unknown) =>
    selector(planningState);
  usePlanningCreatorStore.getState = () => planningState;
  return { usePlanningCreatorStore };
});

vi.mock('../use-planning-persistence', () => ({
  usePlanningPersistence: () => ({
    status: 'idle',
    error: null,
    savePlan: noop,
    createMacrocycle: noop,
  }),
}));

// Paneles pesados (gráficas, editor drag&drop): irrelevantes para los estados de error.
vi.mock('./planning-chart-frame', () => ({ PlanningChartFrame: () => null }));
vi.mock('./planning-editor', () => ({ PlanningEditor: () => null }));
vi.mock('./season-roadmap', () => ({ SeasonRoadmap: () => null }));
vi.mock('./volume-time-sheet', () => ({ VolumeTimeSheet: () => null }));
vi.mock('./reorderable-panel', () => ({
  ReorderablePanel: ({
    children,
    actions,
  }: { children: React.ReactNode; actions?: React.ReactNode }) => (
    <div data-testid="mock-panel">
      {actions}
      {children}
    </div>
  ),
  usePanelOrder: () => ({ order: ['roadmap'], move: noop }),
}));

import { SeasonsCreatorView } from './seasons-creator';

describe('SeasonsCreatorView — estados de error del detalle de plan', () => {
  beforeEach(() => {
    testState.params = { seasonSlug: SEASON_SLUG, planId: 'missing-plan' };
    testState.push = vi.fn();
    testState.versions = queryStub({
      data: {
        plannings: [
          {
            id: 'plan-active',
            name: 'Planificación principal',
            is_active: true,
          },
        ],
      },
    });
  });

  it('un 404 del plan muestra el estado "no existe" con acción hacia el plan activo', async () => {
    testState.planDetail = queryStub({
      isError: true,
      error: makeHttpError(404, 'Not Found'),
    });

    renderWithProviders(<SeasonsCreatorView userId="user-1" />);

    expect(screen.getByRole('alert')).toHaveTextContent('Este plan no existe o fue eliminado.');
    // Sin Reintentar: reintentar un 404 es un botón que jamás funcionará.
    expect(screen.queryByRole('button', { name: /Reintentar/ })).not.toBeInTheDocument();

    const action = screen.getByRole('button', {
      name: 'Ir a la planificación activa',
    });
    await userEvent.click(action);

    const expected = withSeasonSlug(ROUTES.app.season.bySeason.plan('es'), SEASON_SLUG);
    expect(testState.push).toHaveBeenCalledWith(expected, undefined);
  });

  it('un 404 sin plan activo ofrece ir al listado de planes', async () => {
    testState.planDetail = queryStub({
      isError: true,
      error: makeHttpError(404, 'Not Found'),
    });
    testState.versions = queryStub({
      data: {
        plannings: [{ id: 'plan-1', name: 'Planificación v1', is_active: false }],
      },
    });

    renderWithProviders(<SeasonsCreatorView userId="user-1" />);

    expect(screen.getByRole('alert')).toHaveTextContent('Este plan no existe o fue eliminado.');

    const action = screen.getByRole('button', {
      name: 'Ir al listado de planes',
    });
    await userEvent.click(action);

    expect(testState.push).toHaveBeenCalledWith(
      withSeasonSlug(ROUTES.app.season.bySeason.plan('es'), SEASON_SLUG),
      undefined,
    );
  });

  // Regresión: el botón lo añadió TV-778 y se perdió en el merge de la rama de UI
  // (e77b65af, "restore exact pristine workspace state"). Sin esta prueba, volver a
  // borrarlo no rompe nada y solo se detecta abriendo la pantalla en beta.
  //
  // Ya no es un botón suelto: vive en el desplegable del botón partido de Guardar. La
  // prueba sigue siendo la misma promesa —la acción EXISTE y se puede alcanzar—, solo
  // cambia el camino: abrir la flecha y encontrarla dentro.
  it('la barra del plan ofrece guardar la planificación como plantilla', async () => {
    testState.params.planId = 'plan-store';
    testState.planDetail = queryStub({
      data: {
        id: 'plan-store',
        name: 'Test',
        start_date: '2024-01-01',
        end_date: '2024-12-31',
        is_active: true,
        cycles: [],
      },
    });

    renderWithProviders(<SeasonsCreatorView userId="user-1" />);

    expect(await screen.findByRole('button', { name: 'Más formas de guardar' })).toBeEnabled();

    await userEvent.click(screen.getByRole('button', { name: 'Más formas de guardar' }));

    expect(screen.getByRole('button', { name: /Guardar como plantilla/ })).toBeEnabled();
  });

  // El plan sin cambios apaga Guardar, pero NO puede apagar la plantilla: una
  // planificación ya guardada se plantilla igual. Es lo que justifica que cada mitad del
  // botón partido tenga su propio `disabled` en vez de compartir uno.
  it('sin cambios pendientes, Guardar se apaga pero la plantilla sigue alcanzable', async () => {
    testState.params.planId = 'plan-store';
    testState.planDetail = queryStub({
      data: {
        id: 'plan-store',
        name: 'Test',
        start_date: '2024-01-01',
        end_date: '2024-12-31',
        is_active: true,
        cycles: [],
      },
    });

    renderWithProviders(<SeasonsCreatorView userId="user-1" />);

    expect(await screen.findByRole('button', { name: /^Guardar$/ })).toBeDisabled();

    await userEvent.click(screen.getByRole('button', { name: 'Más formas de guardar' }));
    expect(screen.getByRole('button', { name: /Guardar como plantilla/ })).toBeEnabled();
  });

  it('un 500 del plan conserva el error con Reintentar', () => {
    testState.planDetail = queryStub({
      isError: true,
      error: makeHttpError(500, 'Internal Server Error'),
    });

    renderWithProviders(<SeasonsCreatorView userId="user-1" />);

    expect(screen.queryByText('Este plan no existe o fue eliminado.')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Reintentar/ })).toBeInTheDocument();
    expect(testState.push).not.toHaveBeenCalled();
  });
});
