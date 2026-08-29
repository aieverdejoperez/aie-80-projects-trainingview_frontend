// social-training/groups — TanStack Query hooks (listado + join/leave).
//
// Query: listado de grupos descubribles. Mutaciones: unirse / salir. Envuelven las
// funciones tipadas del contrato groups. Los side effects (invalidación de cache,
// tracking, toasts) viven en el container vía onSuccess/onError.

'use client';

import { useMutation, useQuery } from '@tanstack/react-query';

import {
  type GroupMembershipResponse,
  type TrainingGroupsResponse,
  getTrainingGroups,
  joinTrainingGroup,
  leaveTrainingGroup,
} from '../contracts/groups.contract';

export function useTrainingGroupsQuery() {
  return useQuery<TrainingGroupsResponse>({
    queryKey: ['social-training', 'groups'],
    queryFn: () => getTrainingGroups(),
    staleTime: 60 * 1000,
  });
}

export interface UseJoinGroupMutationOptions {
  onSuccess?: (data: GroupMembershipResponse) => void;
  onError?: (error: unknown) => void;
}

export function useJoinGroupMutation(options: UseJoinGroupMutationOptions = {}) {
  return useMutation<GroupMembershipResponse, unknown, string>({
    mutationFn: (groupId) => joinTrainingGroup(groupId),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}

export interface UseLeaveGroupMutationOptions {
  onSuccess?: (data: GroupMembershipResponse) => void;
  onError?: (error: unknown) => void;
}

export function useLeaveGroupMutation(options: UseLeaveGroupMutationOptions = {}) {
  return useMutation<GroupMembershipResponse, unknown, string>({
    mutationFn: (groupId) => leaveTrainingGroup(groupId),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}
