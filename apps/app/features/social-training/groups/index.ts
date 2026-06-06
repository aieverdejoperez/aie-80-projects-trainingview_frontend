// Sub-feature social-training/groups (R023) — grupos de entrenamiento.
// Barrel público: re-exporta contratos + queries (SIN msw; los handlers viven en
// el agregador ../mocks.ts del feature).
export * from './api/contracts';
export * from './api/queries';
