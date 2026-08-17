// Contrato de props de TwoFaView (split-on-export).
// View = presentación pura; el container produce estos props.
//
// Reto 2FA TOTP (R003.C020): código OTP de 6 dígitos + countdown de validez.

export interface TwoFaViewProps {
  code: string;
  errorTitle?: string;
  errorBody?: string;
  attemptsLeft: number | null;
  loading: boolean;
  /** Segundos restantes de validez del código (countdown "Código válido MM:SS"). */
  secondsLeft: number;
  onCodeChange: (value: string) => void;
  onSubmit: () => void;
  onComplete?: (value: string) => void;
  /** Pegar el código desde el portapapeles. */
  onPaste: () => void;
}
