// Public surface of the onboarding feature (R004).
//
// Import only from this barrel — never reach into `api/`, `components/`,
// `pages/` directly (boundary rule B1/B2). Los handlers MSW se exponen
// aparte (`api/mocks`) para no arrastrar `msw` al bundle de componentes.

// ── API ──────────────────────────────────────────────────────────────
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
