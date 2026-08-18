// invitations-inbox-view-props.ts — contrato visual de la BANDEJA de invitaciones
// recibidas. Archivo propio (guard B10) para que un re-export de diseño regenere el view
// sin pisar el contrato. Sólo tipos del contrato (B8): el view no toca `api/`.

import type {
  InvitationDecision,
  ReceivedInvitation,
} from '../api/contracts/received-invitations.contract';

export interface InvitationsInboxViewProps {
  invitations: ReceivedInvitation[];
  loading: boolean;
  error: boolean;
  /**
   * Instante ÚNICO de este render. Baja como prop en vez de leerse en cada tarjeta para que
   * dos tarjetas no puedan caer a lados distintos de la medianoche y decir «hoy» y «ayer»
   * del mismo instante.
   */
  now: Date;
  /** id de la invitación con una decisión en vuelo: sólo se bloquea ESA tarjeta. */
  pendingId: string | null;
  /** La última decisión falló. Se dice en la tarjeta, no en un banner global. */
  failedId: string | null;
  onRetry: () => void;
  onDecide: (invitationId: string, decision: InvitationDecision) => void;
}
