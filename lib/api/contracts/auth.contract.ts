// Re-export legacy de los contracts del feature auth.
//
// El contenido vive ahora en `features/auth/api/contracts/` con 11 archivos
// por flow (TV-527). Este archivo se mantiene como puente para no romper los
// importadores legacy desde `@/lib/api/contracts/auth.contract`. Se borra en
// TV-533 cuando todos los importadores apunten al nuevo path.

export * from '@/features/auth/api/contracts';
