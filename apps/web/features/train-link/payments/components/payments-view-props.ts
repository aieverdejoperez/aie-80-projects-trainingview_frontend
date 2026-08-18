// payments-view-props.ts — contrato visual de la pantalla train-link/payments (R039).
// Archivo propio (guard B10) para que un re-export de diseño regenere el view sin
// pisar el contrato.

import type { Payment } from '../api/contracts/payments.contract';

export interface PaymentsViewProps {
  payments: Payment[];
  /** Saldo neto disponible del coach en céntimos. */
  balanceCents: number;
  /** Divisa del saldo (ISO-4217). Derivada del primer pago o por defecto. */
  currency: string;
  loading: boolean;
  error: boolean;
}
