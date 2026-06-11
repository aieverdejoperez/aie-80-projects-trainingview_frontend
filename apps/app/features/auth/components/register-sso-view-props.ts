// Contrato de props de RegisterSsoView (split-on-export).
// View = presentación pura; el container produce estos props.
//
// Flujo SSO completo de registro /register/sso (R002.C009): máquina de estados
// del callback (verifying / apple_relay / completing / logged_in_redirect / error).

import type { UseFormReturn } from 'react-hook-form';

import type { AuthSsoCallbackResponse, AuthSsoProvider } from '../api/contracts';

type CallbackNeedsCompletion = Extract<AuthSsoCallbackResponse, { status: 'needs_completion' }>;

export type RegisterSsoFormValues = {
  full_name: string;
  username: string;
};

export type RegisterSsoFormApi = UseFormReturn<RegisterSsoFormValues>;

export type RegisterSsoPhase =
  | { kind: 'verifying' }
  // Apple private relay (Figma 9402:124) — paso previo al form, solo para Apple.
  | { kind: 'apple_relay'; relayEmail: string }
  | { kind: 'completing'; data: CallbackNeedsCompletion }
  | { kind: 'logged_in_redirect' }
  | { kind: 'error'; reasonText: string };

export interface RegisterSsoTexts {
  heroNavAria: string;
  heroPill: string;
  heroHeadlineA: string;
  heroHeadlineB: string;
  heroSubhead: string;
  verifyingTitle: string;
  verifyingSubtitle: string;
  completingTitle: string;
  completingSubtitle: string;
  // Progreso "Paso 1 de 2" (ya interpolado por el container).
  stepLabel: string;
  providerChipLabel: string;
  nameLabel: string;
  namePlaceholder: string;
  nameInvalid: string;
  namePrefilledHint: string;
  usernameLabel: string;
  usernamePlaceholder: string;
  usernameInvalid: string;
  errorGenericTitle: string;
  errorTitle: string;
  backToRegister: string;
  next: string;
  // Nota T&C implícita bajo el botón.
  tcLead: string;
  tcTermsLink: string;
  tcAnd: string;
  tcPrivacyLink: string;
}

export interface RegisterSsoViewProps {
  phase: RegisterSsoPhase;
  provider: AuthSsoProvider | null;
  formApi: RegisterSsoFormApi;
  submitting: boolean;
  submitError: string | null;
  texts: RegisterSsoTexts;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  // Apple private relay (fase apple_relay) — toggle + continuar.
  relayHideEmail: boolean;
  relaySubmitting: boolean;
  onRelayToggle: (next: boolean) => void;
  onRelayContinue: () => void;
}
