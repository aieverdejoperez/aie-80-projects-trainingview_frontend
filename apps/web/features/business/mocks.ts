// Agregador de handlers MSW del feature business (todas las pantallas).
// Separado del barrel público (index.ts) para no arrastrar `msw` al bundle de
// componentes: el worker MSW importa de '@/features/business/mocks'.
import { businessInvoicesHandlers } from './billing/api/mocks/business-invoices.handlers';
import { invoiceDraftHandlers } from './billing/api/mocks/invoice-draft.handlers';
import { businessClientsHandlers } from './clients/api/mocks/business-clients.handlers';
import { businessDashboardHandlers } from './dashboard/api/mocks/business-dashboard.handlers';
import { businessMarketingHandlers } from './marketing/api/mocks/business-marketing.handlers';
import { businessReportsHandlers } from './reports/api/mocks/business-reports.handlers';
import { businessServicesHandlers } from './services/api/mocks/business-services.handlers';
import { businessSubscriptionsHandlers } from './subscriptions/api/mocks/business-subscriptions.handlers';

export const businessHandlers = [
  ...businessDashboardHandlers,
  ...businessClientsHandlers,
  ...businessServicesHandlers,
  ...businessSubscriptionsHandlers,
  ...invoiceDraftHandlers,
  ...businessInvoicesHandlers,
  ...businessReportsHandlers,
  ...businessMarketingHandlers,
];
