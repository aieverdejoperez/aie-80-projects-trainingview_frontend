// @ts-nocheck
import type { CreateInvoiceRequest } from '../api/contracts/invoice-draft.contract';
// billing-view-props.ts — contrato visual de la pantalla business/billing (R032).
// Archivo propio (guard B10) para que un re-export de diseño regenere el view sin
// pisar el contrato.

import type {
  BusinessInvoice,
  BusinessInvoiceDetail,
} from '../api/contracts/business-invoices.contract';

/**
 * Acciones sobre una factura abierta. NO hay «borrar»: una factura emitida no se borra,
 * se rectifica (ver la cabecera del contrato). Si algún día aparece aquí un `delete`,
 * el error está en el contrato, no en la vista.
 */
export type InvoiceAction = 'download' | 'send' | 'mark_paid' | 'rectify';

export interface BillingViewProps {
  invoices: BusinessInvoice[];
  loading: boolean;
  error: boolean;
  /** Crear una factura nueva (delegado al container). */
  onCreate: () => void;

  /**
   * Cliente por el que viene FILTRADO el listado, o `null` si se ven todas.
   *
   * Se llega así desde la ficha de un atleta ("Facturas" → `?client=<clientId>`), y por
   * eso el filtro tiene que ser VISIBLE y REVERSIBLE: una pantalla que enseña tres
   * facturas de doce sin decir por qué parece que ha perdido las otras nueve.
   *
   * `name` puede ser `null`: si ese cliente no tiene ninguna factura no hay de dónde
   * sacar su nombre, y la vista no se lo inventa.
   */
  clientFilter: { id: string; name: string | null } | null;
  /** Quitar el filtro de cliente y volver a la cartera entera. */
  onClearClientFilter: () => void;

  /** Factura abierta en el panel de detalle, o null si el panel está cerrado. */
  selectedInvoiceId: string | null;
  /** Abrir (id) o cerrar (null) el panel de detalle. */
  onSelectInvoice: (invoiceId: string | null) => void;
  /** Detalle imprimible de la factura abierta. */
  detail: BusinessInvoiceDetail | null;
  detailLoading: boolean;
  detailError: boolean;

  /** Acción en curso sobre la factura abierta (spinner en su botón), o null. */
  pendingAction: InvoiceAction | null;
  /** La última acción falló (estado, no excepción: el panel no se cae). */
  actionError: boolean;
  onInvoiceAction: (action: InvoiceAction, invoiceId: string) => void;
}

/** Lo que emite el modal de nueva factura. Es el cuerpo del POST, ya validado por forma. */
export type NewInvoiceSubmit = CreateInvoiceRequest;
