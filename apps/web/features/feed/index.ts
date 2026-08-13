// Feature feed (R009 — stream social de TrainingView).
//
// Feature PLANO (no anidado). Barrel público re-exporta la capa API-ready
// (contratos Zod + query hooks). Los handlers MSW NO se re-exportan aquí (para
// no arrastrar msw al bundle de componentes); viven en api/mocks y se agregan
// aparte en `./mocks` (los registra el worker MSW por separado).

export * from "./api/contracts";
export * from "./api/queries";
// Capa UI (split view/container): view puro (B8) + container que cablea el contrato.
export type { FeedViewProps } from "./components/feed-view-props";
export { FeedContainer } from "./components/feed-container";
