// Contrato de props de RegisterView (split-on-export).
// View = presentación pura; el container produce estos props.
//
// Paso 1 del wizard de registro "Crea tu cuenta" (R002.C006): identidad básica
// (nombre + email + contraseña) + SSO.

import type { UseFormReturn } from 'react-hook-form';

import type { AuthSsoProvider } from '../api/contracts';
import type { RegisterFormValues } from './register-schema';

export type RegisterFormApi = UseFormReturn<RegisterFormValues>;

export type RegisterErrorKind = 'email_exists' | 'generic' | null;

export interface RegisterViewProps {
  formApi: RegisterFormApi;
  ssoLoading: AuthSsoProvider | null;
  submitting: boolean;
  errorKind: RegisterErrorKind;
  errorMessage?: string;
  onSsoClick: (provider: AuthSsoProvider) => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
}
