// Sub-feature business/marketing — marketing del coach (campañas + referido).
// Capa de datos API-ready (FE-first) + UI v0 (split view/container).
export * from './api/contracts/business-marketing.contract';
export * from './api/queries';
// Capa UI (split view/container): view puro (B8) + container que cablea el contrato.
export type { MarketingViewProps } from './components/marketing-view-props';
export { MarketingContainer } from './components/marketing-container';
