// Sub-feature train-link/network — descubrir coaches (R036).
// Barrel público: re-exporta contrato + queries (SIN msw — los handlers viven en
// ./api/mocks y se agregan desde features/train-link/mocks.ts).
export * from "./api/contracts/network.contract";
export * from "./api/queries";
// Capa UI (split view/container): view puro (B8) + container que cablea el contrato.
export type { NetworkViewProps } from "./components/network-view-props";
export { NetworkContainer } from "./components/network-container";
