// Sub-feature train-link/contracts — contratos de coaching (R038).
// Barrel público: re-exporta contrato + queries (SIN msw).
export * from "./api/contracts/contracts.contract";
export * from "./api/queries";
// Capa UI (split view/container): view puro (B8) + container que cablea el contrato.
export type { ContractsViewProps } from "./components/contracts-view-props";
export { ContractsContainer } from "./components/contracts-container";
