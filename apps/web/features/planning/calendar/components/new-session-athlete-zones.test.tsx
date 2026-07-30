import { NewSessionModal } from '@/components/planning/calendar/new-session-modal';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const DISCIPLINE_ID = '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c03';
const createActivity = vi.fn();
const DISCIPLINES = [
  {
    id: DISCIPLINE_ID,
    sportId: 'a1b2c3d4-0003-4e5f-8a6b-7c8d9e0f1a2b',
    code: 'running',
    name: 'Carrera',
    isActive: true,
  },
];

vi.mock('@/features/planning/activities', () => ({
  useCreateActivityMutation: () => ({
    mutateAsync: createActivity,
    isPending: false,
  }),
}));

vi.mock('@/features/planning/library', () => ({
  useLibraryQuery: () => ({ data: { items: [] } }),
}));

vi.mock('@/features/planning/seasons', () => ({
  useActiveSeason: () => ({ id: '2d580000-0000-4000-8000-000000000001' }),
  useOwnedSeasons: () => [],
}));

vi.mock('@/shared/sports-catalog', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/shared/sports-catalog')>();
  return {
    ...actual,
    useSportDisciplinesQuery: () => ({
      data: DISCIPLINES,
    }),
  };
});

vi.mock('@/shared/athlete-profile', () => ({
  athleteIntensityZoneCode: (zone: { zoneNumber: number; subzoneCode: string | null }) =>
    `Z${zone.zoneNumber}${zone.subzoneCode ?? ''}`,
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
}));

vi.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));

describe('NewSessionModal athlete intensity zones', () => {
  beforeEach(() => {
    createActivity.mockReset();
    createActivity.mockResolvedValue({ eventId: '33333333-3333-4333-8333-333333333333' });
  });

  it('loads the selected discipline zones and stores their minute allocation in the snapshot', async () => {
    render(<NewSessionModal open initialDate="2026-07-30" onClose={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Crear sesión' }));
    fireEvent.change(screen.getByPlaceholderText(/Ej\./), {
      target: { value: 'Rodaje personalizado' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Z0A' }));
    fireEvent.click(screen.getByRole('button', { name: 'Z1B' }));
    fireEvent.click(screen.getByRole('button', { name: 'Guardar sesión' }));

    await waitFor(() => expect(createActivity).toHaveBeenCalledTimes(1));
    expect(createActivity).toHaveBeenCalledWith(
      expect.objectContaining({
        sessionPlan: expect.objectContaining({
          sportDisciplineId: DISCIPLINE_ID,
          zones: [
            { zone: 'Z0A', minutes: 30, distanceKm: null },
            { zone: 'Z1B', minutes: 30, distanceKm: null },
          ],
        }),
      }),
    );
  });
});
