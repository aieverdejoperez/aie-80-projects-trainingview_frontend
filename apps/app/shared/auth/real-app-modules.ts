// shared/auth — mock SELECTIVO del app (producto). Espejo de
// `real-backoffice-modules.ts` para el frente de usuario.
//
// PRINCIPIO (skills-lock, directiva `no-downgrade-to-mock` + Carles 2026-06-16):
// lo que YA está implementado en el backend sale REAL; el mock MSW solo cubre lo
// que aún no se ha construido (para "mostrar contenido"). Cuando un endpoint se
// implementa en backend, su módulo se activa aquí y deja de mockearse.
//
// Gobernado por `NEXT_PUBLIC_REAL_APP_MODULES` (lista separada por comas). Vacía
// = TODO mock (dev offline intacto, comportamiento por defecto). Activar un
// módulo REQUIERE el backend levantado para esos endpoints (docker postgres +
// AppApi:5174); el resto sigue funcionando con MSW.
//
// Ej: `NEXT_PUBLIC_REAL_APP_MODULES=auth` → login/register/refresh/me/… pegan al
// backend real; planning, feed, marketplace, etc. siguen mockeados.

const RAW = process.env.NEXT_PUBLIC_REAL_APP_MODULES ?? '';

/** Módulos del app marcados como reales (resto = mock MSW). */
export const REAL_APP_MODULES: readonly string[] = RAW.split(',')
  .map((s) => s.trim())
  .filter(Boolean);

// Fragmentos de path de los ENDPOINTS REALES por módulo: SOLO los implementados
// en backend (los no implementados del mismo módulo —p.ej. SSO, magic-link, 2FA—
// siguen mockeados aunque el módulo esté activo). Casan tanto con los
// `handler.info.path` de MSW (URL absoluta con prefijo /api/v1) como con los
// paths relativos de los contracts.
//
// Fuente de verdad de qué es real: backend/src/Apps/AppApi/Endpoints + CLAUDE.md §4.
const MODULE_REAL_PATHS: Record<string, readonly string[]> = {
  // IdentityAccess — implementado y real en backend.
  auth: [
    'auth/login',
    'auth/register',
    'auth/refresh',
    'auth/logout',
    'auth/me',
    'auth/change-password',
    'auth/forgot-password',
    'auth/reset-password',
    'auth/verify-email',
    'auth/resend-verification',
    'auth/sessions',
  ],
  // Próximos módulos ya implementados en backend (activar añadiéndolos a
  // NEXT_PUBLIC_REAL_APP_MODULES; confirmar el path exacto contra su contract
  // antes de fiarse):
  // 'user-profile':   ['users/me'],
  // 'onboarding':     ['onboarding/'],
  // 'user-contracts': ['user-contracts/'],
};

/** ¿El módulo `key` (p.ej. 'auth') está configurado como real? */
export function isRealAppModule(key: string): boolean {
  return REAL_APP_MODULES.includes(key);
}

/**
 * ¿El `path` (URL completa o path de contract) corresponde a un endpoint REAL de
 * un módulo activado? Usado para: (1) filtrar handlers MSW (no mockear lo real) y
 * (2) decidir si conviene refrescar sesión antes de pegar.
 */
export function isRealAppApiPath(path: string): boolean {
  for (const mod of REAL_APP_MODULES) {
    const frags = MODULE_REAL_PATHS[mod];
    if (frags?.some((f) => path.includes(f))) return true;
  }
  return false;
}
