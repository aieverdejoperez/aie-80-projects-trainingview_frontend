// Sub-feature business/reports — informes del coach (series para charts).
// Capa de datos API-ready (FE-first) + UI v0 (split view/container).
export * from "./api/contracts/business-reports.contract";
export * from "./api/queries";
// Capa UI (split view/container): view puro (B8) + container que cablea el contrato.
export type { ReportsViewProps } from "./components/reports-view-props";
export { ReportsContainer } from "./components/reports-container";
