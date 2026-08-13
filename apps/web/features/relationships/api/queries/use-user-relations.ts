'use client';

import { normalizeApiError } from '@/lib/api/api-error';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  USER_RELATIONS_KEY,
  acceptUserRelation,
  getUserRelation,
  listUserRelations,
  rejectUserRelation,
  requestUserRelation,
  searchUsers,
} from '../contracts/relationships.contract';

const normalized = async <T>(action: () => Promise<T>): Promise<T> => {
  try {
    return await action();
  } catch (error) {
    throw await normalizeApiError(error);
  }
};
export function useUserRelationsQuery() {
  return useQuery({
    queryKey: USER_RELATIONS_KEY,
    queryFn: () => normalized(listUserRelations),
    staleTime: 30_000,
  });
}
export function useUserRelationQuery(relationId: string | undefined) {
  return useQuery({
    queryKey: [...USER_RELATIONS_KEY, relationId],
    queryFn: () => normalized(() => getUserRelation(relationId as string)),
    enabled: Boolean(relationId),
  });
}
function useRelationMutation(action: (id: string) => Promise<unknown>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => normalized(() => action(id)),
    onSuccess: (_data, id) => {
      client.invalidateQueries({ queryKey: USER_RELATIONS_KEY });
      client.invalidateQueries({ queryKey: [...USER_RELATIONS_KEY, id] });
    },
  });
}
export function useRequestUserRelationMutation() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (recipientId: string) => normalized(() => requestUserRelation(recipientId)),
    onSuccess: () => client.invalidateQueries({ queryKey: USER_RELATIONS_KEY }),
  });
}
export function useAcceptUserRelationMutation() {
  return useRelationMutation(acceptUserRelation);
}
export function useRejectUserRelationMutation() {
  return useRelationMutation(rejectUserRelation);
}

export function useRelationshipCandidatesQuery() {
  return useQuery({
    queryKey: ['users', 'search', 'relationships'] as const,
    queryFn: () => normalized(() => searchUsers()),
    staleTime: 60_000,
  });
}
