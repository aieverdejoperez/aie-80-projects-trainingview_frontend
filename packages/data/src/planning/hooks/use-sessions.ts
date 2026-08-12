'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CreateSession } from '@tv/types/planning';
import { useRepo } from '../../context';

export const sessionsQueryKey = (athleteId: string) => ['planning', 'sessions', athleteId] as const;

export function useSessions(athleteId: string) {
  const planning = useRepo('planning');
  return useQuery({
    queryKey: sessionsQueryKey(athleteId),
    queryFn: () => planning.getSessions(athleteId),
    enabled: !!athleteId,
  });
}

export function useCreateSession(athleteId: string) {
  const planning = useRepo('planning');
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateSession) => planning.createSession(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: sessionsQueryKey(athleteId) }),
  });
}
