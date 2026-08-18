// reviews-view-props.ts — contrato visual de la pantalla train-link/reviews (R040).
// Archivo propio (guard B10) para que un re-export de diseño regenere el view sin
// pisar el contrato.

import type { Review } from '../api/contracts/reviews.contract';

export interface ReviewsViewProps {
  reviews: Review[];
  loading: boolean;
  error: boolean;
  /** true mientras se envía una reseña nueva. */
  creating: boolean;
  onCreate: () => void;
}
