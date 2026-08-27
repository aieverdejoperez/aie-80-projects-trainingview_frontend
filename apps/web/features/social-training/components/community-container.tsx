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
  // «Lo social fallo» NO es «la pantalla fallo». El Figma lo separa en su cuarto estado
  // vacio (5m): «Las reacciones y la clasificacion no han cargado. El resto de la
  // actividad se ve con normalidad».
  //
  // Estaba escrito con `||`, asi que si UNA sola de las cuatro consultas fallaba se
  // tumbaba el hub entero y las otras tres —que habian cargado bien— no se veian. Con
  // `&&` el error ocupa la pantalla solo cuando no ha llegado NADA; si cargan tres de
  // cuatro, se ven las tres y la que falta cae en su estado vacio.
  const isError =
    challengesQuery.isError &&
    groupsQuery.isError &&
    eventsQuery.isError &&
    gamificationQuery.isError;

  const reintentar = () => {
    challengesQuery.refetch();
    groupsQuery.refetch();
    eventsQuery.refetch();
    gamificationQuery.refetch();
  };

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
      onRetry={reintentar}
    />
  );
}
