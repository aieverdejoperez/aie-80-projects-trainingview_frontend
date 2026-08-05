import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  getPlanificationVisibility,
  setPlanificationVisibility,
} from '../contracts/planification-visibility.contract';
import {
  TRAINING_VISIBILITY_KEY,
  usePlanificationVisibilityQuery,
  useSetPlanificationVisibilityMutation,
} from './use-planning';

vi.mock('../contracts/planification-visibility.contract', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../contracts/planification-visibility.contract')>();
  return {
    ...actual,
    getPlanificationVisibility: vi.fn(),
    setPlanificationVisibility: vi.fn(),
  };
});

const mockedGet = vi.mocked(getPlanificationVisibility);
const mockedSet = vi.mocked(setPlanificationVisibility);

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

afterEach(() => vi.clearAllMocks());

describe('planification visibility queries', () => {
  it('does not query before the active plan resolves', () => {
    renderHook(() => usePlanificationVisibilityQuery(''), {
      wrapper: wrapperFor(makeClient()),
    });
    expect(mockedGet).not.toHaveBeenCalled();
  });

  it('stores the confirmed response and invalidates the visibility root', async () => {
    const response = {
      planificationId: 'plan-1',
      configuredIsPublic: true,
      effectiveIsPublic: true,
    };
    mockedSet.mockResolvedValue(response);
    const queryClient = makeClient();
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    const { result } = renderHook(
      () => useSetPlanificationVisibilityMutation({ planificationId: 'plan-1' }),
      { wrapper: wrapperFor(queryClient) },
    );

    result.current.mutate(true);
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(mockedSet).toHaveBeenCalledWith('plan-1', true);
    expect(
      queryClient.getQueryData([...TRAINING_VISIBILITY_KEY, 'planification', 'plan-1']),
    ).toEqual(response);
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: TRAINING_VISIBILITY_KEY,
    });
  });

  it('keeps the last confirmed response when the mutation fails', async () => {
    mockedSet.mockRejectedValue(new Error('conflict'));
    const queryClient = makeClient();
    const key = [...TRAINING_VISIBILITY_KEY, 'planification', 'plan-1'];
    const confirmed = {
      planificationId: 'plan-1',
      configuredIsPublic: null,
      effectiveIsPublic: false,
    };
    queryClient.setQueryData(key, confirmed);
    const { result } = renderHook(
      () => useSetPlanificationVisibilityMutation({ planificationId: 'plan-1' }),
      { wrapper: wrapperFor(queryClient) },
    );

    result.current.mutate(true);
    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(queryClient.getQueryData(key)).toEqual(confirmed);
  });
});
