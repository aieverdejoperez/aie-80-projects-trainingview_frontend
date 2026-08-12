// Sub-feature planning/library — biblioteca de actividades/sesiones (R017).
// FRONTEND-FIRST: contrato strict + mock = spec ejecutable (sin backend aún).
export * from "./api/contracts/library.contract";
export * from "./api/queries";
// Capa UI (split view/container): view puro (B8) + container que cablea el contrato.
export type { LibraryViewProps } from "./components/library-view-props";
export { LibraryContainer } from "./components/library-container";
export { LibraryRedirect } from "./components/library-redirect";
