'use client';

// useTestProtocolsQuery — TanStack Query hook para GET monitoring/test/protocols.
//
// Envuelve `getTestProtocols` del contrato. Catálogo estable → staleTime largo. El
// view nunca consume este hook directamente; lo cablea el container.

import { useQuery } from '@tanstack/react-query';

import { getTestProtocols } from '../contracts/test-protocols.contract';

export function useTestProtocolsQuery() {
  return useQuery({
    queryKey: ['monitoring', 'test', 'protocols'],
    queryFn: () => getTestProtocols(),
    staleTime: 5 * 60 * 1000,
  });
}
