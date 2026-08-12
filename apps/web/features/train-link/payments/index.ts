// Sub-feature train-link/payments — pagos + saldo (R039).
// Barrel público: re-exporta contrato + queries (SIN msw).
export * from "./api/contracts/payments.contract";
export * from "./api/queries";
// Capa UI (split view/container): view puro (B8) + container que cablea el contrato.
export type { PaymentsViewProps } from "./components/payments-view-props";
export { PaymentsContainer } from "./components/payments-container";
