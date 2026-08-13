// Contrato de props de TwoFaRecoveryView (split-on-export).
// View = presentación pura; el container produce estos props.
//
// Flujo /login/2fa/recovery (TV-172): código de respaldo single-use cuando no
// hay acceso al autenticador TOTP.

export interface TwoFaRecoveryViewProps {
  code: string;
  codeError?: string;
  serverError?: { title: string; body: string };
  loading: boolean;
  onCodeChange: (value: string) => void;
  onSubmit: () => void;
}
