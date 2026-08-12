// Sub-feature train-link/proposals — propuestas coach↔atleta (R037).
// Barrel público: re-exporta contrato + queries (SIN msw).
export * from "./api/contracts/proposals.contract";
export * from "./api/queries";
// Capa UI (split view/container): view puro (B8) + container que cablea el contrato.
export type { ProposalsViewProps } from "./components/proposals-view-props";
export { ProposalsContainer } from "./components/proposals-container";
