// Public surface of the auth feature.
//
// Import only from this barrel — never reach into `components/`, `api/`,
// `pages/` directly. ESLint boundary rule (PR #6) will enforce this.

// ── Pages ────────────────────────────────────────────────────────────
export { LoginPage } from './pages/login-page';
export { MagicLinkPage } from './pages/magic-link-page';
export { MagicLinkVerifyPage } from './pages/magic-link-verify-page';
export type { MagicLinkVerifyPageProps } from './pages/magic-link-verify-page';
export { RecoveryRequestPage } from './pages/recovery-request-page';
export { RecoveryVerifyPage } from './pages/recovery-verify-page';
export type { RecoveryVerifyPageProps } from './pages/recovery-verify-page';
export { TwoFaPage } from './pages/two-fa-page';
export { TwoFaRecoveryPage } from './pages/two-fa-recovery-page';
export { RegisterVerifyPage } from './pages/register-verify-page';
export { SsoCallbackPage } from './pages/sso-callback-page';
export { RegisterPage } from './pages/register-page';
export { RegisterWelcomePage } from './pages/register-welcome-page';
export { RegisterSsoPage } from './pages/register-sso-page';

// ── Components ───────────────────────────────────────────────────────
// Cada flow expone container (entry point) + view (para tests + codegen Figma).
export { LoginContainer } from './components/login-container';
export { LoginView } from './components/login-view';
export type { LoginViewProps, SsoProvider } from './components/login-view';

export { MagicLinkContainer } from './components/magic-link-container';
export { MagicLinkView } from './components/magic-link-view';
export type { MagicLinkViewProps } from './components/magic-link-view';

export { MagicLinkVerifyContainer } from './components/magic-link-verify-container';
export type { MagicLinkVerifyContainerProps } from './components/magic-link-verify-container';
export { MagicLinkVerifyView } from './components/magic-link-verify-view';
export type {
  MagicLinkVerifyViewProps,
  MagicLinkVerifyPhase,
} from './components/magic-link-verify-view-props';

export { RecoveryRequestContainer } from './components/recovery-request-container';
export { RecoveryRequestView } from './components/recovery-request-view';
export type { RecoveryRequestViewProps } from './components/recovery-request-view';

export { RecoveryVerifyContainer } from './components/recovery-verify-container';
export type { RecoveryVerifyContainerProps } from './components/recovery-verify-container';
export { RecoveryVerifyView } from './components/recovery-verify-view';
export type {
  RecoveryVerifyViewProps,
  RecoveryVerifyPhase,
} from './components/recovery-verify-view-props';

export { TwoFaContainer } from './components/two-fa-container';
export { TwoFaView } from './components/two-fa-view';
export type { TwoFaViewProps } from './components/two-fa-view';

export { TwoFaRecoveryContainer } from './components/two-fa-recovery-container';
export { TwoFaRecoveryView } from './components/two-fa-recovery-view';
export type { TwoFaRecoveryViewProps } from './components/two-fa-recovery-view';

export { RegisterVerifyContainer } from './components/register-verify-container';
export { RegisterVerifyView } from './components/register-verify-view';
export type {
  RegisterVerifyViewProps,
  RegisterVerifyTexts,
} from './components/register-verify-view';

export { SsoCallbackContainer } from './components/sso-callback-container';
export { SsoCallbackView } from './components/sso-callback-view';
export type {
  SsoCallbackViewProps,
  SsoCallbackPhase,
  SsoCallbackTexts,
  SsoCallbackProviderProfile,
} from './components/sso-callback-view';

export { RegisterContainer } from './components/register-container';
export { RegisterView } from './components/register-view';
export type {
  RegisterViewProps,
  RegisterTexts,
  RegisterErrorKind,
  RegisterEmailStatusState,
  RegisterFormApi,
} from './components/register-view';
export { RegisterFormSchema, type RegisterFormValues } from './components/register-schema';

export { RegisterWelcomeContainer } from './components/register-welcome-container';
export { RegisterWelcomeView } from './components/register-welcome-view';
export type {
  RegisterWelcomeViewProps,
  RegisterWelcomeTexts,
} from './components/register-welcome-view';

export { RegisterSsoContainer } from './components/register-sso-container';
export { RegisterSsoView } from './components/register-sso-view';
export type {
  RegisterSsoViewProps,
  RegisterSsoTexts,
  RegisterSsoPhase,
  RegisterSsoFormValues,
  RegisterSsoFormApi,
} from './components/register-sso-view';

export {
  PasswordStrengthMeter,
  evaluatePassword,
  type PasswordStrength,
  type PasswordStrengthLabels,
} from './components/password-strength';
export { PromoToggle, type AppliedPromo, type PromoToggleTexts } from './components/promo-toggle';

export { AuthSplitShell, type RegisterStep } from './components/auth-split-shell';

// ── API ──────────────────────────────────────────────────────────────
export * from './api/contracts';
export * from './api/queries';

// ── Store ────────────────────────────────────────────────────────────
export * from './store';
