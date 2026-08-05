// Tests de hooks — mutaciones del resultado de actividad (R12 / TV-863).
// Verifican: llamada a la función tipada del contrato, invalidación de la query
// del calendario (el estado completed/planned es derivado y viaja en esa
// proyección) y propagación de onSuccess/onError.

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  recordActivityResultRequest,
  removeActivityResultRequest,
} from '../contracts/activity-result.contract';
import {
  CALENDAR_QUERY_KEY,
  useRecordActivityResultMutation,
  useRemoveActivityResultMutation,
} from './use-activities';

vi.mock('../contracts/activity-result.contract', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../contracts/activity-result.contract')>();
  return {
    ...actual,
    recordActivityResultRequest: vi.fn(),
    removeActivityResultRequest: vi.fn(),
  };
});

const mockedRecord = vi.mocked(recordActivityResultRequest);
const mockedRemove = vi.mocked(removeActivityResultRequest);

const ACTIVITY_ID = '9c8b7a6d-5e4f-4a3b-2c1d-0e9f8a7b6c5d';

const RESULT_VIEW = {
  activityId: ACTIVITY_ID,
  recordedAtUtc: '2026-07-26T07:30:00Z',
  status: 'completed',
} as const;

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

describe('useRecordActivityResultMutation', () => {
  it('registra con cuerpo vacío por defecto e invalida la query del calendario', async () => {
    mockedRecord.mockResolvedValue(RESULT_VIEW);
    const queryClient = makeClient();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
    const onSuccess = vi.fn();
    const { result } = renderHook(() => useRecordActivityResultMutation({ onSuccess }), {
      wrapper: wrapperFor(queryClient),
    });

    result.current.mutate({ activityId: ACTIVITY_ID });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(mockedRecord).toHaveBeenCalledWith(ACTIVITY_ID, {});
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: CALENDAR_QUERY_KEY,
    });
    expect(onSuccess).toHaveBeenCalledWith(RESULT_VIEW);
  });

  it('pasa las métricas al contrato cuando se aportan', async () => {
    mockedRecord.mockResolvedValue({ ...RESULT_VIEW, rpe: 7, durationMin: 55 });
    const queryClient = makeClient();
    const { result } = renderHook(() => useRecordActivityResultMutation(), {
      wrapper: wrapperFor(queryClient),
    });

    result.current.mutate({
      activityId: ACTIVITY_ID,
      body: { rpe: 7, durationMin: 55 },
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(mockedRecord).toHaveBeenCalledWith(ACTIVITY_ID, {
      rpe: 7,
      durationMin: 55,
    });
  });

  it('propaga el error (409 result_already_exists) sin invalidar el calendario', async () => {
    mockedRecord.mockRejectedValue(new Error('result_already_exists'));
    const queryClient = makeClient();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
    const onError = vi.fn();
    const { result } = renderHook(() => useRecordActivityResultMutation({ onError }), {
      wrapper: wrapperFor(queryClient),
    });

    result.current.mutate({ activityId: ACTIVITY_ID });
    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(invalidateSpy).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalled();
  });
});

describe('useRemoveActivityResultMutation', () => {
  it('retira el resultado e invalida la query del calendario', async () => {
    mockedRemove.mockResolvedValue(undefined);
    const queryClient = makeClient();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
    const onSuccess = vi.fn();
    const { result } = renderHook(() => useRemoveActivityResultMutation({ onSuccess }), {
      wrapper: wrapperFor(queryClient),
    });

    result.current.mutate({ activityId: ACTIVITY_ID });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(mockedRemove).toHaveBeenCalledWith(ACTIVITY_ID);
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: CALENDAR_QUERY_KEY,
    });
    expect(onSuccess).toHaveBeenCalled();
  });

  it('propaga el error (404 result_not_found) sin invalidar el calendario', async () => {
    mockedRemove.mockRejectedValue(new Error('result_not_found'));
    const queryClient = makeClient();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
    const onError = vi.fn();
    const { result } = renderHook(() => useRemoveActivityResultMutation({ onError }), {
      wrapper: wrapperFor(queryClient),
    });

    result.current.mutate({ activityId: ACTIVITY_ID });
    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(invalidateSpy).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalled();
  });
});
