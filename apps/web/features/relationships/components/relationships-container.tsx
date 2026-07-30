'use client';
import { getAccessToken, getAccessTokenUserId } from '@/lib/auth/session';
import { useMemo, useState } from 'react';
import {
  useAcceptUserRelationMutation,
  useRejectUserRelationMutation,
  useRequestUserRelationMutation,
  useUserRelationsQuery,
} from '../api/queries';
import { type RelationshipTab, RelationshipsView } from './relationships-view';
const FALLBACK_USER_ID = '00000000-0000-4000-8000-000000000001';
export function RelationshipsContainer() {
  const currentUserId = getAccessTokenUserId(getAccessToken() ?? '') ?? FALLBACK_USER_ID;
  const [tab, setTab] = useState<RelationshipTab>('received');
  const [recipientId, setRecipientId] = useState('00000000-0000-4000-8000-000000000002');
  const query = useUserRelationsQuery();
  const request = useRequestUserRelationMutation();
  const accept = useAcceptUserRelationMutation();
  const reject = useRejectUserRelationMutation();
  const users = useMemo(
    () =>
      [
        { id: '00000000-0000-4000-8000-000000000002', name: 'Núria Camps' },
        { id: '00000000-0000-4000-8000-000000000003', name: 'Santiago Ríos' },
        { id: '00000000-0000-4000-8000-000000000004', name: 'Mara Duarte' },
      ].filter((user) => user.id !== currentUserId),
    [currentUserId],
  );
  return (
    <RelationshipsView
      currentUserId={currentUserId}
      relations={query.data ?? []}
      users={users}
      tab={tab}
      onTabChange={setTab}
      recipientId={recipientId}
      onRecipientChange={setRecipientId}
      onRequest={() => request.mutate(recipientId)}
      requestPending={request.isPending}
      requestSuccess={request.isSuccess}
      requestError={request.error}
      onAccept={(id) => accept.mutate(id)}
      onReject={(id) => reject.mutate(id)}
      transitionPending={accept.isPending || reject.isPending}
      transitionError={accept.error ?? reject.error}
      loading={query.isPending}
      error={query.error}
    />
  );
}
