// Sub-feature monitoring/outdoor — sesión outdoor en vivo (R018).
export * from "./api/contracts";
export * from "./api/queries";
// Capa UI (split view/container): view puro (B8) + container que cablea el contrato.
export type { OutdoorViewProps } from "./components/outdoor-view-props";
export { OutdoorContainer } from "./components/outdoor-container";
