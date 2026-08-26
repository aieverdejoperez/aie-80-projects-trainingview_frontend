// Tests del flujo del modal Nueva sesión (CA-ALTA-008, spec R12-alta-actividad).
// Verifican el cableado de composición (B1): al CREAR se crea UNA sesión
// prescriptiva + UNA actividad (sin doble-submit), se cierra el modal; un error
// del backend se muestra en el modal (no solo consola); el selector se alimenta del
// catálogo real y, si no carga, el modal lo dice y no deja crear.
//
// Cubren además el SELECTOR EN CASCADA (deporte → modalidad): que cambiar de deporte
// limpia la modalidad, que un deporte sin modalidades no se ofrece, que una sesión ya
// existente de un deporte oculto sigue viéndose al editar, y que el buscador de
// modalidades sólo aparece por encima del umbral. Y los estados de la biblioteca:
// cargando ≠ vacío ≠ error.
//
// Se mockean los barrels de features (no los contratos): este test cubre la capa
// de composición, los contratos y handlers tienen los suyos propios.

import { NewSessionModal } from '@/components/planning/programming/new-session-modal';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const SPORT_RUNNING = 'a1b2c3d4-0003-4e5f-8a6b-7c8d9e0f1a2b';
const SPORT_SWIMMING = 'a1b2c3d4-0001-4e5f-8a6b-7c8d9e0f1a2b';
/** Deporte real del catálogo de beta SIN ninguna modalidad (como Trailrunning). */
const SPORT_KAYAK = 'a1b2c3d4-0007-4e5f-8a6b-7c8d9e0f1a2b';

const DISCIPLINES = [
  {
    id: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c03',
    sportId: SPORT_RUNNING,
    code: 'running',
    name: 'Carrera',
    isActive: true,
  },
  {
    id: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c01',
    sportId: SPORT_SWIMMING,
    code: 'swimming',
    name: 'Natación en piscina',
    isActive: true,
  },
];

const ATHLETE_ZONES = [
  {
    zoneId: '11111111-1111-4111-8111-111111111111',
    zoneNumber: 3,
    subzoneCode: null,
    label: 'Umbral',
  },
];

/** Deportes padre del catálogo, con su color. Piragüismo va SIN modalidades a propósito. */
const SPORTS = [
  {
    id: SPORT_RUNNING,
    code: 'running',
    name: 'Running',
    isActive: true,
    colorHex: '#1E824C',
  },
  {
    id: SPORT_SWIMMING,
    code: 'swimming',
    name: 'Natación',
    isActive: true,
    colorHex: '#1D62B8',
  },
  {
    id: SPORT_KAYAK,
    code: 'piraguismo',
    name: 'Piragüismo',
    isActive: true,
    colorHex: '#0EA5E9',
  },
];

// La biblioteca del modal se alimenta del endpoint REAL de sesiones
// (GET /training-sessions), no del contrato frontend-first `planning/library`,
// que el backend nunca implementó y que en beta devolvía 404 en cada apertura.
const LIBRARY_SESSION = {
  id: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d',
  athleteId: 'marti',
  seasonId: 'season-real-1',
  date: '2026-07-20',
  time: '08:00',
  sportId: 'running',
  title: 'Serie 6×400 a CV',
  status: 'draft' as const,
  durationMin: 52,
  blockCount: 3,
};

/** Subtítulo que el modal deriva de la sesión: fecha · bloques. */
const LIBRARY_SESSION_SUBTITLE = '2026-07-20 · 3 bloques';

const SESSION_ID = 'b8f0c1d2-e3a4-4b5c-8d6e-7f8a9b0c1d2e';
const EVENT_ID = 'e1e2e3e4-f5a6-4b7c-8d9e-0a1b2c3d4e5f';

const createSessionMock = vi.fn();
const createActivityMock = vi.fn();

let disciplinesState: {
  data?: typeof DISCIPLINES;
  isPending: boolean;
  isError: boolean;
};
let sportsState: { data?: typeof SPORTS; isPending: boolean; isError: boolean };
let sessionsState: {
  data?: (typeof LIBRARY_SESSION)[];
  isPending: boolean;
  isError: boolean;
  fetchStatus: 'fetching' | 'idle';
};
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

vi.mock('@/shared/athlete-profile', () => ({
  athleteIntensityZoneCode: (zone: {
    zoneNumber: number;
    subzoneCode: string | null;
  }) => `Z${zone.zoneNumber}${zone.subzoneCode ?? ''}`,
  useAthleteProfileQuery: () => ({
    isPending: false,
    data: {
      disciplines: [
        {
          disciplineId: DISCIPLINES[0]?.id,
          zones: ATHLETE_ZONES,
        },
      ],
    },
  }),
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
  useSessionsQuery: () => sessionsState,
}));

// El modal cambió de hooks: `useActiveSeason`/`useOwnedSeasons` dejaron paso a los que
// llevan el SUJETO (`useSubjectActiveSeason` / `useSubjectSeasons`), porque un entrenador
// mirando a un atleta crea sesiones en la temporada de ESE atleta, no en la suya.
//
// Este mock no se actualizó, pero nadie se enteró: el fichero llevaba tiempo sin cargar
// siquiera —importaba `@/components/planning/calendar/new-session-modal`, una carpeta que
// ya no existe—, así que sus 24 casos no se ejecutaban. Vitest lo contaba como un fichero
// en rojo, no como 24 pruebas caídas, y eso lo hace fácil de pasar por alto.
const TEMPORADA = {
  id: 'season-real-1',
  name: 'Temporada 2026',
  sport: 'running',
};

vi.mock('@/features/planning/seasons', () => ({
  useActiveSeason: () => TEMPORADA,
  useOwnedSeasons: () => [TEMPORADA],
  useSubjectActiveSeason: () => TEMPORADA,
  useSubjectSeasons: () => [TEMPORADA],
}));

vi.mock('@/features/planning/library', () => ({
  useLibraryQuery: () => ({ data: [], isLoading: false, isError: false }),
}));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false },
  },
});

function renderModal(
  onClose = vi.fn(),
  props: { initialSportDisciplineId?: string; sessionId?: string } = {},
) {
  render(
    <QueryClientProvider client={queryClient}>
      <NewSessionModal open initialDate="2026-07-27" onClose={onClose} {...props} />
    </QueryClientProvider>,
  );
  return onClose;
}

/** Camino habitual de la cascada: primero el deporte, después su modalidad. */
function pickSportAndModality(sportName: string, modalityName: string) {
  fireEvent.click(screen.getByRole('button', { name: sportName }));
  fireEvent.click(screen.getByRole('button', { name: modalityName }));
}

beforeEach(() => {
  disciplinesState = { data: DISCIPLINES, isPending: false, isError: false };
  sportsState = { data: SPORTS, isPending: false, isError: false };
  sessionsState = {
    data: [LIBRARY_SESSION],
    isPending: false,
    isError: false,
    fetchStatus: 'idle',
  };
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
  it('el selector se puebla con los DEPORTES del catálogo, no con sus modalidades', () => {
    renderModal();
    expect(screen.getByRole('button', { name: 'Running' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Natación' })).toBeDefined();
    // Las modalidades no se listan hasta elegir deporte: ése era el defecto (41
    // modalidades planas bajo una etiqueta que promete deportes).
    expect(screen.queryByRole('button', { name: 'Carrera' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Natación en piscina' })).toBeNull();
  });

  it('CREAR una pieza de biblioteca: UNA actividad con snapshot ad hoc, sin duplicados, y cierra', async () => {
    const onClose = renderModal();
    pickSportAndModality('Running', 'Carrera');
    const addButton = screen.getByRole('button', {
      name: 'Añadir Serie 6×400',
    });

    // Doble click en el mismo tick: el bug reproducido en beta disparaba DOS POST.
    fireEvent.click(addButton);
    fireEvent.click(addButton);

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));

    expect(createSessionMock).toHaveBeenCalledTimes(1);

    expect(createActivityMock).toHaveBeenCalledTimes(1);
    expect(createActivityMock).toHaveBeenCalledWith({
      // uuid REAL del catálogo, no un literal local.
      startAtUtc: '2026-07-27T09:00:00Z',
      seasonId: 'season-real-1',
      // La actividad queda ENLAZADA con la sesión elegida, no solo copiada de ella.
      sessionId: LIBRARY_SESSION.id,
      sessionPlan: {
        sportDisciplineId: DISCIPLINES[0]?.id,
        name: 'Serie 6×400 a CV',
        type: 'training',
        durationMinutes: 52,
        intensity: 'moderate',
        description: LIBRARY_SESSION_SUBTITLE,
        category: 'sport',
        distanceKm: null,
        zones: [],
      },
    });
  });

  it('conserva distancia, zona y notas en el snapshot ad hoc del formulario', async () => {
    renderModal();
    pickSportAndModality('Running', 'Carrera');
    fireEvent.click(screen.getByRole('button', { name: /Crear sesión/ }));

    fireEvent.change(screen.getByPlaceholderText(/Ej\./), {
      target: { value: 'Rodaje controlado' },
    });
    const numericInputs = screen.getAllByRole('spinbutton');
    fireEvent.change(numericInputs[1]!, { target: { value: '12.5' } });
    fireEvent.click(screen.getByRole('button', { name: 'Z3' }));
    fireEvent.change(screen.getByPlaceholderText(/Descripción/), {
      target: { value: 'Bloque continuo' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Crear sesión' }));

    await waitFor(() => expect(createActivityMock).toHaveBeenCalledTimes(1));
    expect(createActivityMock).toHaveBeenCalledWith(
      expect.objectContaining({
        sessionPlan: expect.objectContaining({
          description: 'Bloque continuo',
          distanceKm: 12.5,
          zones: [{ zone: 'Z3', minutes: 60, distanceKm: null }],
        }),
      }),
    );
  });

  it('un error del backend se muestra en el modal y NO se cierra', async () => {
    createActivityMock.mockRejectedValue(
      new Error('La sesión asociada ya no existe o no es tuya.'),
    );
    const onClose = renderModal();
    pickSportAndModality('Running', 'Carrera');

    fireEvent.click(screen.getByRole('button', { name: 'Añadir Serie 6×400' }));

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
    const crear = screen.getByRole('button', { name: /Crear sesión/ });
    expect((crear as HTMLButtonElement).disabled).toBe(true);
    // Sin disciplina del catálogo no hay deporte por el que filtrar, así que tampoco
    // se ofrece la biblioteca: antes se colaban las sesiones de running porque el
    // deporte seleccionado caía a 'running' por defecto.
    expect(screen.queryByRole('button', { name: 'Añadir Serie 6×400' })).toBeNull();
    expect(createSessionMock).not.toHaveBeenCalled();
    expect(createActivityMock).not.toHaveBeenCalled();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Cascada deporte → modalidad.
// ─────────────────────────────────────────────────────────────────────────────
describe('NewSessionModal · cascada deporte → modalidad', () => {
  it('arranca sin deporte ni modalidad: nada preseleccionado y CREAR apagado', () => {
    renderModal();

    expect(
      (screen.getByRole('button', { name: 'Running' }) as HTMLButtonElement).getAttribute(
        'aria-pressed',
      ),
    ).toBe('false');
    // Sin modalidad no hay sportDisciplineId: no se puede crear nada.
    expect(
      (
        screen.getByRole('button', {
          name: /Crear sesión/,
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
  });

  it('al elegir un deporte se listan SOLO sus modalidades', () => {
    renderModal();
    fireEvent.click(screen.getByRole('button', { name: 'Running' }));

    expect(screen.getByRole('button', { name: 'Carrera' })).toBeDefined();
    expect(screen.queryByRole('button', { name: 'Natación en piscina' })).toBeNull();
  });

  it('cambiar de deporte LIMPIA la modalidad elegida', () => {
    renderModal();
    pickSportAndModality('Running', 'Carrera');
    expect(screen.getByRole('button', { name: 'Carrera' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
    expect(
      (
        screen.getByRole('button', {
          name: /Crear sesión/,
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: 'Natación' }));

    // La modalidad del deporte anterior ya ni se ofrece, y no queda ninguna elegida:
    // nunca puede quedar seleccionada una modalidad de un deporte que no se ve.
    expect(screen.queryByRole('button', { name: 'Carrera' })).toBeNull();
    expect(
      screen.getByRole('button', { name: 'Natación en piscina' }).getAttribute('aria-pressed'),
    ).toBe('false');
    expect(
      (
        screen.getByRole('button', {
          name: /Crear sesión/,
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
  });

  it('re-clicar el deporte ya elegido NO tira la modalidad', () => {
    renderModal();
    pickSportAndModality('Running', 'Carrera');

    fireEvent.click(screen.getByRole('button', { name: 'Running' }));

    expect(screen.getByRole('button', { name: 'Carrera' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
  });

  it('un deporte SIN modalidades activas no se ofrece', () => {
    renderModal();
    // Piragüismo existe en el catálogo de deportes pero no tiene ni una modalidad:
    // como la actividad se graba contra la modalidad, elegirlo dejaría al usuario
    // atrapado. El arreglo de fondo es sembrar modalidades en el backend.
    expect(screen.queryByRole('button', { name: 'Piragüismo' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Running' })).toBeDefined();
  });

  it('si el catálogo de deportes falla, el modal lo dice y no deja crear', () => {
    sportsState = { data: undefined, isPending: false, isError: true };
    renderModal();

    expect(screen.getByRole('alert').textContent).toContain(
      'El catálogo de deportes no está disponible',
    );
    expect(
      (
        screen.getByRole('button', {
          name: /Crear sesión/,
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Edición: una sesión que ya existe no puede perder su selección porque su deporte
// haya quedado oculto (por quedarse sin modalidades activas).
// ─────────────────────────────────────────────────────────────────────────────
describe('NewSessionModal · sesión existente de un deporte oculto', () => {
  const MODALIDAD_DE_BAJA = {
    id: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c07',
    sportId: SPORT_KAYAK,
    code: 'kayak-mar',
    name: 'Kayak de mar',
    isActive: false,
  };

  beforeEach(() => {
    disciplinesState = {
      data: [...DISCIPLINES, MODALIDAD_DE_BAJA],
      isPending: false,
      isError: false,
    };
  });

  it('sin sesión que editar, ese deporte sigue fuera del selector', () => {
    renderModal();
    expect(screen.queryByRole('button', { name: 'Piragüismo' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Kayak de mar' })).toBeNull();
  });

  it('al editarla, su deporte se muestra y queda preseleccionado con su modalidad', () => {
    renderModal(vi.fn(), { initialSportDisciplineId: MODALIDAD_DE_BAJA.id });

    const deporte = screen.getByRole('button', { name: 'Piragüismo' });
    expect(deporte.getAttribute('aria-pressed')).toBe('true');
    const modalidad = screen.getByRole('button', { name: 'Kayak de mar' });
    expect(modalidad.getAttribute('aria-pressed')).toBe('true');
    // Y con la selección intacta se puede seguir: CREAR no está bloqueado.
    expect(
      (
        screen.getByRole('button', {
          name: /Crear sesión/,
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(false);
  });

  it('cambiar de deporte durante la edición limpia la modalidad heredada', () => {
    renderModal(vi.fn(), { initialSportDisciplineId: MODALIDAD_DE_BAJA.id });

    fireEvent.click(screen.getByRole('button', { name: 'Running' }));

    expect(screen.queryByRole('button', { name: 'Kayak de mar' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Carrera' }).getAttribute('aria-pressed')).toBe(
      'false',
    );
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Buscador de modalidades: sólo por encima del umbral.
// ─────────────────────────────────────────────────────────────────────────────
describe('NewSessionModal · buscador de modalidades', () => {
  const SPORT_TRI = 'a1b2c3d4-0009-4e5f-8a6b-7c8d9e0f1a2b';

  function triDisciplines(count: number) {
    return Array.from({ length: count }, (_, i) => ({
      id: `5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c${String(i).padStart(2, '0')}`,
      sportId: SPORT_TRI,
      code: `triatlon-${i}`,
      name: i === 0 ? 'Campo a través' : `Modalidad ${i}`,
      isActive: true,
    }));
  }

  function renderWithTri(count: number) {
    disciplinesState = {
      data: triDisciplines(count) as typeof DISCIPLINES,
      isPending: false,
      isError: false,
    };
    sportsState = {
      data: [
        {
          id: SPORT_TRI,
          code: 'triatlon',
          name: 'Triatlón',
          isActive: true,
          colorHex: '#06B6D4',
        },
      ],
      isPending: false,
      isError: false,
    };
    renderModal();
    fireEvent.click(screen.getByRole('button', { name: 'Triatlón' }));
  }

  it('con una lista corta (umbral incluido) NO aparece el buscador', () => {
    renderWithTri(10);
    expect(screen.queryByLabelText('Buscar modalidad')).toBeNull();
  });

  it('por encima del umbral aparece el buscador y filtra las modalidades', () => {
    renderWithTri(11);
    const search = screen.getByLabelText('Buscar modalidad');
    expect(search).toBeDefined();

    // Sin acentos: el buscador normaliza igual que el catálogo sus `code`.
    fireEvent.change(search, { target: { value: 'traves' } });

    expect(screen.getByRole('button', { name: 'Campo a través' })).toBeDefined();
    expect(screen.queryByRole('button', { name: 'Modalidad 1' })).toBeNull();
  });

  it('el filtro se reinicia al cambiar de deporte', () => {
    disciplinesState = {
      data: [...triDisciplines(11), ...DISCIPLINES] as typeof DISCIPLINES,
      isPending: false,
      isError: false,
    };
    sportsState = {
      data: [
        {
          id: SPORT_TRI,
          code: 'triatlon',
          name: 'Triatlón',
          isActive: true,
          colorHex: '#06B6D4',
        },
        ...SPORTS,
      ],
      isPending: false,
      isError: false,
    };
    renderModal();

    fireEvent.click(screen.getByRole('button', { name: 'Triatlón' }));
    fireEvent.change(screen.getByLabelText('Buscar modalidad'), {
      target: { value: 'traves' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Running' }));

    // Running tiene 1 modalidad: ni buscador ni filtro heredado que la esconda.
    expect(screen.queryByLabelText('Buscar modalidad')).toBeNull();
    expect(screen.getByRole('button', { name: 'Carrera' })).toBeDefined();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Biblioteca de sesiones: cargando ≠ vacío ≠ error. Un hueco en blanco parece un
// fallo del producto cuando en realidad es un catálogo vacío.
// ─────────────────────────────────────────────────────────────────────────────
describe('NewSessionModal · estados de la biblioteca', () => {
  it('sin modalidad elegida dice qué falta, no que esté vacía', () => {
    renderModal();
    expect(screen.getByText(/Elige un deporte y su modalidad/)).toBeDefined();
  });

  it('vacío: dice que esa modalidad todavía no tiene sesiones', () => {
    sessionsState = {
      data: [],
      isPending: false,
      isError: false,
      fetchStatus: 'idle',
    };
    renderModal();
    pickSportAndModality('Running', 'Carrera');

    expect(screen.getByText(/Carrera no tiene sesiones en la biblioteca/)).toBeDefined();
  });

  it('cargando: NO se enseña el mensaje de vacío', () => {
    sessionsState = {
      data: undefined,
      isPending: true,
      isError: false,
      fetchStatus: 'fetching',
    };
    renderModal();
    pickSportAndModality('Running', 'Carrera');

    expect(screen.getByRole('status')).toBeDefined();
    expect(screen.queryByText(/no tiene sesiones/)).toBeNull();
    expect(screen.queryByText(/No se han podido cargar/)).toBeNull();
  });

  it('error: mensaje propio, distinto del vacío', () => {
    sessionsState = {
      data: undefined,
      isPending: false,
      isError: true,
      fetchStatus: 'idle',
    };
    renderModal();
    pickSportAndModality('Running', 'Carrera');

    expect(screen.getByText(/No se han podido cargar las sesiones de la biblioteca/)).toBeDefined();
    expect(screen.queryByText(/no tiene sesiones/)).toBeNull();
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
  const ACUATLON_SPORT = 'a1b2c3d4-0009-4e5f-8a6b-7c8d9e0f1a2b';
  const ACUATLON = {
    id: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c09',
    sportId: ACUATLON_SPORT,
    code: 'acuatlon',
    name: 'Acuatlón sprint',
    isActive: true,
  };

  beforeEach(() => {
    disciplinesState = {
      data: [ACUATLON] as typeof DISCIPLINES,
      isPending: false,
      isError: false,
    };
    sportsState = {
      data: [
        {
          id: ACUATLON_SPORT,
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

    const tesela = screen.getByRole('button', { name: 'Acuatlón' });
    expect(tesela.querySelector('[data-sport-glyph="generic"]')).toBeTruthy();
    expect(tesela.querySelector('[data-sport-glyph="swimming"]')).toBeNull();
    expect(tesela.querySelector('[data-sport-glyph="running"]')).toBeNull();
  });

  it('se tiñe con el colorHex del catálogo aunque el FE no tenga pictograma para ella', () => {
    renderModal();

    const swatch = screen
      .getByRole('button', { name: 'Acuatlón' })
      .querySelector('span[style]') as HTMLElement;
    expect(swatch.style.color).toBe('rgb(6, 182, 212)');
  });

  it('graba en el backend su code REAL, nunca "running"', async () => {
    createSessionMock.mockResolvedValue({ id: SESSION_ID });
    createActivityMock.mockResolvedValue({ id: EVENT_ID });
    renderModal();

    pickSportAndModality('Acuatlón', 'Acuatlón sprint');
    fireEvent.click(screen.getByRole('button', { name: /Crear sesión/ }));
    fireEvent.change(screen.getByPlaceholderText(/Ej\./), {
      target: { value: 'Acuatlón sprint' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Crear sesión' }));

    await waitFor(() => expect(createActivityMock).toHaveBeenCalled());
    expect(createSessionMock).toHaveBeenCalledTimes(1);
    expect(createActivityMock).toHaveBeenCalledWith(
      expect.objectContaining({
        sessionPlan: expect.objectContaining({
          sportDisciplineId: ACUATLON.id,
        }),
      }),
    );
  });
});
