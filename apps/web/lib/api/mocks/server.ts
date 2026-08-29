import { notificationsHandlers } from '@/components/nav/notifications.handlers';
import { accountHandlers } from '@/features/account/api/mocks';
import { athletesHandlers } from '@/features/athletes/mocks';
import { authHandlers } from '@/features/auth/api/mocks';
import { businessHandlers } from '@/features/business/mocks';
import { coachHandlers } from '@/features/coach/api/mocks/coach.handlers';
import { feedHandlers } from '@/features/feed/mocks';
import { homeDashboardHandlers } from '@/features/home/api/mocks/dashboard.handlers';
import { invitationsHandlers } from '@/features/invitations/api/mocks';
import { marketplaceHandlers } from '@/features/marketplace/mocks';
import { messagingHandlers } from '@/features/messaging/mocks';
import { monitoringHandlers } from '@/features/monitoring/mocks';
import { onboardingHandlers } from '@/features/onboarding/api/mocks';
import { performanceHandlers } from '@/features/performance/api/mocks';
import { accessGrantsHandlers } from '@/features/permissions/mocks';
import { planningHandlers } from '@/features/planning/mocks';
import { relationshipsHandlers } from '@/features/relationships/api/mocks';
import { sikuHandlers } from '@/features/siku/api/mocks';
import { socialTrainingHandlers } from '@/features/social-training/mocks';
import { trainLinkHandlers } from '@/features/train-link/mocks';
import { userProfileHandlers } from '@/features/user-profile/api/mocks';
import { isRealAppApiPath } from '@/shared/auth/real-app-modules';
import { sportsCatalogHandlers } from '@/shared/sports-catalog/sports-catalog.handlers';
import { setupServer } from 'msw/node';

// LOS MISMOS QUE `browser.ts`, Y ESO NO ES UN DETALLE.
//
// Faltaban tres: `athletesHandlers`, `invitationsHandlers` y `accessGrantsHandlers`. Este
// fichero es el MSW de Node, que es quien intercepta en `transport=proxy` — o sea, el que
// actua cuando el navegador pide al BFF. Con esos tres fuera, las mismas pantallas se
// comportaban distinto segun el transporte: en modo directo se mockeaban y en proxy se
// escapaban al backend real y daban error.
//
// Dos entornos con dos comportamientos y nadie que lo afirme es el tipo de diferencia
// que se descubre tarde y en el sitio equivocado. `tests/unit/mocks-browser-y-server.test.ts`
// lo hace ruidoso: compara las dos listas y falla si una se adelanta.
//
// AVISO HONESTO: esto NO arregla por si solo el «No se pudo cargar tu lista de atletas»
// que sale en `/es/athletes` en local. Medido con Playwright despues del cambio: no hay
// ningun 404 de `athletes` — lo que hay es un `ZodError` de otra consulta
// (`useSimplifiedVocabulary`) y un 500 de SIKU. Esa causa es distinta y no se ha
// perseguido aqui.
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
  ...athletesHandlers,
  ...invitationsHandlers,
  ...accessGrantsHandlers,
  ...businessHandlers,
  ...trainLinkHandlers,
  ...notificationsHandlers,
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
