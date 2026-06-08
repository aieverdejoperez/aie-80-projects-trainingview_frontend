// dashboard-view-props.ts — contrato visual de la pantalla business/dashboard (R029).
// Archivo propio (guard B10) para que un re-export de diseño regenere el view sin
// pisar el contrato.

import type { BusinessDashboard } from '../api/contracts/business-dashboard.contract';

export interface DashboardViewProps {
  /** KPIs + tendencia de ingresos (o null mientras carga / si falla). */
  data: BusinessDashboard | null;
  loading: boolean;
  error: boolean;
}
