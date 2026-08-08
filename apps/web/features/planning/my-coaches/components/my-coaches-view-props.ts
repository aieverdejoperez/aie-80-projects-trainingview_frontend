// my-coaches-view-props.ts — contrato visual de la pantalla planning/my-coaches
// (R014). Archivo propio (guard B10) para que un re-export de diseño regenere el
// view sin pisar el contrato. Sólo tipos del contrato (B8): el view no toca api/.

import type {
  Coach,
  CoachRequest,
  CoachRequestDecision,
} from '../api/contracts/my-coaches.contract';

export interface MyCoachesViewProps {
  coaches: Coach[];
  /** Solicitudes entrantes: coaches que quieren entrenarme. */
  requests: CoachRequest[];
  loading: boolean;
  error: boolean;
  /**
   * Instante ÚNICO de este render. Baja como prop en vez de leerse en cada fila para
   * que dos filas no puedan caer a lados distintos de la medianoche y decir "hoy" y
   * "ayer" del mismo instante (ver features/planning/roster-dates.ts).
   */
  now: Date;
  /** Destino de "Mensaje". Lo construye el container: el view no conoce rutas (B9). */
  messagesHref: string;
  /** id del coach o solicitud con una mutación en vuelo: su fila se bloquea. */
  pendingId: string | null;
  onRetry: () => void;
  /** Abre el flujo de invitar a un coach. */
  onInvite: () => void;
  onResendInvite: (coachId: string) => void;
  onDecideRequest: (requestId: string, decision: CoachRequestDecision) => void;
  /** Abre el panel de "qué ve de ti" de un coach. */
  onOpenAccess: (coachId: string) => void;
  /** Abre la confirmación de finalizar relación / cancelar invitación. */
  onEndRelationship: (coachId: string) => void;
}
