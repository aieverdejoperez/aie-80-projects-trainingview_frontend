// Contrato de props de SsoCallbackView (split-on-export).
// View = presentación pura; el container produce estos props.
//
// Callback SSO de LOGIN /login/sso (R002.C010): máquina de estados del
// exchange (verifying / no_account / email_conflict / linked_success / error).

export type SsoProvider = 'google' | 'apple' | 'microsoft' | 'facebook';

export interface SsoCallbackProviderProfile {
  provider: SsoProvider;
  email: string;
}

export type SsoErrorVariant = 'cancelled' | 'denied' | 'generic';

export type SsoCallbackPhase =
  | { kind: 'verifying' }
  | { kind: 'logged_in_redirect' }
  | { kind: 'no_account'; profile: SsoCallbackProviderProfile; registerHref: string }
  | {
      kind: 'email_conflict';
      profile: SsoCallbackProviderProfile;
      linking: boolean;
      onLink: () => void;
    }
  | { kind: 'linked_success' }
  | { kind: 'error'; variant: SsoErrorVariant; reasonText: string; onRetry?: () => void };

export interface SsoCallbackTexts {
  verifyingTitle: string;
  verifyingSubtitle: string;
  verifyingStatus: string;
  noAccountTitle: string;
  noAccountBody: string;
  noAccountEmailLabel: string;
  noAccountCreateCta: string;
  noAccountBack: string;
  errorTitle: string;
  backToLogin: string;
  footerSecurity: string;
  footerLinks: string;
}

export interface SsoCallbackViewProps {
  phase: SsoCallbackPhase;
  providerName: string;
  texts: SsoCallbackTexts;
}
