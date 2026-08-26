'use client';

import { useQueryClient } from '@tanstack/react-query';
import {
  useJoinChallengeMutation,
  useTrainingChallengesQuery,
} from '../challenges/api/queries/use-challenges';
import { useRsvpEventMutation, useTrainingEventsQuery } from '../events/api/queries/use-events';
import { useGamificationSummaryQuery } from '../gamification/api/queries/use-gamification';
import {
  useJoinGroupMutation,
  useLeaveGroupMutation,
  useTrainingGroupsQuery,
} from '../groups/api/queries/use-groups';
import { CommunityView } from './community-view';

export function CommunityContainer() {
  const queryClient = useQueryClient();

  const challengesQuery = useTrainingChallengesQuery();
  const groupsQuery = useTrainingGroupsQuery();
  const eventsQuery = useTrainingEventsQuery();
  const gamificationQuery = useGamificationSummaryQuery();

  const joinChallenge = useJoinChallengeMutation({
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ['social-training', 'challenges'],
      }),
  });

  const joinGroup = useJoinGroupMutation({
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ['social-training', 'groups'],
      }),
  });

  const leaveGroup = useLeaveGroupMutation({
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ['social-training', 'groups'],
      }),
  });

  const rsvpEvent = useRsvpEventMutation({
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ['social-training', 'events'],
      }),
  });

  const isLoading =
    challengesQuery.isPending ||
    groupsQuery.isPending ||
    eventsQuery.isPending ||
    gamificationQuery.isPending;
  const isError =
    challengesQuery.isError ||
    groupsQuery.isError ||
    eventsQuery.isError ||
    gamificationQuery.isError;

  return (
    <CommunityView
      challenges={challengesQuery.data?.items ?? []}
      groups={groupsQuery.data?.items ?? []}
      events={eventsQuery.data?.items ?? []}
      gamification={gamificationQuery.data ?? null}
      loading={isLoading}
      error={isError}
      onJoinChallenge={(id) => joinChallenge.mutate(id)}
      onToggleGroup={(id, isMember) => (isMember ? leaveGroup.mutate(id) : joinGroup.mutate(id))}
      onRsvpEvent={(id) => rsvpEvent.mutate(id)}
    />
  );
}
