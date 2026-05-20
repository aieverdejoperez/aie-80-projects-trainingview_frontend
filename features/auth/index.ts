// Public surface of the auth feature.
//
// Import only from this barrel — never reach into `components/`, `api/`,
// `pages/` directly. ESLint boundary rule (PR #6) will enforce this.

// ── Pages ────────────────────────────────────────────────────────────
export { LoginPage } from './pages/login-page'

// ── Components ───────────────────────────────────────────────────────
export { LoginForm } from './components/login-form'
export { MagicLinkForm } from './components/magic-link-form'
export { TwoFaForm } from './components/two-fa-form'

// ── API ──────────────────────────────────────────────────────────────
export * from './api/contracts'
export * from './api/queries'

// ── Store ────────────────────────────────────────────────────────────
export * from './store'
