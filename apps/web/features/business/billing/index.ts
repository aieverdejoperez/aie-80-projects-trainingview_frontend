// Sub-feature business/billing — facturación del coach (listado + documento + ciclo de vida).
// Capa de datos API-ready (FE-first) + UI (split view/container).
export * from './api/contracts/business-invoices.contract';
export * from './api/queries';
// Capa UI (split view/container): view puro (B8) + container que cablea el contrato.
export type { BillingViewProps, InvoiceAction } from './components/billing-view-props';
export { BillingContainer } from './components/billing-container';
export { PricingTable } from './components/PricingTable';
