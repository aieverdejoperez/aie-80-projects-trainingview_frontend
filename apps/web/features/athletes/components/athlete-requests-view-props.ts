// Props de Atletas · Solicitudes.

import type { AthleteRequest } from '../api/contracts/athletes.contract';

export interface AthleteRequestsViewProps {
  /** Solicitudes que aún esperan decisión. */
  incoming: AthleteRequest[];
  /** Invitaciones que mandaste tú y siguen sin contestar. */
  sent: AthleteRequest[];
  isLoading: boolean;
  isError: boolean;
  /** Id de la solicitud que se está resolviendo ahora mismo, si hay alguna. */
  decidingId: string | null;
  /** Mensaje de error de la última decisión fallida. */
  decisionError: string | null;
  now: Date;
  onAccept: (requestId: string) => void;
  onReject: (requestId: string) => void;
  /** Abre el diálogo de invitación. Los tres botones de "invitar" son el mismo gesto. */
  onOpenInvite: () => void;
  onRetry: () => void;
}
