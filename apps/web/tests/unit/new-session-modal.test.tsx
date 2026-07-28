// Tests del flujo del modal Nueva sesión (CA-ALTA-008, spec R12-alta-actividad).
// Verifican el cableado de composición (B1): al CREAR se crea UNA sesión
// prescriptiva + UNA actividad (sin doble-submit), se cierra el modal; un error
// del backend se muestra en el modal (no solo consola); el selector de deporte se
// alimenta del catálogo real y, si no carga, el modal lo dice y no deja crear.
//
// Se mockean los barrels de features (no los contratos): este test cubre la capa
// de composición, los contratos y handlers tienen los suyos propios.

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { NewSessionModal } from '@/components/planning/calendar/new-session-modal';

const DISCIPLINES = [
  {
    id: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c03',
    sportId: 'a1b2c3d4-0003-4e5f-8a6b-7c8d9e0f1a2b',
    code: 'running',
    name: 'Carrera',
    isActive: true,
  },
  {
    id: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c01',
    sportId: 'a1b2c3d4-0001-4e5f-8a6b-7c8d9e0f1a2b',
    code: 'swimming',
    name: 'Natación',
    isActive: true,
  },
];

/** Deportes padre del catálogo, con su color. Canoa va sin color a proposito. */
const SPORTS = [
  {
    id: 'a1b2c3d4-0003-4e5f-8a6b-7c8d9e0f1a2b',
    code: 'running',
    name: 'Running',
    isActive: true,
    colorHex: '#1E824C',
  },
  {
    id: 'a1b2c3d4-0001-4e5f-8a6b-7c8d9e0f1a2b',
    code: 'swimming',
    name: 'Natación',
    isActive: true,
    colorHex: '#1D62B8',
  },
];

const SESSION_ID = 'b8f0c1d2-e3a4-4b5c-8d6e-7f8a9b0c1d2e';
const EVENT_ID = 'e1e2e3e4-f5a6-4b7c-8d9e-0a1b2c3d4e5f';

const createSessionMock = vi.fn();
const createActivityMock = vi.fn();

let disciplinesState: { data?: typeof DISCIPLINES; isPending: boolean; isError: boolean };
let sportsState: { data?: typeof SPORTS; isPending: boolean; isError: boolean };
let sessionPending = false;
let activityPending = false;

// El catálogo deportivo llega del módulo COMPARTIDO, no de la feature planning.
// Se mockean SOLO los hooks de red: las funciones de presentación (color e icono)
// son puras y deben correr de verdad, que es justo lo que estos tests vigilan.
vi.mock('@/shared/sports-catalog', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/shared/sports-catalog')>()),
  useSportDisciplinesQuery: () => disciplinesState,
  useSportsQuery: () => sportsState,
}));

vi.mock('@/features/planning/activities', () => ({
  useCreateActivityMutation: () => ({
    mutateAsync: createActivityMock,
    isPending: activityPending,
  }),
}));

vi.mock('@/features/planning/sessions', () => ({
  useCreateSessionMutation: () => ({
    mutateAsync: createSessionMock,
    isPending: sessionPending,
  }),
}));

vi.mock('@/features/planning/seasons', () => ({
  useActiveSeason: () => ({ id: 'season-real-1', name: 'Temporada 2026', sport: 'running' }),
}));

vi.mock('@/features/planning/library', () => ({
  useLibraryQuery: () => ({
    data: {
      items: [
        {
          id: 'lib-1',
          name: 'Serie 6×400 a CV',
          kind: 'session',
          sport: 'running',
          durationMin: 52,
          description: '6×400m a velocidad crítica',
          tags: [],
          updatedAtUtc: '2026-07-01T00:00:00Z',
        },
      ],
    },
  }),
}));

function renderModal(onClose = vi.fn()) {
  render(<NewSessionModal open initialDate="2026-07-27" onClose={onClose} />);
  return onClose;
}

beforeEach(() => {
  disciplinesState = { data: DISCIPLINES, isPending: false, isError: false };
  sportsState = { data: SPORTS, isPending: false, isError: false };
  sessionPending = false;
  activityPending = false;
  createSessionMock.mockImplementation(async (body: { title?: string }) => ({
    id: SESSION_ID,
    athleteId: 'marti',
    seasonId: 'season-real-1',
    date: '2026-07-27',
    time: '09:00',
    sportId: 'running',
    title: body.title,
    blocks: [],
    chat: [],
    status: 'draft',
    dirty: false,
  }));
  createActivityMock.mockResolvedValue({ eventId: EVENT_ID });
});

afterEach(() => {
  vi.clearAllMocks();
});

describe('NewSessionModal · flujo real (CA-ALTA-008)', () => {
  it('el selector de deporte se puebla con las disciplinas del catálogo real', () => {
    renderModal();
    expect(screen.getByRole('button', { name: 'Carrera' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Natación' })).toBeDefined();
  });

  it('CREAR una pieza de biblioteca: UNA sesión + UNA actividad, sin duplicados, y cierra', async () => {
    const onClose = renderModal();
    const addButton = screen.getByRole('button', { name: 'Añadir Serie 6×400 a CV' });

    // Doble click en el mismo tick: el bug reproducido en beta disparaba DOS POST.
    fireEvent.click(addButton);
    fireEvent.click(addButton);

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));

    expect(createSessionMock).toHaveBeenCalledTimes(1);
    expect(createSessionMock).toHaveBeenCalledWith({
      date: '2026-07-27',
      time: '09:00',
      seasonId: 'season-real-1',
      sportId: 'running',
      title: 'Serie 6×400 a CV',
    });

    expect(createActivityMock).toHaveBeenCalledTimes(1);
    expect(createActivityMock).toHaveBeenCalledWith({
      // uuid REAL del catálogo, no un literal local.
      sportDisciplineId: DISCIPLINES[0]?.id,
      startAtUtc: '2026-07-27T09:00:00Z',
      durationMinutes: 52,
      // El id de la sesión recién creada viaja como snapshot.
      sessionId: SESSION_ID,
      seasonId: 'season-real-1',
    });
  });

  it('un error del backend se muestra en el modal y NO se cierra', async () => {
    createActivityMock.mockRejectedValue(
      new Error('La sesión asociada ya no existe o no es tuya.'),
    );
    const onClose = renderModal();

    fireEvent.click(screen.getByRole('button', { name: 'Añadir Serie 6×400 a CV' }));

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('La sesión asociada ya no existe o no es tuya.');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('si el catálogo de disciplinas no carga, el modal lo dice y no deja crear', () => {
    disciplinesState = { data: undefined, isPending: false, isError: true };
    renderModal();

    expect(screen.getByRole('alert').textContent).toContain(
      'El catálogo de deportes no está disponible',
    );
    const crear = screen.getByRole('button', { name: /CREAR/ });
    expect((crear as HTMLButtonElement).disabled).toBe(true);
    // Sin disciplina del catálogo no hay deporte por el que filtrar, así que tampoco
    // se ofrece la biblioteca: antes se colaban las sesiones de running porque el
    // deporte seleccionado caía a 'running' por defecto.
    expect(screen.queryByRole('button', { name: 'Añadir Serie 6×400 a CV' })).toBeNull();
    expect(createSessionMock).not.toHaveBeenCalled();
    expect(createActivityMock).not.toHaveBeenCalled();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Una disciplina que el editor NO reconoce no se disfraza de running.
//
// El defecto: `DISCIPLINE_CODE_TO_TYPE[code] ?? 'running'`. Como el catálogo real
// manda los codes derivados del nombre en español, NINGUNA disciplina casaba y todas
// se trataban como running — incluido el `sportId` que se GRABA en la sesión.
// ─────────────────────────────────────────────────────────────────────────────
describe('NewSessionModal · disciplina desconocida', () => {
  const ACUATLON = {
    id: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c09',
    sportId: 'a1b2c3d4-0009-4e5f-8a6b-7c8d9e0f1a2b',
    code: 'acuatlon',
    name: 'Acuatlón',
    isActive: true,
  };

  beforeEach(() => {
    disciplinesState = { data: [ACUATLON], isPending: false, isError: false };
    sportsState = {
      data: [
        {
          id: ACUATLON.sportId,
          code: 'acuatlon',
          name: 'Acuatlón',
          isActive: true,
          colorHex: '#06B6D4',
        },
      ],
      isPending: false,
      isError: false,
    };
  });

  it('se pinta con icono genérico: NO se cuela el pictograma de otro deporte', () => {
    renderModal();

    const tesela = screen.getByRole('button', { name: /Acuatlón/ });
    expect(tesela.querySelector('[data-sport-glyph="generic"]')).toBeTruthy();
    expect(tesela.querySelector('[data-sport-glyph="swimming"]')).toBeNull();
    expect(tesela.querySelector('[data-sport-glyph="running"]')).toBeNull();
  });

  it('se tiñe con el colorHex del catálogo aunque el FE no tenga pictograma para ella', () => {
    renderModal();

    const swatch = screen
      .getByRole('button', { name: /Acuatlón/ })
      .querySelector('span[style]') as HTMLElement;
    expect(swatch.style.color).toBe('rgb(6, 182, 212)');
  });

  it('graba en el backend su code REAL, nunca "running"', async () => {
    createSessionMock.mockResolvedValue({ id: SESSION_ID });
    createActivityMock.mockResolvedValue({ id: EVENT_ID });
    renderModal();

    fireEvent.click(screen.getByRole('button', { name: /Acuatlón/ }));
    fireEvent.click(screen.getByRole('button', { name: /CREAR/ }));
    fireEvent.change(screen.getByPlaceholderText(/Ej\./), {
      target: { value: 'Acuatlón sprint' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Crear sesión' }));

    await waitFor(() => expect(createSessionMock).toHaveBeenCalled());
    expect(createSessionMock).toHaveBeenCalledWith(
      expect.objectContaining({ sportId: 'acuatlon' }),
    );
    expect(createSessionMock).not.toHaveBeenCalledWith(
      expect.objectContaining({ sportId: 'running' }),
    );
  });
});
