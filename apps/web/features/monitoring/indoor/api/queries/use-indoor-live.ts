'use client';

// useIndoorLiveQuery — TanStack Query hook para GET monitoring/indoor/live.
//
// Envuelve `getIndoorLive` del contrato. Sesión en vivo → refetch corto. El view
// nunca consume este hook directamente; lo cablea el container.

import { useQuery } from '@tanstack/react-query';

import { getIndoorLive } from '../contracts/indoor-live.contract';

export function useIndoorLiveQuery() {
  return useQuery({
    queryKey: ['monitoring', 'indoor', 'live'],
    queryFn: () => getIndoorLive(),
    staleTime: 2 * 1000,
  });
}
