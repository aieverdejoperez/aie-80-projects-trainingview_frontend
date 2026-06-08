'use client';

// useLibraryQuery — TanStack Query hook para GET planning/library.
//
// Envuelve `getLibrary` del contrato library. El container pasa los filtros
// opcionales (q/kind); el view nunca consume este hook directamente.

import { useQuery } from '@tanstack/react-query';

import {
  type LibraryParams,
  type LibraryResponse,
  getLibrary,
} from '../contracts/library.contract';

export function useLibraryQuery(params?: LibraryParams) {
  return useQuery<LibraryResponse>({
    queryKey: ['planning', 'library', params ?? {}],
    queryFn: () => getLibrary(params),
    staleTime: 60 * 1000,
  });
}
