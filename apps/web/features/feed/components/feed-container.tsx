'use client';

// feed-container.tsx — wiring del stream social (R009). Cablea useFeedQuery + la
// mutación de like, y mantiene el id con like en curso. Renderiza <FeedView/>.
//
// v0 estructura-antes-de-mockup: el like es una mutación real (optimista vía
// invalidación del feed). El comentar aún no tiene composer en este frame, así que
// onComment dispara el eventId (en el view) e invalida la lista de comentarios del
// item para que el panel de comentarios —cuando Laurent lo diseñe— refetchee fresco.
// useFeedCommentsQuery / useCommentFeedItemMutation quedan listos en api/queries
// para ese panel.

import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import type { FeedItem } from '../api/contracts/feed.contract';
import { FEED_QUERY_KEY, useFeedQuery, useLikeFeedItemMutation } from '../api/queries';
import { FeedView } from './feed-view';

export function FeedContainer() {
  const queryClient = useQueryClient();
  const [pendingLikeId, setPendingLikeId] = useState<string | null>(null);

  const feedQuery = useFeedQuery();
  const like = useLikeFeedItemMutation({
    onSuccess: () => {
      setPendingLikeId(null);
      queryClient.invalidateQueries({ queryKey: FEED_QUERY_KEY });
    },
    onError: () => setPendingLikeId(null),
  });

  const handleLike = (item: FeedItem) => {
    if (like.isPending) return;
    setPendingLikeId(item.id);
    like.mutate(item.id);
  };

  const handleComment = (item: FeedItem) => {
    queryClient.invalidateQueries({
      queryKey: [...FEED_QUERY_KEY, item.id, 'comments'],
    });
  };

  return (
    <FeedView
      items={feedQuery.data?.items ?? []}
      loading={feedQuery.isPending}
      error={feedQuery.isError}
      pendingLikeId={pendingLikeId}
      onLike={handleLike}
      onComment={handleComment}
    />
  );
}
