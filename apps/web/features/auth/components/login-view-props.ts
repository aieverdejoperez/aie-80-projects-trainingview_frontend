// login-view-props.ts — CONTRATO de la pantalla login (frame R002.C001).
// SSoT de la costura view↔container. El re-import NO sobrescribe este archivo:
// solo puede AÑADIR props (opcionales/con default) vía diff revisable.
// Reglas: campos nuevos opcionales; eliminar = @deprecated, no borrar.

export type SsoProvider = 'google' | 'apple' | 'microsoft' | 'facebook';

export interface LoginViewProps {
  email: string;
  password: string;
  remember: boolean;
  emailError?: string;
  passwordError?: string;
  serverError?: string;
  loading: boolean;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onRememberChange: (value: boolean) => void;
  onSubmit: () => void;
  /** @deprecated Se han eliminado las opciones de SSO (Google, Facebook, etc). */
  onSsoClick?: (provider: SsoProvider) => void;
}
