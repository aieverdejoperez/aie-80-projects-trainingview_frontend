// Contrato de props de RegisterVerifyView (split-on-export).
// View = presentación pura; el container produce estos props.
//
// Paso 2 del wizard de registro (R002.C007): verificación de email con OTP de
// 6 dígitos + resend cooldown (TV-178).

export interface RegisterVerifyViewProps {
  email: string;
  code: string;
  errorMessage?: string;
  successMessage?: string;
  resendError?: string;
  hintCode?: string;
  cooldownSeconds: number;
  submitting: boolean;
  resending: boolean;
  texts: RegisterVerifyTexts;
  onCodeChange: (value: string) => void;
  onSubmit: () => void;
  onResend: () => void;
  onChangeEmail: () => void;
}

export interface RegisterVerifyTexts {
  title: string;
  subtitleA: string;
  subtitleB: string;
  submit: string;
  submitLoading: string;
  resend: string;
  resendCooldown: (seconds: number) => string;
  changeEmail: string;
  errorInvalid: string;
  errorExpired: string;
}
