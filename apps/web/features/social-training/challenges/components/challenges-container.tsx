'use client';

// challenges-container.tsx — wiring de social-training/challenges. Cablea
// useTrainingChallengesQuery + mutation join. Renderiza <ChallengesView/>. Invalida la
// query al completar para reflejar joined + progress inicial.

import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import type { TrainingChallenge } from '../api/contracts/challenges.contract';
import { useJoinChallengeMutation, useTrainingChallengesQuery } from '../api/queries';
import { ChallengesView } from './challenges-view';

export function ChallengesContainer() {
  const queryClient = useQueryClient();
  const { data, isPending, isError } = useTrainingChallengesQuery();
  const [pendingId, setPendingId] = useState<string | null>(null);

  const join = useJoinChallengeMutation({
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ['social-training', 'challenges'],
      }),
  });

  const handleJoin = (challenge: TrainingChallenge) => {
    setPendingId(challenge.id);
    join.mutate(challenge.id, { onSettled: () => setPendingId(null) });
  };

  return (
    <ChallengesView
      challenges={data?.challenges ?? []}
      loading={isPending}
      error={isError}
      pendingId={pendingId}
      onJoin={handleJoin}
    />
  );
}
