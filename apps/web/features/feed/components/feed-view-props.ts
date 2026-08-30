// feed-view-props.ts — contrato visual del muro (R009).
//
// Fichero propio (guard B10) para que un re-export de diseño regenere el view sin pisar
// el contrato. El view es PURO: la forma de los datos y los callbacks que el contenedor
// cablea; nada de estado ni de peticiones aquí.
//
// `renderItem` es una función y no una lista de props porque cada publicación puede
// llevar debajo su panel de comentarios, y ese panel SÍ hace peticiones. El guard B8
// prohíbe que un `*-view.tsx` toque `api/`, así que el view no puede montarlo: pide al
// contenedor que le devuelva la publicación ya montada. Es la misma razón por la que el
// view recibe `onRetry` en vez de quedarse con el objeto de la consulta.

import type { ReactNode } from 'react';
import type { FeedItem } from '../api/contracts/feed.contract';

export interface FeedViewProps {
  /** Publicaciones del muro. */
  items: FeedItem[];
  /**
   * A cuánta gente sigo — la primera mitad del subtítulo del nodo («Sigues a 128 personas ·
   * 14 actividades nuevas hoy», `19135:7405`). Ausente si la respuesta no lo trae, y
   * entonces el subtítulo dice sólo lo que sabe.
   */
  followingCount?: number | null;
  loading: boolean;
  error: boolean;
  /** id de la publicación con una reacción en vuelo (o null). */
  pendingLikeId: string | null;
  /** Reintenta la carga del muro tras una avería. */
  onRetry: () => void;
  /** Devuelve la publicación ya montada, con su panel de comentarios si toca. */
  renderItem: (item: FeedItem, reaccionEnVuelo: boolean) => ReactNode;
  /**
   * Tira de «hoy en tu muro», ya montada por el contenedor.
   *
   * Entra por props y no se monta aquí por la misma razón que `renderItem`: quien decide
   * qué items hay es el contenedor, y la vista es pura.
   */
  momentos?: ReactNode;
  /** Compositor de publicación, montado por el contenedor (hace `POST feed`). */
  compositor?: ReactNode;
}
