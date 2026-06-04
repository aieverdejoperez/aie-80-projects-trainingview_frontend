// Re-export legacy de los contracts de Onboarding atleta (R004).
//
// El contenido vive ahora en `features/onboarding/api/contracts/` (TV-527).
// Este archivo se mantiene como puente para no romper imports legacy:
// skip-modal, skip-step-warning-modal, step-deportes, step-nivel,
// step-objetivos, step-perfil, step-preferencias, wizard-shell,
// performance-page, sport-icon. Se borra en TV-533.

export * from '@/features/onboarding/api/contracts';
