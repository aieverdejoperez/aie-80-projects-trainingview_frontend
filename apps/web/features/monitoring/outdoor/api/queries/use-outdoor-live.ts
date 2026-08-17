'use client';

// useOutdoorLiveQuery — TanStack Query hook para GET monitoring/outdoor/live.
//
// Envuelve `getOutdoorLive` del contrato. Sesión en vivo → refetch corto. El view
// nunca consume este hook directamente; lo cablea el container.

import { useQuery } from '@tanstack/react-query';

import { getOutdoorLive } from '../contracts/outdoor-live.contract';

export function useOutdoorLiveQuery() {
  return useQuery({
    queryKey: ['monitoring', 'outdoor', 'live'],
    queryFn: () => getOutdoorLive(),
    staleTime: 2 * 1000,
  });
}
