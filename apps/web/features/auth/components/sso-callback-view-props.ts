// Contract of props for SsoCallbackView.
// Pure presentation; container builds these props.

export type SsoProvider = 'google' | 'apple' | 'microsoft' | 'facebook';

export interface SsoCallbackProviderProfile {
  provider: SsoProvider;
  email: string;
  full_name?: string | null;
  avatar_url?: string | null;
  email_verified?: boolean;
}

export type SsoErrorVariant = 'cancelled' | 'denied' | 'generic';

export type SsoCallbackPhase =
  | { kind: 'verifying' }
  | { kind: 'logged_in_redirect' }
  | {
      kind: 'no_account';
      profile: SsoCallbackProviderProfile;
      registerHref: string;
    }
  | {
      kind: 'error';
      variant: SsoErrorVariant;
      reasonText: string;
      onRetry?: () => void;
    };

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
