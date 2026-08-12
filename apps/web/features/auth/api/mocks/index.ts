// Barrel — handlers MSW del feature auth.

import { authHandlers as baseAuthHandlers } from './handlers';
import { magicVerifyHandlers } from './magic-verify.handlers';
import { recoveryVerifyHandlers } from './recovery-verify.handlers';

export { recoveryVerifyHandlers } from './recovery-verify.handlers';
export { magicVerifyHandlers } from './magic-verify.handlers';

// `authHandlers` agrega todos los handlers del feature (incl. el flujo de
// recuperación vía token y el callback del magic-link de login). `browser.ts`
// solo lo spreadea una vez.
export const authHandlers = [
  ...baseAuthHandlers,
  ...recoveryVerifyHandlers,
  ...magicVerifyHandlers,
];
