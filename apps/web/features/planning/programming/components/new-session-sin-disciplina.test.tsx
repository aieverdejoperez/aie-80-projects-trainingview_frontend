// Una sesión SIN disciplina elegida no se crea, y desde luego no se crea como «running».
//
// Lo que había: `runCreateFlow` resolvía la disciplina con
//
//     selectedDiscipline?.id ?? CANONICAL_DISCIPLINE_UUIDS[selectedSport] ?? '…4c03'
//
// y ese último UUID es EL DE RUNNING. El botón «Crear sesión» solo estaba apagado
// mientras guardaba (`disabled={isSaving}`), así que pulsarlo sin haber elegido nada
// metía una sesión de carrera en el calendario del atleta, en silencio.
//
// POR QUÉ ESTA PRUEBA VIVE AQUÍ Y NO EN `tests/unit/new-session-modal.test.tsx`:
// ese fichero ya cubría esto —tiene un caso llamado literalmente «graba en el backend su
// code REAL, nunca "running"»— pero llevaba tiempo SIN CARGAR: importaba
// `@/components/planning/calendar/new-session-modal`, una carpeta que se renombró a
// `programming/`. Vitest lo contaba como un fichero en rojo, no como 24 pruebas caídas, y
// así es como una protección desaparece sin que salte nada. Sus otros casos siguen
// apuntando a rótulos y estructura que el modal ya no tiene y hay que reescribirlos; este
// se rescata aparte porque protege una regla de negocio, no una etiqueta.

import { NewSessionModal } from '@/components/planning/programming/new-session-modal';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const SPORT_ID = 'a1b2c3d4-0003-4e5f-8a6b-7c8d9e0f1a2b';
const DISCIPLINE_ID = '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c03';

const crearSesion = vi.fn().mockResolvedValue({ id: 'session-123' });
const crearActividad = vi.fn().mockResolvedValue({ eventId: 'evt-1' });

vi.mock('@/features/planning/activities', () => ({
  useCreateActivityMutation: () => ({
    mutateAsync: crearActividad,
    isPending: false,
  }),
}));

vi.mock('@/features/planning/sessions', () => ({
  useSessionsQuery: () => ({
    data: [],
    isPending: false,
    isError: false,
    fetchStatus: 'idle',
  }),
  useCreateSessionMutation: () => ({
    mutateAsync: crearSesion,
    isPending: false,
  }),
}));

vi.mock('@/features/planning/library', () => ({
  useLibraryQuery: () => ({ data: [], isPending: false }),
}));

vi.mock('@/lib/coaching/use-subject', () => ({
  useSubject: () => ({ kind: 'athlete', id: 'athlete-123' }),
}));

vi.mock('@/features/planning/seasons', () => ({
  useActiveSeason: () => ({ id: '2d580000-0000-4000-8000-000000000001' }),
  useSubjectActiveSeason: () => ({
    id: '2d580000-0000-4000-8000-000000000001',
  }),
  useOwnedSeasons: () => [],
  useSubjectSeasons: () => [{ id: '2d580000-0000-4000-8000-000000000001', name: 'Temporada 2026' }],
}));

// Los arrays van FUERA del mock, en constantes estables.
//
// Si se devuelve un literal nuevo en cada llamada, `disciplines` cambia de identidad en
// cada render y dispara el efecto de reinicio del modal, que depende de `[open,
// initialDate, initialActivity, disciplines]`. Resultado: la eleccion se borraba sola
// nada mas hacerla y el test culpaba al componente de algo que causaba el propio mock.
// react-query si mantiene la identidad estable, asi que en la app real no pasa.
const SPORTS = [
  {
    id: SPORT_ID,
    code: 'running',
    name: 'Running',
    isActive: true,
    colorHex: '#1E824C',
  },
];
const DISCIPLINES = [
  {
    id: DISCIPLINE_ID,
    sportId: SPORT_ID,
    code: 'running',
    name: 'Carrera',
    isActive: true,
  },
];

vi.mock('@/shared/sports-catalog', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/shared/sports-catalog')>();
  return {
    ...actual,
    useSportsQuery: () => ({ data: SPORTS, isPending: false, isError: false }),
    useSportDisciplinesQuery: () => ({
      data: DISCIPLINES,
      isPending: false,
      isError: false,
    }),
  };
});

vi.mock('@/shared/athlete-profile', () => ({
  athleteIntensityZoneCode: () => 'Z1',
  useAthleteProfileQuery: () => ({
    isPending: false,
    data: { disciplines: [] },
  }),
}));

vi.mock('next/navigation', () => ({
  useParams: () => ({ seasonSlug: 'temporada-2026' }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
  useQuery: () => ({ data: undefined, isPending: false }),
  useMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

function abrirModal() {
  render(<NewSessionModal open initialDate="2026-08-26" onClose={vi.fn()} />);
}

describe('NewSessionModal · no se crea una sesión sin disciplina', () => {
  it('con el modal recién abierto, «Crear sesión» está apagado', () => {
    abrirModal();
    const crear = screen.getByRole('button', {
      name: /Crear sesión/,
    }) as HTMLButtonElement;
    expect(crear.disabled).toBe(true);
  });

  it('el botón dice POR QUÉ está apagado, no se queda mudo', () => {
    abrirModal();
    const crear = screen.getByRole('button', { name: /Crear sesión/ });
    expect(crear.getAttribute('title')).toMatch(/deporte/i);
  });

  it('en cuanto el usuario elige deporte, el botón se enciende', () => {
    abrirModal();
    expect(
      (
        screen.getByRole('button', {
          name: /Crear sesión/,
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);

    // Elegir el deporte despliega sus modalidades y deja puesta la primera (ver el
    // `onClick` del botón de deporte). A partir de ahí ya hay disciplina y se puede crear.
    fireEvent.click(screen.getByRole('button', { name: 'Running' }));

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
  });

  it('la selección se anuncia con aria-pressed, no solo con el color', () => {
    abrirModal();
    const deporte = screen.getByRole('button', { name: 'Running' });
    // Antes no había atributo ninguno: quien usa lector de pantalla no podía saber
    // qué deporte estaba elegido, solo se veía por el borde lima.
    expect(deporte.getAttribute('aria-pressed')).toBe('false');

    fireEvent.click(deporte);
    expect(screen.getByRole('button', { name: 'Running' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
  });
});
