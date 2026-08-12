// Public surface of the onboarding feature (R004).
//
// Import only from this barrel — never reach into `api/`, `components/`,
// `pages/` directly (boundary rule B1/B2). Los handlers MSW se exponen
// aparte (`api/mocks`) para no arrastrar `msw` al bundle de componentes.

// ── API ──────────────────────────────────────────────────────
export * from './api/contracts';
export * from './api/queries';

// ── Containers (composición a nivel de ruta) ──────────────────────────
// Cada pantalla del wizard expone su container (el view + props son detalle
// interno del split). Las pages de app/(onboarding)/ los consumen vía este barrel.
export { StepBienvenidaContainer } from './components/step-bienvenida-container';
export { StepPerfilContainer } from './components/step-perfil-container';
export { StepDeportesContainer } from './components/step-deportes-container';
export { StepNivelContainer } from './components/step-nivel-container';
export { StepObjetivosContainer } from './components/step-objetivos-container';
export { StepPreferenciasContainer } from './components/step-preferencias-container';

// Ramas por intent del Paso 2 del registro: pro (R005) y empresa (R006).
export { ProWelcomeContainer } from './components/pro-welcome-container';
export { OrgTipoContainer } from './components/org-tipo-container';
export type { ProWelcomeViewProps } from './components/pro-welcome-view-props';
export type {
  OrgTipo,
  OrgTipoViewProps,
} from './components/org-tipo-view-props';

// Wizard coach/pro R005.C002-C009 — 8 pasos lineales.
export { ProDetailsContainer } from './components/pro-details-container';
export { ProExpertiseContainer } from './components/pro-expertise-container';
export { ProVerifyIdentityContainer } from './components/pro-verify-identity-container';
export { ProVerifyProcessingContainer } from './components/pro-verify-processing-container';
export { ProVerifiedContainer } from './components/pro-verified-container';
export { ProServicesContainer } from './components/pro-services-container';
export { ProSessionTourContainer } from './components/pro-session-tour-container';
export { ProInviteContainer } from './components/pro-invite-container';
