// MSW browser worker (dev only). El frontend producto sólo necesita handlers
// de auth + account + onboarding. El backoffice corre como app independiente
// (apps/backoffice/) con su propio worker MSW que incluye admin handlers.
// Métricas en frontend/docs/PERFORMANCE.md.

import { accountHandlers } from '@/features/account/api/mocks';
import { authHandlers } from '@/features/auth/api/mocks';
import { businessHandlers } from '@/features/business/mocks';
import { feedHandlers } from '@/features/feed/mocks';
import { homeHandlers } from '@/features/home/mocks';
import { marketplaceHandlers } from '@/features/marketplace/mocks';
import { messagingHandlers } from '@/features/messaging/mocks';
import { monitoringHandlers } from '@/features/monitoring/mocks';
import { onboardingHandlers } from '@/features/onboarding/api/mocks';
import { performanceHandlers } from '@/features/performance/api/mocks';
import { planningHandlers } from '@/features/planning/mocks';
import { sikuHandlers } from '@/features/siku/api/mocks';
import { socialTrainingHandlers } from '@/features/social-training/mocks';
import { trainLinkHandlers } from '@/features/train-link/mocks';
import { userProfileHandlers } from '@/features/user-profile/api/mocks';
import { i18nHandlers } from '@/lib/i18n/mocks';
import { type SetupWorker, setupWorker } from 'msw/browser';

const APP_HANDLERS = [
  ...authHandlers,
  ...onboardingHandlers,
  ...accountHandlers,
  ...planningHandlers,
  ...performanceHandlers,
  ...sikuHandlers,
  ...userProfileHandlers,
  ...messagingHandlers,
  ...feedHandlers,
  ...monitoringHandlers,
  ...businessHandlers,
  ...trainLinkHandlers,
  ...socialTrainingHandlers,
  ...marketplaceHandlers,
  ...homeHandlers,
  ...i18nHandlers,
];

let workerInstance: SetupWorker | null = null;

export function getWorker(): SetupWorker {
  if (!workerInstance) {
    workerInstance = setupWorker(...APP_HANDLERS);
  }
  return workerInstance;
}

/** Backwards-compat export: legacy code que importaba `worker` directo. */
export const worker = new Proxy({} as SetupWorker, {
  get(_target, prop) {
    return Reflect.get(getWorker(), prop);
  },
});

/**
 * @deprecated El backoffice ahora es app separada (`apps/backoffice/`). Esta
 * función queda como no-op para preservar backwards-compat con código legacy
 * que la importe; eliminar cuando todos los callers desaparezcan.
 */
export async function ensureAdminHandlers(): Promise<void> {
  // No-op: admin handlers viven en apps/backoffice/features/admin/api/mocks/
  // y se cargan automáticamente en el worker MSW del backoffice app.
}
