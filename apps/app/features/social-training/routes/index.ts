// Sub-feature social-training/routes (R025) — rutas compartidas.
// Barrel público: re-exporta contratos + queries (SIN msw; los handlers viven en
// el agregador ../mocks.ts del feature).
export * from './api/contracts';
export * from './api/queries';
