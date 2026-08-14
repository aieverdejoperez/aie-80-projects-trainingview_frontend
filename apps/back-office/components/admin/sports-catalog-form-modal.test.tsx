/** @vitest-environment jsdom */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/admin/sports-catalog',
}));

vi.mock('@shared/utils/cn', () => ({
  cn: (...classes: Array<string | false | null | undefined>) => classes.filter(Boolean).join(' '),
}));

vi.mock('@shared/ui', () => ({
  Icon: () => null,
}));

(vi.mock as unknown as (id: string, factory: () => unknown, options?: unknown) => void)(
  '@shared/api',
  () => ({ apiClient: {} }),
  { virtual: true },
);

vi.mock('@/app/[locale]/admin/(panel)/sports-catalog/_components/catalog-context', () => ({
  useCatalog: () => ({
    metricUnitDefinitions: { rows: [] },
    metricUnitDisplayByCode: new Map<string, string>(),
  }),
}));

const { createDisciplineSpy, createSportSpy, updateSportSpy } = vi.hoisted(() => ({
  createDisciplineSpy: vi.fn(),
  createSportSpy: vi.fn(),
  updateSportSpy: vi.fn(),
}));

// Solo se reemplazan las llamadas de red: los schemas del contrato siguen siendo
// los de verdad, que es lo que valida el color antes de salir.
vi.mock('@/features/admin/api/contracts/sports-catalog.contract', async (importOriginal) => ({
  ...(await importOriginal<
    typeof import('@/features/admin/api/contracts/sports-catalog.contract')
  >()),
  createDiscipline: createDisciplineSpy,
  createSport: createSportSpy,
  updateSport: updateSportSpy,
}));

import type { Sport } from '@/features/admin/api/contracts/sports-catalog.contract';
import { SportsCatalogFormModal } from './sports-catalog-form-modal';

const SPORT_WITH_COLOR: Sport = {
  id: '11111111-1111-1111-1111-111111111111',
  name: 'Ciclismo Indoor',
  code: 'ciclismo-indoor',
  type: 'Deportiva',
  colorHex: '#FF6B35',
  isActive: true,
};

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function renderModal(editing: Sport | null) {
  return render(
    <SportsCatalogFormModal
      entity="sport"
      open
      onOpenChange={() => {}}
      editing={editing}
      onSaved={() => {}}
      sports={[]}
      exercises={[]}
      metrics={[]}
      factors={[]}
      categories={[]}
      disciplines={[]}
    />,
  );
}

function hexField(): HTMLInputElement {
  return screen.getByLabelText('Código hexadecimal del color') as HTMLInputElement;
}

function fillCode(value: string) {
  fireEvent.change(screen.getByLabelText('Código'), { target: { value } });
}

describe('SportsCatalogFormModal · color del deporte', () => {
  it('precarga el color actual al editar', () => {
    renderModal(SPORT_WITH_COLOR);

    expect(hexField().value).toBe('#FF6B35');
    expect((screen.getByLabelText('Código') as HTMLInputElement).value).toBe('ciclismo-indoor');
    expect((screen.getByLabelText('Elegir el color del deporte') as HTMLInputElement).value).toBe(
      '#ff6b35',
    );
  });

  // El backend lee `null` como "conserva el color actual" (UpdateSport.cs), así
  // que quitar el color TIENE que salir como cadena vacía: con null el deporte se
  // quedaría con el color de antes y la pantalla diría que se ha guardado.
  it('al pulsar «Sin color» y guardar, la edicion manda cadena vacia', async () => {
    renderModal(SPORT_WITH_COLOR);

    fireEvent.click(screen.getByRole('button', { name: 'Sin color' }));
    expect(hexField().value).toBe('');

    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() => expect(updateSportSpy).toHaveBeenCalledTimes(1));
    expect(updateSportSpy).toHaveBeenCalledWith({
      id: SPORT_WITH_COLOR.id,
      name: 'Ciclismo Indoor',
      code: 'ciclismo-indoor',
      colorHex: '',
      type: 'Deportiva',
    });
  });

  it('crear un deporte sin color manda null, no cadena vacia', async () => {
    renderModal(null);

    fireEvent.change(screen.getByPlaceholderText('Nombre…'), {
      target: { value: 'Padel' },
    });
    fillCode('padel');
    fireEvent.click(screen.getByRole('button', { name: 'Crear' }));

    await waitFor(() => expect(createSportSpy).toHaveBeenCalledTimes(1));
    // En el alta no hay color que vaciar: el deporte simplemente no tiene.
    expect(createSportSpy).toHaveBeenCalledWith({
      name: 'Padel',
      code: 'padel',
      colorHex: null,
      type: 'Deportiva',
    });
  });

  it('manda el hex escrito a mano al crear', async () => {
    renderModal(null);

    fireEvent.change(screen.getByPlaceholderText('Nombre…'), {
      target: { value: 'Ciclismo Indoor' },
    });
    fillCode('ciclismo-indoor');
    fireEvent.change(hexField(), { target: { value: '#00aa55' } });
    fireEvent.click(screen.getByRole('button', { name: 'Crear' }));

    await waitFor(() => expect(createSportSpy).toHaveBeenCalledTimes(1));
    expect(createSportSpy).toHaveBeenCalledWith({
      name: 'Ciclismo Indoor',
      code: 'ciclismo-indoor',
      colorHex: '#00aa55',
      type: 'Deportiva',
    });
  });

  it('no deja guardar un color que no es #RRGGBB', async () => {
    renderModal(null);

    fireEvent.change(screen.getByPlaceholderText('Nombre…'), {
      target: { value: 'Padel' },
    });
    fillCode('padel');
    fireEvent.change(hexField(), { target: { value: 'rojo' } });
    fireEvent.click(screen.getByRole('button', { name: 'Crear' }));

    await waitFor(() => expect(screen.getAllByText(/formato #RRGGBB/).length).toBeGreaterThan(0));
    expect(createSportSpy).not.toHaveBeenCalled();
  });
});

describe('SportsCatalogFormModal · código de disciplina', () => {
  it('lo incluye en el alta sin enviar un id', async () => {
    render(
      <SportsCatalogFormModal
        entity="discipline"
        open
        onOpenChange={() => {}}
        editing={null}
        onSaved={() => {}}
        sports={[SPORT_WITH_COLOR]}
        exercises={[]}
        metrics={[]}
        factors={[]}
        categories={[]}
        disciplines={[]}
      />,
    );

    fireEvent.change(screen.getByPlaceholderText('Nombre…'), {
      target: { value: 'Ciclismo en ruta' },
    });
    fillCode('road');
    fireEvent.change(screen.getByRole('combobox'), {
      target: { value: SPORT_WITH_COLOR.id },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Crear' }));

    await waitFor(() => expect(createDisciplineSpy).toHaveBeenCalledTimes(1));
    expect(createDisciplineSpy).toHaveBeenCalledWith({
      sportId: SPORT_WITH_COLOR.id,
      name: 'Ciclismo en ruta',
      code: 'road',
      exerciseIds: [],
      metricIds: [],
    });
  });
});
