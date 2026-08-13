// Barrel público del feature train-link (marketplace de contratación coach↔atleta).
//
// Feature MULTI-PANTALLA → estructura ANIDADA: cada pantalla es un slice vertical
// autocontenido (network R036 · proposals R037 · contracts R038 · payments R039 ·
// reviews R040 · config R041), igual que el feature `planning`.
//
// Re-exporta SOLO contratos/queries de cada sub-feature. Los handlers MSW se
// agregan aparte en `./mocks` (`trainLinkHandlers`) para NO arrastrar `msw` al
// bundle de componentes. Los componentes consumen `@/features/train-link`; el
// worker MSW importa de `@/features/train-link/mocks`.
export * from "./network";
export * from "./proposals";
export * from "./contracts";
export * from "./payments";
export * from "./reviews";
export * from "./config";
