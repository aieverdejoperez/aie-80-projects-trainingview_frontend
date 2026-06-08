// services-view-props.ts — contrato visual de la pantalla business/services (R031).
// Archivo propio (guard B10) para que un re-export de diseño regenere el view sin
// pisar el contrato.

import type { BusinessService } from '../api/contracts/business-services.contract';

export interface ServicesViewProps {
  services: BusinessService[];
  loading: boolean;
  error: boolean;
  /** id del servicio con una acción (borrado) en curso, o null. */
  pendingId: string | null;
  /** Crear un servicio nuevo (delegado al container). */
  onCreate: () => void;
  /** Editar un servicio existente (delegado al container). */
  onEdit: (service: BusinessService) => void;
  /** Borrar un servicio (delegado al container). */
  onDelete: (service: BusinessService) => void;
}
