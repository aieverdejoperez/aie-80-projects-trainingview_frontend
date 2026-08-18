// Contrato de props de MagicLinkVerifyView (split-on-export).
// View = presentación pura; el container produce estos props.
//
// Callback del magic-link de LOGIN (TV-131/TV-512): canje del token del email.

export type MagicLinkVerifyPhase = 'verifying' | 'error';

export interface MagicLinkVerifyViewProps {
  /** Fase del flujo: canjeando el token, o error (token inválido/caducado). */
  phase: MagicLinkVerifyPhase;
  /** Click en "Solicitar un nuevo enlace" (lleva al form de magic-link). */
  onResendClick: () => void;
}
