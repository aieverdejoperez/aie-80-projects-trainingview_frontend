'use client';

// useNetworkQuery — TanStack Query hook para GET train-link/network.
//
// Envuelve `getNetwork` del contrato network. El container consume este hook;
// el view (presentación pura) nunca lo toca (regla B8).

import { useQuery } from '@tanstack/react-query';

import { getNetwork } from '../contracts/network.contract';

export function useNetworkQuery() {
  return useQuery({
    queryKey: ['train-link', 'network'],
    queryFn: () => getNetwork(),
    staleTime: 60 * 1000,
  });
}
