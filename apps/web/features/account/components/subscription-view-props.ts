// subscription-view-props.ts — contrato visual de settings/subscription (R051).
// Archivo propio (guard B10) para que un re-export de diseño regenere el view sin
// pisar el contrato.

import type { Invoice, Subscription } from '../api/contracts/subscription.contract';

export interface SubscriptionViewProps {
  /** null mientras carga / en error. */
  subscription: Subscription | null;
  invoices: Invoice[];
  loading: boolean;
  error: boolean;
  /** acción "Gestionar" en curso (abre portal de facturación). */
  managing: boolean;
  onManage: () => void;
}
