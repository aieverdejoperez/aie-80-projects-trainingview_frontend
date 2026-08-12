// Sub-feature business/dashboard — resumen ejecutivo del negocio (KPIs + tendencia).
// Capa de datos API-ready (FE-first) + UI v0 (split view/container).
export * from "./api/contracts/business-dashboard.contract";
export * from "./api/queries";
// Capa UI (split view/container): view puro (B8) + container que cablea el contrato.
export type { DashboardViewProps } from "./components/dashboard-view-props";
export { DashboardContainer } from "./components/dashboard-container";
