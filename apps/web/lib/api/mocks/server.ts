import { accountHandlers } from '@/features/account/api/mocks';
import { authHandlers } from '@/features/auth/api/mocks';
import { businessHandlers } from '@/features/business/mocks';
import { coachHandlers } from '@/features/coach/api/mocks/coach.handlers';
import { feedHandlers } from '@/features/feed/mocks';
import { homeDashboardHandlers } from '@/features/home/api/mocks/dashboard.handlers';
import { marketplaceHandlers } from '@/features/marketplace/mocks';
import { messagingHandlers } from '@/features/messaging/mocks';
import { monitoringHandlers } from '@/features/monitoring/mocks';
import { onboardingHandlers } from '@/features/onboarding/api/mocks';
import { performanceHandlers } from '@/features/performance/api/mocks';
import { planningHandlers } from '@/features/planning/mocks';
import { relationshipsHandlers } from '@/features/relationships/api/mocks';
import { sikuHandlers } from '@/features/siku/api/mocks';
import { socialTrainingHandlers } from '@/features/social-training/mocks';
import { trainLinkHandlers } from '@/features/train-link/mocks';
import { userProfileHandlers } from '@/features/user-profile/api/mocks';
import { isRealAppApiPath } from '@/shared/auth/real-app-modules';
import { sportsCatalogHandlers } from '@/shared/sports-catalog/sports-catalog.handlers';
import { setupServer } from 'msw/node';

const ALL_APP_HANDLERS = [
  ...authHandlers,
  ...onboardingHandlers,
  ...accountHandlers,
  // Catálogo deportivo: módulo COMPARTIDO (shared/sports-catalog), no de planning.
  // Va antes que las features para que cualquiera que lea deportes lo tenga servido.
  ...coachHandlers,
  ...homeDashboardHandlers,
  ...sportsCatalogHandlers,
  ...planningHandlers,
  ...relationshipsHandlers,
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
];

const APP_HANDLERS = ALL_APP_HANDLERS.filter((handler) => {
  const path = handler.info?.path;
  const method = handler.info?.method;
  const verb = typeof method === 'string' ? method : undefined;
  return !(typeof path === 'string' && isRealAppApiPath(path, verb));
});

export const server = setupServer(...APP_HANDLERS);
