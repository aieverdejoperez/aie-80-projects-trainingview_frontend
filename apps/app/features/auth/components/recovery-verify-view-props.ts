// Contrato de props de RecoveryVerifyView (split-on-export).
// View = presentación pura; el container produce estos props.
//
// Flujo NUEVO de recuperación vía token en la URL (magic-link).

export type RecoveryVerifyPhase = 'validating' | 'invalid' | 'valid';

export interface RecoveryVerifyViewProps {
  /** Fase del flujo: validando el token, inválido/caducado, o válido (form). */
  phase: RecoveryVerifyPhase;
  /** Email asociado al token (disponible cuando phase === 'valid'). */
  email?: string;
  /** Valor del campo nueva contraseña. */
  newPassword: string;
  /** Valor del campo confirmar contraseña. */
  newPasswordConfirm: string;
  /** Error inline del campo nueva contraseña. */
  newPasswordError?: string;
  /** Error inline del campo confirmar contraseña. */
  newPasswordConfirmError?: string;
  /** Error de servidor al guardar la nueva contraseña. */
  serverError?: { title: string; body: string };
  /** Submit en curso. */
  loading: boolean;
  /** Ruta para pedir un nuevo enlace cuando el token es inválido. */
  requestNewLinkHref: string;
  onNewPasswordChange: (value: string) => void;
  onNewPasswordConfirmChange: (value: string) => void;
  onSubmit: () => void;
}
