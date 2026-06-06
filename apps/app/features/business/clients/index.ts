// Sub-feature business/clients — gestión de clientes del coach.
// Capa de datos API-ready (FE-first) + UI v0 (split view/container).
export * from './api/contracts/business-clients.contract';
export * from './api/queries';
// Capa UI (split view/container): view puro (B8) + container que cablea el contrato.
export type { ClientsViewProps } from './components/clients-view-props';
export { ClientsContainer } from './components/clients-container';
