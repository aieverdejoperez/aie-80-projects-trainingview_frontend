'use client';

// useMyCoachesQuery — TanStack Query hook para GET planning/my-coaches.
//
// Envuelve `getMyCoaches` del contrato my-coaches. El container lo consume; el
// view nunca consume este hook directamente.

import { useQuery } from '@tanstack/react-query';

import { type MyCoachesResponse, getMyCoaches } from '../contracts/my-coaches.contract';

export function useMyCoachesQuery() {
  return useQuery<MyCoachesResponse>({
    queryKey: ['planning', 'my-coaches'],
    queryFn: getMyCoaches,
    staleTime: 60 * 1000,
  });
}
