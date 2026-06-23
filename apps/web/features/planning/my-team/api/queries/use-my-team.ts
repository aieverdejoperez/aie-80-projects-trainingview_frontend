'use client';

// useMyTeamQuery — TanStack Query hook para GET planning/my-team.
//
// Envuelve `getMyTeam` del contrato my-team. El container lo consume; el view
// nunca consume este hook directamente.

import { useQuery } from '@tanstack/react-query';

import { type MyTeamResponse, getMyTeam } from '../contracts/my-team.contract';

export function useMyTeamQuery() {
  return useQuery<MyTeamResponse>({
    queryKey: ['planning', 'my-team'],
    queryFn: getMyTeam,
    staleTime: 60 * 1000,
  });
}
