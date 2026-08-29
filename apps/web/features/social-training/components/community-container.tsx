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
import {
  useSaveRouteMutation,
  useSharedRoutesQuery,
  useUnsaveRouteMutation,
} from '../routes/api/queries/use-routes';
import { CommunityView } from './community-view';

export function CommunityContainer() {
  const queryClient = useQueryClient();

  const challengesQuery = useTrainingChallengesQuery();
  const groupsQuery = useTrainingGroupsQuery();
  const eventsQuery = useTrainingEventsQuery();
  const gamificationQuery = useGamificationSummaryQuery();
  // LAS RUTAS FALTABAN EN EL BUSCADOR, y tienen endpoint real
  // (`GET social-training/routes`). El S6 las lista entre lo que se puede buscar; aqui
  // eran lo unico de los cuatro bloques con datos que no se podia encontrar.
  const routesQuery = useSharedRoutesQuery();
  const invalidarRutas = () =>
    queryClient.invalidateQueries({ queryKey: ['social-training', 'routes'] });
  const guardarRuta = useSaveRouteMutation({ onSuccess: invalidarRutas });
  const quitarRuta = useUnsaveRouteMutation({ onSuccess: invalidarRutas });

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
    gamificationQuery.isPending ||
    routesQuery.isPending;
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
    gamificationQuery.isError &&
    routesQuery.isError;

  const reintentar = () => {
    challengesQuery.refetch();
    groupsQuery.refetch();
    eventsQuery.refetch();
    gamificationQuery.refetch();
    routesQuery.refetch();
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
      routes={routesQuery.data?.items ?? []}
      onRsvpEvent={(id) => rsvpEvent.mutate(id)}
      onToggleRoute={(ruta) =>
        ruta.savedByMe ? quitarRuta.mutate(ruta.id) : guardarRuta.mutate(ruta.id)
      }
      onRetry={reintentar}
    />
  );
}
