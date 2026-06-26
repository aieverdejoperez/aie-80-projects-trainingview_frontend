// billing-view-props.ts — contrato visual de la pantalla business/billing (R032).
// Archivo propio (guard B10) para que un re-export de diseño regenere el view sin
// pisar el contrato.

import type { BusinessInvoice } from '../api/contracts/business-invoices.contract';

export interface BillingViewProps {
  invoices: BusinessInvoice[];
  loading: boolean;
  error: boolean;
  /** Crear una factura nueva (delegado al container). */
  onCreate: () => void;
}
