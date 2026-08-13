// Sub-feature planning/my-coaches — mis coaches (R014).
// FRONTEND-FIRST: contrato strict + mock = spec ejecutable (sin backend aún).
export * from "./api/contracts/my-coaches.contract";
export * from "./api/queries";
// Capa UI (split view/container): view puro (B8) + container que cablea el contrato.
export type { MyCoachesViewProps } from "./components/my-coaches-view-props";
export { MyCoachesContainer } from "./components/my-coaches-container";
