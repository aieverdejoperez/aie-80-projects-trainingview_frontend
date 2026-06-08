// Sub-feature social-training/events (R026) — eventos y quedadas.
// Barrel público: re-exporta contratos + queries (SIN msw; los handlers viven en
// el agregador ../mocks.ts del feature).
export * from './api/contracts';
export * from './api/queries';
// Capa UI (split view/container): view puro (B8) + container que cablea el contrato.
export type { EventsViewProps } from './components/events-view-props';
export { EventsContainer } from './components/events-container';
