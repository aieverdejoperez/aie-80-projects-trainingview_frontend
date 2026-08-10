// services-view-props.ts — contrato visual de la pantalla business/services (R031).
// Archivo propio (guard B10) para que un re-export de diseño regenere el view sin
// pisar el contrato.

import type { BillingPeriod, BusinessService } from '../api/contracts/business-services.contract';

/**
 * Lo que el formulario devuelve al container, ya normalizado (importe en CÉNTIMOS enteros).
 *
 * `id === null` es un alta; con id, una edición. Un único tipo para los dos casos porque el
 * formulario ES el mismo: partirlo en `CreateSubmit`/`UpdateSubmit` obligaría a duplicar los
 * ocho campos para distinguir un caso por un campo.
 */
export interface ServiceFormSubmit {
  id: string | null;
  name: string;
  description: string;
  priceCents: number;
  currency: string;
  billingPeriod: BillingPeriod;
  active: boolean;
  /** Plazas máximas, o null si no tiene tope. */
  capacity: number | null;
  /**
   * Si el precio nuevo se repercute a las suscripciones vivas. Por defecto `false`
   * (grandfathering): subir la tarifa no le cobra más a quien ya pactó otra cosa.
   */
  applyPriceToExisting: boolean;
}

/** Por qué se ha rechazado un borrado. `null` cuando no hay nada que contar. */
export interface ServiceDeleteBlock {
  serviceId: string;
  /** Suscripciones vivas que seguirían cobrándose. */
  liveSubscriptions: number;
  /** Suscripciones de cualquier estado: el historial que las facturas referencian. */
  totalSubscriptions: number;
}

/**
 * Props del listado. El FORMULARIO no aparece aquí: lo monta el container (mismo patrón que
 * `new-invoice-modal` en Facturación), así el view sigue siendo sólo el catálogo y no tiene
 * que arrastrar el estado de un diálogo que no pinta.
 */
export interface ServicesViewProps {
  services: BusinessService[];
  loading: boolean;
  error: boolean;
  /** id del servicio con una acción (borrado/archivado) en curso, o null. */
  pendingId: string | null;
  /** Borrado rechazado porque el servicio tiene suscripciones detrás. */
  deleteBlock: ServiceDeleteBlock | null;
  /** Abrir el formulario en modo alta. */
  onCreate: () => void;
  /** Abrir el formulario en modo edición. */
  onEdit: (service: BusinessService) => void;
  /** Borrar un servicio. Puede ser rechazado con `deleteBlock`. */
  onDelete: (service: BusinessService) => void;
  /** Archivar/publicar un servicio (el `active` del contrato). */
  onToggleActive: (service: BusinessService) => void;
  /** Descartar el aviso de borrado bloqueado. */
  onDismissDeleteBlock: () => void;
}
