// Public surface of the auth feature.
//
// Import only from this barrel — never reach into `components/`, `api/`,
// `pages/` directly. ESLint boundary rule (PR #6) will enforce this.

// ── Pages ────────────────────────────────────────────────────────────
export { LoginPage } from './pages/login-page';

// ── Components ───────────────────────────────────────────────────────
// LoginContainer es el punto de entrada del login (piloto split TV-531).
// LoginView se exporta para tests y para herramientas de codegen de
// diseño (Figma → vista) que solo tocan la capa visual.
export { LoginContainer } from './components/login-container';
export { LoginView } from './components/login-view';
export type { LoginViewProps, SsoProvider } from './components/login-view';
export { MagicLinkForm } from './components/magic-link-form';
export { TwoFaForm } from './components/two-fa-form';

// ── API ──────────────────────────────────────────────────────────────
export * from './api/contracts';
export * from './api/queries';

// ── Store ────────────────────────────────────────────────────────────
export * from './store';
