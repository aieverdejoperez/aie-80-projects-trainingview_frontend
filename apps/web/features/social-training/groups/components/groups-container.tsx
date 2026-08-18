'use client';

// groups-container.tsx — wiring de social-training/groups. Cablea useTrainingGroupsQuery
// + mutations join/leave. Renderiza <GroupsView/>. Invalida la query al completar la
// acción para reflejar el nuevo estado de membresía.

import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import type { TrainingGroup } from '../api/contracts/groups.contract';
import {
  useJoinGroupMutation,
  useLeaveGroupMutation,
  useTrainingGroupsQuery,
} from '../api/queries';
import { GroupsView } from './groups-view';

export function GroupsContainer() {
  const queryClient = useQueryClient();
  const { data, isPending, isError } = useTrainingGroupsQuery();
  const [pendingId, setPendingId] = useState<string | null>(null);

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ['social-training', 'groups'] });
  const join = useJoinGroupMutation({ onSuccess: invalidate });
  const leave = useLeaveGroupMutation({ onSuccess: invalidate });

  const handleJoin = (group: TrainingGroup) => {
    setPendingId(group.id);
    join.mutate(group.id, { onSettled: () => setPendingId(null) });
  };
  const handleLeave = (group: TrainingGroup) => {
    setPendingId(group.id);
    leave.mutate(group.id, { onSettled: () => setPendingId(null) });
  };

  return (
    <GroupsView
      groups={data?.groups ?? []}
      loading={isPending}
      error={isError}
      pendingId={pendingId}
      onJoin={handleJoin}
      onLeave={handleLeave}
    />
  );
}
