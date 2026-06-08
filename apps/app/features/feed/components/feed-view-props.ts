// feed-view-props.ts — contrato visual de la pantalla feed (R009 — stream social).
// Archivo propio (guard B10) para que un re-export de diseño regenere el view sin
// pisar el contrato. El view es PURO: la forma de los datos + los callbacks que el
// container cablea; nada de estado ni de wiring aquí.

import type { FeedItem } from '../api/contracts/feed.contract';

export interface FeedViewProps {
  /** Items del stream social (cards). */
  items: FeedItem[];
  loading: boolean;
  error: boolean;
  /** id del item con una mutación de like en curso (o null). */
  pendingLikeId: string | null;
  onLike: (item: FeedItem) => void;
  onComment: (item: FeedItem) => void;
}
