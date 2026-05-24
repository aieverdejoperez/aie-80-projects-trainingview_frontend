// Re-export legacy del contract de user-profile.
//
// El contenido vive ahora en `features/user-profile/api/contracts/` (TV-527).
// Este archivo se mantiene como puente para no romper imports legacy
// (profile-form, step-perfil). Se borra en TV-533.

export * from '@/features/user-profile/api/contracts';
