// Sub-feature social-training/groups (R023) — grupos de entrenamiento.
// Barrel público: re-exporta contratos + queries (SIN msw; los handlers viven en
// el agregador ../mocks.ts del feature).
export * from "./api/contracts";
export * from "./api/queries";
// Capa UI (split view/container): view puro (B8) + container que cablea el contrato.
export type { GroupsViewProps } from "./components/groups-view-props";
export { GroupsContainer } from "./components/groups-container";
