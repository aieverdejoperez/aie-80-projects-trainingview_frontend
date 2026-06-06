// Sub-feature social-training/challenges (R024) — retos colectivos.
// Barrel público: re-exporta contratos + queries (SIN msw; los handlers viven en
// el agregador ../mocks.ts del feature).
export * from './api/contracts';
export * from './api/queries';
// Capa UI (split view/container): view puro (B8) + container que cablea el contrato.
export type { ChallengesViewProps } from './components/challenges-view-props';
export { ChallengesContainer } from './components/challenges-container';
