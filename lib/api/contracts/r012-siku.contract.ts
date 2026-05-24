// Re-export legacy de los contracts de R012 SIKU.
//
// El contenido vive ahora en `features/r012-siku/api/contracts/` (TV-527).
// Este archivo se mantiene como puente para no romper imports legacy.
// Se borrará en TV-533 cuando todos los importadores apunten al nuevo path.

export * from '@/features/r012-siku/api/contracts';
