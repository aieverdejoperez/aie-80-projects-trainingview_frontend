// MSW — browser-side service worker. Enabled only when NEXT_PUBLIC_MOCK_API=true.
// Combina los handlers de todas las features (vertical slicing TV-526).

import { accountHandlers } from '@/features/account/api/mocks';
import { adminAuthHandlers } from '@/features/admin/api/mocks';
import { authHandlers } from '@/features/auth/api/mocks';
import { onboardingHandlers } from '@/features/onboarding/api/mocks';
import { setupWorker } from 'msw/browser';

export const worker = setupWorker(
  ...authHandlers,
  ...onboardingHandlers,
  ...adminAuthHandlers,
  ...accountHandlers,
);
