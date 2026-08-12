// invitation-landing-view-props.ts — contrato visual de la LANDING del enlace de correo.
// Archivo propio (guard B10). Sólo tipos del contrato (B8): el view no toca `api/`.

import type { ReceivedInvitation } from '../api/contracts/received-invitations.contract';

/**
 * Los seis estados de la pantalla. Son SEIS y no «cargando / error / listo» porque las tres
 * formas de fallar dicen cosas distintas y piden cosas distintas:
 *
 *  · `not-found` — el token no existe o ya se consumió. No hay nada que reintentar; hay que
 *    pedir otro enlace.
 *  · `expired`   — existe, pero caducó. La persona sigue siendo válida: tiene sentido pedir
 *    que te la reenvíen.
 *  · `error`     — la red. Aquí sí, reintentar.
 *
 * Meterlas todas en un «no se pudo cargar» genérico deja a quien llega sin saber si el
 * problema es suyo, del enlace o del momento.
 */
export type InvitationLandingStatus =
  | 'loading'
  | 'ready'
  | 'not-found'
  | 'expired'
  | 'error'
  | 'accepted';

export interface InvitationLandingViewProps {
  status: InvitationLandingStatus;
  /** La invitación resuelta. `null` en todos los estados que no son `ready`/`accepted`. */
  invitation: ReceivedInvitation | null;
  now: Date;
  /**
   * ¿Hay sesión? Cambia la salida, no el contenido: lo que se concede se enseña IGUAL con
   * cuenta y sin ella. Sin sesión hay que crear cuenta antes, y eso se dice antes de pulsar.
   */
  hasSession: boolean;
  accepting: boolean;
  acceptError: boolean;
  onRetry: () => void;
  onAccept: () => void;
  /** Crear cuenta llevándose el token: al volver, la invitación sigue siendo esta. */
  onRegister: () => void;
  onLogin: () => void;
  /** Adónde ir después de aceptar (lo dice el servidor, ver `landingHref`). */
  onContinue: () => void;
}
