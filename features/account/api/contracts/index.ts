// Barrel de contracts del feature account.
//
// 9 archivos agrupados por dominio (perfil, seguridad, sesiones, privacidad,
// notificaciones, integraciones, suscripción, preferencias, perfil público).
// Re-export de tipos del feature auth para conveniencia de importadores.
// Parte del refactor TV-526 / TV-527.

export * from './profile.contract';
export * from './security.contract';
export * from './sessions.contract';
export * from './privacy.contract';
export * from './notifications.contract';
export * from './integrations.contract';
export * from './subscription.contract';
export * from './preferences.contract';
export * from './public-profile.contract';

// Re-export de auth para los importadores que esperaban encontrar
// `AuthCurrentUser` y `AuthCurrentUserResponseSchema` exportados desde
// el contract de account (compat legacy).
export type { AuthCurrentUser } from '@/lib/api/contracts/auth.contract';
export { AuthCurrentUserResponseSchema } from '@/lib/api/contracts/auth.contract';
