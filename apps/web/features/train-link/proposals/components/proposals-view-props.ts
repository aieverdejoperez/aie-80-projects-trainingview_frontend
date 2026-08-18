// proposals-view-props.ts — contrato visual de la pantalla train-link/proposals (R037).
// Archivo propio (guard B10) para que un re-export de diseño regenere el view sin
// pisar el contrato.

import type { Proposal } from '../api/contracts/proposals.contract';

export interface ProposalsViewProps {
  proposals: Proposal[];
  loading: boolean;
  error: boolean;
  /** id de la propuesta con una acción aceptar/rechazar en curso (o null). */
  pendingId: string | null;
  /** true mientras se crea una nueva propuesta. */
  creating: boolean;
  onAccept: (proposal: Proposal) => void;
  onReject: (proposal: Proposal) => void;
  onCreate: () => void;
}
