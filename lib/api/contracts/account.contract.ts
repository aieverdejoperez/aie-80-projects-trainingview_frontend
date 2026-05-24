// Re-export legacy de los contracts del feature account.
//
// El contenido vive ahora en `features/account/api/contracts/` (TV-527).
// Este archivo se mantiene como puente para no romper los 8 importadores
// legacy (settings/seguridad, register-step1, avatar-menu, header, sidebar,
// password-change-form, mocks/account-handlers, queries/me-profile.query).
// Se borra en TV-533.

export * from '@/features/account/api/contracts';
