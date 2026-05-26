// MSW browser worker (dev only). Split por superficie para reducir el chunk
// inicial: el árbol admin se carga solo cuando el usuario entra a /admin.
// Métricas en frontend/docs/PERFORMANCE.md.

import { accountHandlers } from '@/features/account/api/mocks';
import { authHandlers } from '@/features/auth/api/mocks';
import { onboardingHandlers } from '@/features/onboarding/api/mocks';
import { type SetupWorker, setupWorker } from 'msw/browser';

const APP_HANDLERS = [...authHandlers, ...onboardingHandlers, ...accountHandlers];

let workerInstance: SetupWorker | null = null;
let adminLoaded = false;

export function getWorker(): SetupWorker {
  if (!workerInstance) {
    workerInstance = setupWorker(...APP_HANDLERS);
  }
  return workerInstance;
}

export async function ensureAdminHandlers(): Promise<void> {
  if (adminLoaded) return;
  const worker = getWorker();
  const { adminAuthHandlers } = await import('@/features/admin/api/mocks');
  worker.use(...adminAuthHandlers);
  adminLoaded = true;
}

/** Backwards-compat export: legacy code que importaba `worker` directo. */
export const worker = new Proxy({} as SetupWorker, {
  get(_target, prop) {
    return Reflect.get(getWorker(), prop);
  },
});
