// Barrel público del feature home (R007 dashboard). Re-exporta contratos + queries.
// Los handlers MSW viven en './mocks' (no aquí, para no meter msw en el bundle).
export * from './api/contracts';
export * from './api/queries';
// Capa UI (split view/container): view puro (B8) + container que cablea el contrato.
export type { HomeViewProps } from './components/home-view-props';
export { HomeContainer } from './components/home-container';
