// Barrel agregador legacy — los handlers viven por feature en
// `features/<x>/api/mocks/`. Aquí solo se combinan para MSW.
// Migrado en TV-529. Se borrará en TV-533 cuando browser.ts importe directo.

import { accountHandlers } from '@/features/account/api/mocks';
import { adminAuthHandlers } from '@/features/admin/api/mocks';
import { authHandlers } from '@/features/auth/api/mocks';
import { onboardingHandlers } from '@/features/onboarding/api/mocks';

export const handlers = [
  ...authHandlers,
  ...onboardingHandlers,
  ...adminAuthHandlers,
  ...accountHandlers,
];
