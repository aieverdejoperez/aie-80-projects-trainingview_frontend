import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { getSeasonVisibility, setSeasonVisibility } from '../contracts/season-visibility.contract';
import {
  TRAINING_VISIBILITY_KEY,
  useSeasonVisibilityQuery,
  useSetSeasonVisibilityMutation,
} from './use-planning';

vi.mock('../contracts/season-visibility.contract', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../contracts/season-visibility.contract')>();
  return {
    ...actual,
    getSeasonVisibility: vi.fn(),
    setSeasonVisibility: vi.fn(),
  };
});

const mockedGet = vi.mocked(getSeasonVisibility);
const mockedSet = vi.mocked(setSeasonVisibility);

function makeClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
}

function wrapperFor(queryClient: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  };
}

afterEach(() => {
  vi.clearAllMocks();
});

describe('season visibility queries', () => {
  it('does not query when seasonId is empty', () => {
    const queryClient = makeClient();
    renderHook(() => useSeasonVisibilityQuery(''), {
      wrapper: wrapperFor(queryClient),
    });
    expect(mockedGet).not.toHaveBeenCalled();
  });

  it('updates the dedicated cache with the confirmed API response', async () => {
    mockedSet.mockResolvedValue({ seasonId: 'season-1', isPublic: true });
    const queryClient = makeClient();
    const { result } = renderHook(() => useSetSeasonVisibilityMutation({ seasonId: 'season-1' }), {
      wrapper: wrapperFor(queryClient),
    });

    result.current.mutate(true);
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(mockedSet).toHaveBeenCalledWith('season-1', true);
    expect(queryClient.getQueryData([...TRAINING_VISIBILITY_KEY, 'season-1'])).toEqual({
      seasonId: 'season-1',
      isPublic: true,
    });
  });

  it('keeps the last confirmed value when the mutation fails', async () => {
    mockedSet.mockRejectedValue(new Error('conflict'));
    const queryClient = makeClient();
    queryClient.setQueryData([...TRAINING_VISIBILITY_KEY, 'season-1'], {
      seasonId: 'season-1',
      isPublic: false,
    });
    const { result } = renderHook(() => useSetSeasonVisibilityMutation({ seasonId: 'season-1' }), {
      wrapper: wrapperFor(queryClient),
    });

    result.current.mutate(true);
    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(queryClient.getQueryData([...TRAINING_VISIBILITY_KEY, 'season-1'])).toEqual({
      seasonId: 'season-1',
      isPublic: false,
    });
  });
});
