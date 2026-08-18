// Agregador de handlers MSW del feature train-link (las 6 pantallas).
// Separado del barrel público (index.ts) para no meter `msw` en el bundle de
// componentes. El worker MSW importa de aquí.
import { configHandlers } from './config/api/mocks';
import { contractsHandlers } from './contracts/api/mocks';
import { networkHandlers } from './network/api/mocks';
import { paymentsHandlers } from './payments/api/mocks';
import { proposalsHandlers } from './proposals/api/mocks';
import { reviewsHandlers } from './reviews/api/mocks';

export const trainLinkHandlers = [
  ...networkHandlers,
  ...proposalsHandlers,
  ...contractsHandlers,
  ...paymentsHandlers,
  ...reviewsHandlers,
  ...configHandlers,
];
