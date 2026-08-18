// dashboard-view-props.ts — contrato visual de la pantalla business/dashboard (R029).
// Archivo propio (guard B10) para que un re-export de diseño regenere el view sin
// pisar el contrato.

import type {
  BusinessDashboard,
  OverduePayment,
} from '../api/contracts/business-dashboard.contract';

export interface DashboardViewProps {
  /** Pulso del negocio (o null mientras carga / si falla). */
  data: BusinessDashboard | null;
  loading: boolean;
  error: boolean;
  /**
   * Cobro que se está reclamando ahora mismo. El botón de esa fila —y sólo el de esa
   * fila— entra en estado de carga: reclamar a Lucía no puede bloquear el botón de Iker.
   */
  remindingPaymentId: string | null;
  /**
   * Cobros ya reclamados en esta sesión. Acuse inmediato sin esperar a que el listado
   * se refresque: el entrenador tiene que ver que su clic hizo algo.
   */
  remindedPaymentIds: string[];
  /** La última reclamación falló (estado, no excepción: la pantalla no se cae). */
  remindError: boolean;
  /** Reclamar un cobro vencido. El wiring (mutación + invalidación) vive en el container. */
  onRemindPayment: (payment: OverduePayment) => void;
}
