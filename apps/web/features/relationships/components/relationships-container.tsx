'use client';
import { refreshSession } from '@/lib/auth/refresh-session';
import { getAccessToken, getAccessTokenUserId } from '@/lib/auth/session';
import { useEffect, useState } from 'react';
import {
  useAcceptUserRelationMutation,
  useRejectUserRelationMutation,
  useRelationshipCandidatesQuery,
  useRequestUserRelationMutation,
  useUserRelationsQuery,
} from '../api/queries';
import { type RelationshipTab, RelationshipsView } from './relationships-view';
export function RelationshipsContainer() {
  const [currentUserId, setCurrentUserId] = useState(
    () => getAccessTokenUserId(getAccessToken() ?? '') ?? '',
  );
  const [tab, setTab] = useState<RelationshipTab>('received');
  const [recipientId, setRecipientId] = useState('');
  const query = useUserRelationsQuery();
  const candidates = useRelationshipCandidatesQuery();
  const request = useRequestUserRelationMutation();
  const accept = useAcceptUserRelationMutation();
  const reject = useRejectUserRelationMutation();

  useEffect(() => {
    if (getAccessToken()) return;
    void refreshSession().then((refreshed) => {
      if (refreshed) {
        setCurrentUserId(getAccessTokenUserId(getAccessToken() ?? '') ?? '');
      }
    });
  }, []);

  return (
    <RelationshipsView
      currentUserId={currentUserId}
      relations={query.data ?? []}
      candidateUsers={(candidates.data ?? []).filter((candidate) => candidate.id !== currentUserId)}
      tab={tab}
      onTabChange={setTab}
      recipientId={recipientId}
      onRecipientChange={setRecipientId}
      onRequest={() => request.mutate(recipientId.trim())}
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
