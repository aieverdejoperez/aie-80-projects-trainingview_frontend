import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import seasonListFixture from '../api/mocks/fixtures/season-list.json';

// ── Dobles ───────────────────────────────────────────────────────────────────
// Se sustituye la capa de datos y la navegación; lo que se prueba es el CABLEADO
// (qué llega a la view y qué mutación dispara cada entrada del menú).

const state = vi.hoisted(() => ({
  seasons: [] as unknown[],
  isPending: false,
  isError: false,
}));

const spies = vi.hoisted(() => ({
  push: vi.fn(),
  setStatus: vi.fn(),
  duplicate: vi.fn(),
  remove: vi.fn(),
  create: vi.fn(),
}));

vi.mock('@/lib/i18n/navigation', () => ({
  useLocalizedRouter: () => ({ push: spies.push, replace: vi.fn() }),
}));

vi.mock('../season-store', () => ({
  useSeasonStore: (selector: (s: unknown) => unknown) =>
    selector({
      ownerUserId: 'user-1',
      upsertSeason: vi.fn(),
      setActiveSeason: vi.fn(),
    }),
}));

const idleMutation = (mutate: unknown) => ({
  mutate,
  isPending: false,
  isError: false,
  error: null,
});

vi.mock('../api/queries', () => ({
  useSeasonListQuery: () => ({
    data: { seasons: state.seasons },
    isPending: state.isPending,
    isError: state.isError,
  }),
  useSetSeasonStatusMutation: () => idleMutation(spies.setStatus),
  useDuplicateSeasonMutation: () => idleMutation(spies.duplicate),
  useDeleteSeasonMutation: () => idleMutation(spies.remove),
  useCreateSeasonMutation: () => idleMutation(spies.create),
}));

// Los modales tienen sus propias dependencias (catálogo de deportes, plan activo)
// y no son el objeto de estas pruebas.
vi.mock('./new-season-modal', () => ({ NewSeasonModal: () => null }));
vi.mock('./delete-season-modal', () => ({
  DeleteSeasonModal: ({ open }: { open: boolean }) =>
    open ? <div data-testid="delete-modal" /> : null,
}));

import { SeasonsListContainer } from './seasons-list';

const FIXTURE = seasonListFixture.seasons;

/** Abre el menú «…» de la fila cuyo nombre de temporada se pasa. */
async function openRowMenu(user: ReturnType<typeof userEvent.setup>, name: string) {
  const index = FIXTURE.findIndex((s) => s.name === name);
  const triggers = screen.getAllByRole('button', {
    name: 'Acciones de la temporada',
  });
  await user.click(triggers[index]);
  return screen.getByRole('menu');
}

beforeEach(() => {
  state.seasons = FIXTURE;
  state.isPending = false;
  state.isError = false;
  spies.push.mockClear();
  spies.setStatus.mockClear();
  spies.duplicate.mockClear();
  spies.remove.mockClear();
});

describe('SeasonsListContainer · la lista se ve', () => {
  it('pinta las CINCO temporadas del listado con su estado', () => {
    render(<SeasonsListContainer />);

    for (const season of FIXTURE) {
      expect(screen.getByText(season.name)).toBeInTheDocument();
    }
    expect(screen.getAllByText('Activa')).toHaveLength(2);
    expect(screen.getByText('Borrador')).toBeInTheDocument();
    expect(screen.getByText('Completada')).toBeInTheDocument();
    expect(screen.getByText('Archivada')).toBeInTheDocument();
    expect(screen.getByText('5 temporadas · 2 activas')).toBeInTheDocument();
  });

  it('CONTROL: con la lista vacía SÍ sale «Aún no hay temporadas»', () => {
    state.seasons = [];

    render(<SeasonsListContainer />);

    expect(screen.getByText('Aún no hay temporadas')).toBeInTheDocument();
    expect(screen.queryByText(FIXTURE[0].name)).not.toBeInTheDocument();
  });

  it('abre la planificación de la temporada al pulsar su nombre', async () => {
    const user = userEvent.setup();
    render(<SeasonsListContainer />);

    await user.click(screen.getByText(FIXTURE[0].name));
    const first = spies.push.mock.calls[0][0];

    await user.click(screen.getByText(FIXTURE[1].name));
    const second = spies.push.mock.calls[1][0];

    expect(first).toContain('/plan');
    // CONTROL: cada fila lleva a SU temporada, no todas a la misma.
    expect(second).not.toBe(first);
  });
});

describe('SeasonsListContainer · el menú de fila hace lo que promete', () => {
  it('ofrece «Activar temporada» SOLO en la temporada en borrador', async () => {
    const user = userEvent.setup();
    render(<SeasonsListContainer />);

    const draftMenu = await openRowMenu(user, 'Bloque fuerza pretemporada');
    expect(
      within(draftMenu).getByRole('menuitem', { name: 'Activar temporada' }),
    ).toBeInTheDocument();

    await user.keyboard('{Escape}');

    // CONTROL: la misma entrada NO existe en una temporada ya activa.
    const activeMenu = await openRowMenu(user, 'Planning anual triatlón 2026');
    expect(
      within(activeMenu).queryByRole('menuitem', { name: 'Activar temporada' }),
    ).not.toBeInTheDocument();
  });

  it('«Activar temporada» pone la temporada en activa', async () => {
    const user = userEvent.setup();
    render(<SeasonsListContainer />);

    const menu = await openRowMenu(user, 'Bloque fuerza pretemporada');
    await user.click(within(menu).getByRole('menuitem', { name: 'Activar temporada' }));

    expect(spies.setStatus).toHaveBeenCalledWith({
      id: 'sample-3',
      status: 'activa',
    });
  });

  it('«Archivar» y «Duplicar» llaman a su mutación con el id de la fila', async () => {
    const user = userEvent.setup();
    render(<SeasonsListContainer />);

    const menu = await openRowMenu(user, 'Maratón otoño 2026');
    await user.click(within(menu).getByRole('menuitem', { name: 'Archivar' }));
    expect(spies.setStatus).toHaveBeenCalledWith({
      id: 'sample-2',
      status: 'archivada',
    });

    const menu2 = await openRowMenu(user, 'Maratón otoño 2026');
    await user.click(within(menu2).getByRole('menuitem', { name: 'Duplicar' }));
    expect(spies.duplicate).toHaveBeenCalledWith('sample-2');
  });

  it('no ofrece «Exportar PDF»: no hay endpoint que exporte nada', async () => {
    const user = userEvent.setup();
    render(<SeasonsListContainer />);

    const menu = await openRowMenu(user, 'Maratón otoño 2026');

    expect(within(menu).queryByRole('menuitem', { name: 'Exportar PDF' })).not.toBeInTheDocument();
    // CONTROL: el resto de entradas del menú sí están.
    expect(
      within(menu).getByRole('menuitem', { name: 'Privacidad y visibilidad' }),
    ).toBeInTheDocument();
  });

  it('«Eliminar» abre la confirmación en vez de borrar a la primera', async () => {
    const user = userEvent.setup();
    render(<SeasonsListContainer />);

    expect(screen.queryByTestId('delete-modal')).not.toBeInTheDocument();

    const menu = await openRowMenu(user, 'Maratón otoño 2026');
    await user.click(within(menu).getByRole('menuitem', { name: 'Eliminar' }));

    expect(screen.getByTestId('delete-modal')).toBeInTheDocument();
    expect(spies.remove).not.toHaveBeenCalled();
  });
});

describe('SeasonsListContainer · búsqueda y estados de carga', () => {
  it('filtra por el buscador y avisa cuando no hay resultados', async () => {
    const user = userEvent.setup();
    render(<SeasonsListContainer />);

    await user.type(screen.getByLabelText('Buscar temporada'), 'maraton');

    expect(screen.getByText('Maratón otoño 2026')).toBeInTheDocument();
    expect(screen.queryByText('Trail ultra 2025')).not.toBeInTheDocument();

    await user.clear(screen.getByLabelText('Buscar temporada'));
    await user.type(screen.getByLabelText('Buscar temporada'), 'zzz');
    expect(screen.getByText('Sin resultados')).toBeInTheDocument();
  });

  it('muestra el error del listado sin tumbar la pantalla', () => {
    state.isError = true;
    state.seasons = [];

    render(<SeasonsListContainer />);

    expect(
      screen.getByText('No se pudo cargar el listado de temporadas. Reintenta en unos segundos.'),
    ).toBeInTheDocument();
  });
});
