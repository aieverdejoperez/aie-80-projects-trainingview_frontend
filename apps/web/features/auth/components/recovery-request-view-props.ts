// Contrato de props de RecoveryRequestView (split-on-export).
// View = presentación pura; el container produce estos props.
//
// Recuperación de contraseña /recovery (TV-548, paso 1: pedir email).

export interface RecoveryRequestViewProps {
  email: string;
  emailError?: string;
  serverError?: string;
  loading: boolean;
  /** Si true, la solicitud ya se envió: se muestra la confirmación anti-enum. */
  sent: boolean;
  onEmailChange: (value: string) => void;
  onSubmit: () => void;
}
