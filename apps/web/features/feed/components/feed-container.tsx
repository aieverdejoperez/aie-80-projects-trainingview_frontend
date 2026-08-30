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
import {
  FEED_QUERY_KEY,
  useFeedQuery,
  useLikeFeedItemMutation,
  usePublicarMutation,
  useSaveFeedItemMutation,
} from '../api/queries';
import { CommentsPanel } from './comments-panel';
import { FeedView } from './feed-view';
import { ModalDePublicacion } from './modal-de-publicacion';
import { MomentosDeHoy } from './momentos-de-hoy';
import { WorkoutPostCard } from './workout-post-card';

export function FeedContainer() {
  const queryClient = useQueryClient();
  const [pendingLikeId, setPendingLikeId] = useState<string | null>(null);
  /** Publicaciones con el panel de comentarios desplegado. */
  const [abiertos, setAbiertos] = useState<ReadonlySet<string>>(() => new Set());

  const feedQuery = useFeedQuery();

  /**
   * PUBLICAR. Al terminar se invalida la lista y el item nuevo entra arriba con el `id` y
   * la fecha QUE HA PUESTO EL SERVIDOR. Fabricarlo aqui y meterlo en la cache seria mas
   * rapido y mentiria: el primer refresco lo desmentiria.
   */
  const publicar = usePublicarMutation({
    onSuccess: () => queryClient.invalidateQueries({ queryKey: FEED_QUERY_KEY }),
  });

  // GUARDAR, y la mutacion vive AQUI, no en la tarjeta. La tarjeta es una vista pura que
  // recibe `onLike`, `onComment` y ahora `onSave` por prop; meterle react-query dentro rompio
  // seis pruebas que ya existian, y tenian razon.
  const guardar = useSaveFeedItemMutation({
    onSuccess: () => queryClient.invalidateQueries({ queryKey: FEED_QUERY_KEY }),
    onError: () => queryClient.invalidateQueries({ queryKey: FEED_QUERY_KEY }),
  });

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
        queryClient.invalidateQueries({
          queryKey: [...FEED_QUERY_KEY, item.id, 'comments'],
        });
      }
      return siguiente;
    });
  };

  const items = feedQuery.data?.items ?? [];
  const [compositorAbierto, setCompositorAbierto] = useState(false);

  return (
    // UN SOLO ELEMENTO, no un fragmento: este componente se monta como hijo directo de la
    // rejilla de dos columnas del muro, y un fragmento no crea caja — sus hijos se
    // convertirian en dos items de la rejilla y partirian la pagina en dos.
    <div className="flex min-w-0 flex-col gap-5">
      <FeedView
        // EL ORDEN LO DECIDE LA VISTA, NO EL CONTENEDOR. Los momentos y el compositor
        // entran por props para que la pantalla se lea en el orden del S1 (cabecera →
        // momentos → compositor → lista) sin que el contenedor tenga que saber de
        // maquetacion. Antes el compositor iba montado ANTES de `FeedView` y por eso
        // salia encima del titulo de la pantalla.
        // EL COMPOSITOR NO VA SUELTO EN EL FLUJO, y esto es una correccion contra el
        // nodo, no una preferencia. El S1 (`19135:7401`) NO tiene compositor: entre
        // «Momentos de hoy» y la primera publicacion no hay nada. Lo que el diseño
        // ofrece para publicar es la primera casilla de la tira, «+ Tu momento»
        // (`19135:7431/7434`), que aqui llevaba el foco a un compositor que estaba
        // tres dedos mas abajo — o sea, ni se parecia ni se entendia.
        //
        // Ahora «+ Tu momento» ABRE el compositor. Se conserva entero, con su limite,
        // su contador y sus menciones: la funcion no se pierde, cambia de puerta.
        momentos={<MomentosDeHoy items={items} onPublicar={() => setCompositorAbierto(true)} />}
        compositor={null}
        items={items}
        followingCount={feedQuery.data?.followingCount}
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
              onSave={(it: FeedItem) => guardar.mutate(it.id)}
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

      {compositorAbierto ? (
        <ModalDePublicacion
          publicando={publicar.isPending}
          error={publicar.isError}
          onCerrar={() => setCompositorAbierto(false)}
          onPublicar={(texto) =>
            publicar.mutate({ text: texto }, { onSuccess: () => setCompositorAbierto(false) })
          }
        />
      ) : null}
    </div>
  );
}
