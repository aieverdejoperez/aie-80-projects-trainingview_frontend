import { type QueryClient, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { scheduleActivityRequest } from '../../activities/api/contracts/activities.contract';
import type { ProgrammingEvent } from '../api/contracts/programming-view.contract';
import type { ProgrammingApiSync } from '../components/programming-view-props';

// Actualización optimista del drag&drop sobre las cachés de LISTA del programmingio
export function applyOptimisticMove(
  queryClient: QueryClient,
  eventId: string,
  targetDateISO: string,
  targetTimeUtc = '09:00:00Z',
): void {
  queryClient.setQueriesData(
    {
      predicate: (query) => {
        const key = query.queryKey;
        return (
          key.length === 3 &&
          key[0] === 'planning' &&
          key[1] === 'programming' &&
          typeof key[2] === 'object' &&
          key[2] !== null
        );
      },
    },
    (old: unknown) => {
      if (!Array.isArray(old)) return old;
      return (old as ProgrammingEvent[]).map((ev) =>
        ev.eventId === eventId || ev.sessionId === eventId
          ? {
              ...ev,
              startAtUtc: `${targetDateISO}T${targetTimeUtc}`,
              date: targetDateISO,
              scheduled: true,
            }
          : ev,
      );
    },
  );
}

interface UseProgrammingSyncProps {
  isPending: boolean;
  isError: boolean;
  hasData: boolean;
  hasTimedOut: boolean;
}

export function useProgrammingSync({
  isPending,
  isError,
  hasData,
  hasTimedOut,
}: UseProgrammingSyncProps) {
  const queryClient = useQueryClient();
  const [moveSyncFailed, setMoveSyncFailed] = useState(false);

  const [isSyncing, setIsSyncing] = useState(false);
  const pendingMovesRef = useRef(
    new Map<string, { targetDateISO: string; targetTimeUtc: string }>(),
  );
  const flushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flushPendingMoves = useCallback(
    async (init?: { keepalive?: boolean }) => {
      if (pendingMovesRef.current.size === 0) return;
      setIsSyncing(true);
      const moves = Array.from(pendingMovesRef.current.entries());

      let hadErrors = false;
      for (const [eventId, moveInfo] of moves) {
        try {
          await scheduleActivityRequest(
            eventId,
            {
              startAtUtc: `${moveInfo.targetDateISO}T${moveInfo.targetTimeUtc}`,
            },
            { keepalive: init?.keepalive },
          );
          if (pendingMovesRef.current.get(eventId) === moveInfo) {
            pendingMovesRef.current.delete(eventId);
          }
        } catch (err) {
          hadErrors = true;
          console.error('[ProgrammingBoard] Error sincronizando movimiento:', err);
        }
      }
      setMoveSyncFailed(hadErrors);
      setIsSyncing(false);
      queryClient.invalidateQueries({ queryKey: ['planning', 'programming'] });
      queryClient.invalidateQueries({ queryKey: ['planning', 'day'] });
    },
    [queryClient],
  );

  useEffect(() => {
    return () => {
      if (flushTimerRef.current) clearTimeout(flushTimerRef.current);
      void flushPendingMoves();
    };
  }, [flushPendingMoves]);

  useEffect(() => {
    const onBeforeUnload = () => {
      if (flushTimerRef.current) clearTimeout(flushTimerRef.current);
      void flushPendingMoves({ keepalive: true });
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [flushPendingMoves]);

  const onMoveEvent = useCallback(
    (eventId: string, targetDateISO: string, targetTimeUtc = '09:00:00Z') => {
      applyOptimisticMove(queryClient, eventId, targetDateISO, targetTimeUtc);
      pendingMovesRef.current.set(eventId, { targetDateISO, targetTimeUtc });

      if (flushTimerRef.current) clearTimeout(flushTimerRef.current);
      flushTimerRef.current = setTimeout(() => {
        void flushPendingMoves();
      }, 500);
    },
    [queryClient, flushPendingMoves],
  );

  const onResizeEvent = useCallback(
    async (eventId: string, startAtUtc: string, durationMin: number) => {
      try {
        await scheduleActivityRequest(eventId, { startAtUtc, durationMin });
        queryClient.invalidateQueries({
          queryKey: ['planning', 'programming'],
        });
      } catch (err) {
        console.error('[ProgrammingBoard] Error redimensionando evento:', err);
        setMoveSyncFailed(true);
      }
    },
    [queryClient],
  );

  const apiSync: ProgrammingApiSync =
    hasTimedOut || moveSyncFailed || (isError && !hasData)
      ? 'error'
      : isPending && !hasData
        ? 'loading'
        : 'ready';

  return {
    onMoveEvent,
    onResizeEvent,
    apiSync,
    isSyncing,
  };
}
