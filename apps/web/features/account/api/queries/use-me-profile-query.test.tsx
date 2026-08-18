import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { useMeProfileQuery } from './use-me-profile-query';

const getUserProfileMock = vi.fn();
const getProfileExtrasMock = vi.fn();

vi.mock('../contracts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../contracts')>()),
  getUserProfile: () => getUserProfileMock(),
  getProfileExtras: () => getProfileExtrasMock(),
}));

describe('useMeProfileQuery', () => {
  it('mantiene estable el perfil compuesto entre renders sin cambios de servidor', async () => {
    getUserProfileMock.mockResolvedValue({
      userId: 'user-1',
      firstName: '',
      lastName: '',
      birthDate: '1900-01-01',
      phone: null,
      avatarUrl: null,
      timeZone: '',
      sports: [],
    });
    getProfileExtrasMock.mockResolvedValue({
      email_verified: false,
      handle: '',
      bio: '',
      city: '',
      country: null,
      locale: 'es-ES',
      oauth_provider: null,
      is_minor: false,
      two_factor_enabled: false,
      created_at: '2026-07-30T00:00:00.000Z',
    });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    queryClient.setQueryData(['auth', 'me'], {
      email: 'athlete@example.com',
      display_name: 'Athlete',
    });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const hook = renderHook(() => useMeProfileQuery(), { wrapper });
    await waitFor(() => expect(hook.result.current.data).toBeDefined());

    const firstReference = hook.result.current.data;
    hook.rerender();

    expect(hook.result.current.data).toBe(firstReference);
  });
});
