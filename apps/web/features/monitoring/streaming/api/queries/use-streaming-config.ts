'use client';

// useStreamingConfigQuery — TanStack Query hook para GET monitoring/streaming/config.
//
// Envuelve `getStreamingConfig` del contrato. El view nunca consume este hook
// directamente; lo cablea el container.

import { useQuery } from '@tanstack/react-query';

import { getStreamingConfig } from '../contracts/streaming-config.contract';

export function useStreamingConfigQuery() {
  return useQuery({
    queryKey: ['monitoring', 'streaming', 'config'],
    queryFn: () => getStreamingConfig(),
    staleTime: 60 * 1000,
  });
}
