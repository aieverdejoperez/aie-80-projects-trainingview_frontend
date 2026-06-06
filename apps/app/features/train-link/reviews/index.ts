// Sub-feature train-link/reviews — reseñas a coaches (R040).
// Barrel público: re-exporta contrato + queries (SIN msw).
export * from './api/contracts/reviews.contract';
export * from './api/queries';
// Capa UI (split view/container): view puro (B8) + container que cablea el contrato.
export type { ReviewsViewProps } from './components/reviews-view-props';
export { ReviewsContainer } from './components/reviews-container';
