// Sub-feature train-link/config — ajustes del coach (R041).
// Barrel público: re-exporta contrato + queries (SIN msw).
export * from './api/contracts/config.contract';
export * from './api/queries';
// Capa UI (split view/container): view puro (B8) + container que cablea el contrato.
export type { ConfigViewProps } from './components/config-view-props';
export { ConfigContainer } from './components/config-container';
