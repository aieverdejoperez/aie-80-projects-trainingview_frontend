// clients-view-props.ts — contrato visual de la pantalla business/clients (R030).
// Archivo propio (guard B10) para que un re-export de diseño regenere el view sin
// pisar el contrato.

import type { BusinessClient, ClientsSummary } from '../api/contracts/business-clients.contract';

/** Criterios de orden de la cartera. El defecto es `risk`: primero lo que se puede perder. */
export type ClientSort = 'risk' | 'ltv' | 'renewal' | 'name';

export interface ClientsViewProps {
  clients: BusinessClient[];
  /** Recuentos del embudo calculados en servidor (null mientras carga / si falla). */
  summary: ClientsSummary | null;
  /** Moneda ISO-4217 de todos los importes de la pantalla. */
  currency: string;
  loading: boolean;
  error: boolean;
  /** Abrir el detalle de un cliente (delegado al container). */
  onOpen: (client: BusinessClient) => void;
  /** Dar de alta un cliente nuevo (delegado al container). */
  onCreate: () => void;
}
