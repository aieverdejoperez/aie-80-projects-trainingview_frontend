'use client';

// useContractsQuery — TanStack Query hook para GET train-link/contracts.
//
// Envuelve `getContracts` del contrato contracts. El container consume este hook;
// el view (presentación pura) nunca lo toca (regla B8).

import { useQuery } from '@tanstack/react-query';

import { getContracts } from '../contracts/contracts.contract';

export function useContractsQuery() {
  return useQuery({
    queryKey: ['train-link', 'contracts'],
    queryFn: () => getContracts(),
    staleTime: 60 * 1000,
  });
}
