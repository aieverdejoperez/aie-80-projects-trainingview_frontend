// social-training/league — hooks de la liga y de los retos con premio.
//
// Envuelven las funciones tipadas de `league.contract.ts` y `sponsored.contract.ts`. Los
// efectos (invalidar, avisar) viven en el contenedor, no aquí.

'use client';

import { useMutation, useQuery } from '@tanstack/react-query';

import { type MyLeagueResponse, getMyLeague, leaveMyLeague } from '../contracts/league.contract';
import {
  type SponsoredChallengesResponse,
  type SponsoredJoinResponse,
  getSponsoredChallenges,
  joinSponsoredChallenge,
} from '../contracts/sponsored.contract';

export const CLAVE_LIGA = ['social-training', 'league'] as const;
export const CLAVE_PATROCINADOS = ['social-training', 'sponsored-challenges'] as const;

export function useMyLeagueQuery() {
  return useQuery<MyLeagueResponse>({
    queryKey: CLAVE_LIGA,
    queryFn: () => getMyLeague(),
    staleTime: 60 * 1000,
  });
}

export function useLeaveLeagueMutation(
  options: {
    onSuccess?: (data: MyLeagueResponse) => void;
    onError?: (error: unknown) => void;
  } = {},
) {
  return useMutation<MyLeagueResponse, unknown, void>({
    mutationFn: () => leaveMyLeague(),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}

export function useSponsoredChallengesQuery() {
  return useQuery<SponsoredChallengesResponse>({
    queryKey: CLAVE_PATROCINADOS,
    queryFn: () => getSponsoredChallenges(),
    staleTime: 60 * 1000,
  });
}

export function useJoinSponsoredMutation(
  options: {
    onSuccess?: (data: SponsoredJoinResponse) => void;
    onError?: (error: unknown) => void;
  } = {},
) {
  return useMutation<SponsoredJoinResponse, unknown, string>({
    mutationFn: (id) => joinSponsoredChallenge(id),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}
