// network-view-props.ts — contrato visual de la pantalla train-link/network (R036).
// Archivo propio (guard B10) para que un re-export de diseño regenere el view sin
// pisar el contrato.

import type { CoachCard } from '../api/contracts/network.contract';

export interface NetworkViewProps {
  coaches: CoachCard[];
  loading: boolean;
  error: boolean;
  /** id del coach con la acción "Contactar" en curso (o null). */
  pendingId: string | null;
  onContact: (coach: CoachCard) => void;
}
