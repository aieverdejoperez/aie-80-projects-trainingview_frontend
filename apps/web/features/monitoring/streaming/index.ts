// Sub-feature monitoring/streaming — streaming en vivo (R022).
export * from "./api/contracts";
export * from "./api/queries";
// Capa UI (split view/container): view puro (B8) + container que cablea el contrato.
export type { StreamingViewProps } from "./components/streaming-view-props";
export { StreamingContainer } from "./components/streaming-container";
