// social-training/challenges — TanStack Query hooks (listado + join).
//
// Query: listado de retos. Mutación: unirse a un reto. Envuelven las funciones
// tipadas del contrato challenges. Los side effects viven en el container vía
// onSuccess/onError.

'use client';

import { useMutation, useQuery } from '@tanstack/react-query';

import {
  type ChallengeJoinResponse,
  type TrainingChallengesResponse,
  getTrainingChallenges,
  joinTrainingChallenge,
} from '../contracts/challenges.contract';

export function useTrainingChallengesQuery() {
  return useQuery<TrainingChallengesResponse>({
    queryKey: ['social-training', 'challenges'],
    queryFn: () => getTrainingChallenges(),
    staleTime: 60 * 1000,
  });
}

export interface UseJoinChallengeMutationOptions {
  onSuccess?: (data: ChallengeJoinResponse) => void;
  onError?: (error: unknown) => void;
}

export function useJoinChallengeMutation(options: UseJoinChallengeMutationOptions = {}) {
  return useMutation<ChallengeJoinResponse, unknown, string>({
    mutationFn: (challengeId) => joinTrainingChallenge(challengeId),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}
