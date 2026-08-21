import { NewSessionModal } from '@/components/planning/programming/new-session-modal';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const DISCIPLINE_ID = '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c03';
const SPORT_ID = 'a1b2c3d4-0003-4e5f-8a6b-7c8d9e0f1a2b';
const createActivity = vi.fn();
const DISCIPLINES = [
  {
    id: DISCIPLINE_ID,
    sportId: SPORT_ID,
    code: 'running',
    name: 'Carrera',
    isActive: true,
  },
];
const SPORTS = [
  {
    id: SPORT_ID,
    code: 'running',
    name: 'Running',
    isActive: true,
    colorHex: '#1E824C',
  },
];

vi.mock('@/features/planning/activities', () => ({
  useCreateActivityMutation: () => ({
    mutateAsync: createActivity,
    isPending: false,
  }),
}));

// La biblioteca del modal sale del endpoint REAL de sesiones; aquí va vacía
// porque este test mira las zonas de intensidad, no la biblioteca.
vi.mock('@/features/planning/sessions', () => ({
  useSessionsQuery: () => ({
    data: [],
    isPending: false,
    isError: false,
    fetchStatus: 'idle',
  }),
  useCreateSessionMutation: () => ({
    mutateAsync: vi.fn().mockResolvedValue({ id: 'session-123' }),
    isPending: false,
  }),
}));

vi.mock('@/features/planning/library', () => ({
  useLibraryQuery: () => ({
    data: [],
    isPending: false,
  }),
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

vi.mock('@/shared/sports-catalog', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/shared/sports-catalog')>();
  return {
    ...actual,
    useSportDisciplinesQuery: () => ({
      data: DISCIPLINES,
      isPending: false,
      isError: false,
    }),
    useSportsQuery: () => ({
      data: SPORTS,
      isPending: false,
      isError: false,
    }),
  };
});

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
          disciplineId: DISCIPLINE_ID,
          zones: [
            {
              zoneId: '11111111-1111-4111-8111-111111111111',
              zoneNumber: 0,
              subzoneCode: 'A',
              label: 'Recuperación',
            },
            {
              zoneId: '22222222-2222-4222-8222-222222222222',
              zoneNumber: 1,
              subzoneCode: 'B',
              label: 'Aeróbico',
            },
          ],
        },
      ],
    },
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

describe('NewSessionModal athlete intensity zones', () => {
  beforeEach(() => {
    createActivity.mockReset();
    createActivity.mockResolvedValue({
      eventId: '33333333-3333-4333-8333-333333333333',
    });
  });

  it('loads the form and allows selecting a single intensity zone', async () => {
    render(
      <NewSessionModal
        open
        initialDate="2026-07-30"
        onClose={vi.fn()}
        initialActivity={
          {
            eventId: 'event-1',
            type: 'running',
            label: 'Carrera',
            sourceModule: 'TrainingSession',
            startAtUtc: '2026-07-30T10:00:00Z',
            durationMin: 60,
            disciplineId: DISCIPLINE_ID,
            zone: null,
            status: 'planned',
            // biome-ignore lint/suspicious/noExplicitAny: test double
          } as any
        }
      />,
    );
    fireEvent.change(screen.getByPlaceholderText(/Ej\./), {
      target: { value: 'Rodaje personalizado' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Z2' }));
    fireEvent.click(screen.getByRole('button', { name: 'Guardar sesión' }));

    await waitFor(() => expect(createActivity).toHaveBeenCalledTimes(1));
    expect(createActivity).toHaveBeenCalledWith(
      expect.objectContaining({
        sessionPlan: expect.objectContaining({
          name: 'Rodaje personalizado',
          durationMinutes: 60,
          zones: [{ zone: 'Z2', minutes: 60, distanceKm: null }],
        }),
      }),
    );
  });
});
