// Barrel — handlers MSW del feature auth.

import { authHandlers as baseAuthHandlers } from './handlers';
import { recoveryVerifyHandlers } from './recovery-verify.handlers';

export { recoveryVerifyHandlers } from './recovery-verify.handlers';

// `authHandlers` agrega todos los handlers del feature (incl. el flujo de
// recuperación vía token). `browser.ts` solo lo spreadea una vez.
export const authHandlers = [...baseAuthHandlers, ...recoveryVerifyHandlers];
