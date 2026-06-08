// clients-view-props.ts — contrato visual de la pantalla business/clients (R030).
// Archivo propio (guard B10) para que un re-export de diseño regenere el view sin
// pisar el contrato.

import type { BusinessClient } from '../api/contracts/business-clients.contract';

export interface ClientsViewProps {
  clients: BusinessClient[];
  loading: boolean;
  error: boolean;
  /** Abrir el detalle de un cliente (delegado al container). */
  onOpen: (client: BusinessClient) => void;
}
