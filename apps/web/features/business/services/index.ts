// Sub-feature business/services — catálogo de servicios del coach.
// Capa de datos API-ready (FE-first) + UI v0 (split view/container).
export * from './api/contracts/business-services.contract';
export * from './api/queries';
// Capa UI (split view/container): view puro (B8) + container que cablea el contrato.
export type { ServicesViewProps } from './components/services-view-props';
export { ServicesContainer } from './components/services-container';
