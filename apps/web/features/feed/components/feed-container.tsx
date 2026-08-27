'use client';

// feed-container.tsx — cableado del muro (R009).
//
// Aquí vive TODO lo que toca la red: la consulta del muro, la reacción y el panel de
// comentarios de cada publicación. El view es puro y la tarjeta también; por eso la
// publicación se monta aquí y se le pasa al view ya hecha (`renderItem`).
//
// LA REACCIÓN ES OPTIMISTA, Y ESO NO ES UN ADORNO. El endpoint de like alterna en el
// servidor (`FeedEndpoints.cs:104-119`: si ya existe el like lo borra, si no lo crea).
// Sin pintado optimista, entre el clic y la respuesta el botón se queda igual y la
// reacción natural es volver a pulsarlo — lo que dispara el alternado otra vez y
// deshace lo que acabas de hacer. El estado optimista es lo que impide ese doble clic
// destructivo, no un efecto bonito.

import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import type { FeedItem } from '../api/contracts/feed.contract';
import { FEED_QUERY_KEY, useFeedQuery, useLikeFeedItemMutation } from '../api/queries';
import { CommentsPanel } from './comments-panel';
import { FeedView } from './feed-view';
import { WorkoutPostCard } from './workout-post-card';

export function FeedContainer() {
  const queryClient = useQueryClient();
  const [pendingLikeId, setPendingLikeId] = useState<string | null>(null);
  /** Publicaciones con el panel de comentarios desplegado. */
  const [abiertos, setAbiertos] = useState<ReadonlySet<string>>(() => new Set());

  const feedQuery = useFeedQuery();

  const like = useLikeFeedItemMutation({
    onSuccess: () => {
      setPendingLikeId(null);
      queryClient.invalidateQueries({ queryKey: FEED_QUERY_KEY });
    },
    onError: () => {
      setPendingLikeId(null);
      // Se refresca también al fallar: el estado optimista del botón tiene que volver a
      // la verdad del servidor, no quedarse con lo que quisimos que pasara.
      queryClient.invalidateQueries({ queryKey: FEED_QUERY_KEY });
    },
  });

  const handleLike = (item: FeedItem) => {
    if (like.isPending) return;
    setPendingLikeId(item.id);
    like.mutate(item.id);
  };

  const alternarComentarios = (item: FeedItem) => {
    setAbiertos((previos) => {
      const siguiente = new Set(previos);
      if (siguiente.has(item.id)) {
        siguiente.delete(item.id);
      } else {
        siguiente.add(item.id);
        // Al abrir se pide fresco: el contador de la publicación puede venir de una
        // consulta de hace 30 s y los comentarios son justo lo que cambia entre medias.
        queryClient.invalidateQueries({ queryKey: [...FEED_QUERY_KEY, item.id, 'comments'] });
      }
      return siguiente;
    });
  };

  return (
    <FeedView
      items={feedQuery.data?.items ?? []}
      loading={feedQuery.isPending}
      error={feedQuery.isError}
      pendingLikeId={pendingLikeId}
      onRetry={() => feedQuery.refetch()}
      renderItem={(item, reaccionEnVuelo) => {
        const abierto = abiertos.has(item.id);
        return (
          <WorkoutPostCard
            item={item}
            liking={reaccionEnVuelo}
            comentariosAbiertos={abierto}
            onLike={handleLike}
            onComment={alternarComentarios}
          >
            {abierto ? (
              <CommentsPanel
                itemId={item.id}
                // Un comentario nuevo cambia `commentCount` de la publicación, que vive
                // en la consulta del muro, no en la de comentarios.
                onComentarioCreado={() =>
                  queryClient.invalidateQueries({ queryKey: FEED_QUERY_KEY })
                }
              />
            ) : null}
          </WorkoutPostCard>
        );
      }}
    />
  );
}
