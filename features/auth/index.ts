// Public surface of the auth feature.
//
// Import only from this barrel — never reach into `components/`, `api/`,
// `pages/` directly. ESLint boundary rule (PR #6) will enforce this.

// ── Pages ────────────────────────────────────────────────────────────
export { LoginPage } from './pages/login-page';
export { MagicLinkPage } from './pages/magic-link-page';

// ── Components ───────────────────────────────────────────────────────
// Cada flow expone container (entry point) + view (para tests + codegen Figma).
export { LoginContainer } from './components/login-container';
export { LoginView } from './components/login-view';
export type { LoginViewProps, SsoProvider } from './components/login-view';

export { MagicLinkContainer } from './components/magic-link-container';
export { MagicLinkView } from './components/magic-link-view';
export type { MagicLinkViewProps } from './components/magic-link-view';

// Legacy components (pendientes de migrar en Fase 2A del plan SDD).
export { TwoFaForm } from './components/two-fa-form';

// ── API ──────────────────────────────────────────────────────────────
export * from './api/contracts';
export * from './api/queries';

// ── Store ────────────────────────────────────────────────────────────
export * from './store';
