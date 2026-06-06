// Public surface of the onboarding feature (R004).
//
// Import only from this barrel — never reach into `api/`, `components/`,
// `pages/` directly (boundary rule B1/B2). Los handlers MSW se exponen
// aparte (`api/mocks`) para no arrastrar `msw` al bundle de componentes.

// ── API ──────────────────────────────────────────────────────────────
export * from './api/contracts';
export * from './api/queries';
