// Sub-feature social-training/gamification (R027) — nivel, XP, insignias, racha.
// Barrel público: re-exporta contratos + queries (SIN msw; los handlers viven en
// el agregador ../mocks.ts del feature).
export * from "./api/contracts";
export * from "./api/queries";
// Capa UI (split view/container): view puro (B8) + container que cablea el contrato.
export type { GamificationViewProps } from "./components/gamification-view-props";
export { GamificationContainer } from "./components/gamification-container";
