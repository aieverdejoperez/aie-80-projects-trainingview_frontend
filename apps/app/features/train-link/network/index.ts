// Sub-feature train-link/network — descubrir coaches (R036).
// Barrel público: re-exporta contrato + queries (SIN msw — los handlers viven en
// ./api/mocks y se agregan desde features/train-link/mocks.ts).
export * from './api/contracts/network.contract';
export * from './api/queries';
