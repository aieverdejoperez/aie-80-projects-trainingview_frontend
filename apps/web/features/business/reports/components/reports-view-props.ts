// reports-view-props.ts — contrato visual de la pantalla business/reports (R034).
// Archivo propio (guard B10) para que un re-export de diseño regenere el view sin
// pisar el contrato.

import type { BusinessReports } from '../api/contracts/business-reports.contract';

export interface ReportsViewProps {
  /** Series agregadas para los charts (o null mientras carga / si falla). */
  data: BusinessReports | null;
  loading: boolean;
  error: boolean;
}
