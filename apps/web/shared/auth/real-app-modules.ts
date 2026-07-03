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
// en backend (los no implementados del mismo módulo —p.ej. 2FA—
// siguen mockeados aunque el módulo esté activo). Casan tanto con los
// `handler.info.path` de MSW (URL absoluta con prefijo /api/v1) como con los
// paths relativos de los contracts.
//
// Fuente de verdad de qué es real: backend/src/apps/webApi/Endpoints + CLAUDE.md §4.
// Fragmentos verificados 1:1 contra los endpoints del backend (AppApi/Endpoints).
// SOLO endpoints con implementación real; los del mismo módulo SIN backend real
// (p.ej. onboarding/skip-step, onboarding/integrations/*, 2FA de auth) NO se
// listan y siguen mockeados.
const MODULE_REAL_PATHS: Record<string, readonly string[]> = {
  // IdentityAccess — backend/src/apps/webApi/Endpoints/IdentityAccess/AuthEndpoints.cs
  auth: [
    'auth/login',
    'auth/register',
    'auth/refresh',
    'auth/logout',
    'auth/me',
    'auth/2fa/status',
    'auth/change-password',
    'auth/2fa/enroll/start',
    'auth/2fa/enroll/verify',
    'auth/2fa/disable',
    'auth/2fa/regenerate-recovery',
    'auth/forgot-password',
    'auth/reset-password',
    'auth/recovery-confirm/verify',
    'auth/recovery-confirm',
    'auth/verify-email',
    'auth/resend-verification',
    'auth/sessions',
    'auth/sso/start',
    'auth/sso/callback',
    'auth/sso/complete',
    'auth/magic-link',
    'auth/magic-verify',
  ],
  // UserProfile/Onboarding — OnboardingEndpoints.cs (grupo /onboarding).
  // skip-step e integrations/oauth-start NO existen real → quedan mock.
  onboarding: [
    'onboarding/progress',
    'onboarding/step/',
    'onboarding/skip',
    'onboarding/complete',
    'onboarding/sport-questionnaire',
  ],
  // UserProfile — UserProfileEndpoints.cs (grupo /api/v1/users/me). SOLO las
  // subrutas REALES; NUNCA 'users/me' a secas: se tragaría las subrutas FE-first
  // de account (privacy/notifications/integrations/subscription/preferences/
  // profile-extras) que el backend NO implementa → al marcarlas "real" MSW no las
  // mockea, dan 404 y el panel gira con spinner infinito en beta. Reales hoy:
  // profile, progress, sports (+ sports/{id}/zones). 'users/me/profile' NO casa
  // 'users/me/profile-extras' (el límite de segmento lo impide).
  'user-profile': ['users/me/profile', 'users/me/progress', 'users/me/sports'],
  // UserContracts — UserContractsEndpoints.cs + VisibilityEndpoints.cs.
  'user-contracts': ['user-contracts', 'visibility'],
  // SIKU — apps/siku-service (NO AppApi; servicio propio, SIKU_SPEC.md §2.1).
  // Reutiliza este mismo mecanismo de filtrado porque es puramente por
  // fragmento de path — no importa que el origen no sea AppApi.
  siku: ['api/siku/stream'],
};

/** ¿El módulo `key` (p.ej. 'auth') está configurado como real? */
export function isRealAppModule(key: string): boolean {
  return REAL_APP_MODULES.includes(key);
}

/**
 * ¿`fragment` aparece en `path` respetando límite de segmento? Evita que un
 * fragmento corto capture rutas hermanas (p.ej. `onboarding/skip` NO debe casar
 * `onboarding/skip-step`). Un fragmento que termina en `/` ya es un límite y se
 * compara con `includes`. Si no, exige que tras el fragmento venga fin de
 * cadena, `/` o `?` (un separador real de path/segmento).
 */
function pathHasFragment(path: string, fragment: string): boolean {
  if (fragment.endsWith('/')) return path.includes(fragment);
  const idx = path.indexOf(fragment);
  if (idx === -1) return false;
  const after = path.charAt(idx + fragment.length); // '' si es fin de cadena
  return after === '' || after === '/' || after === '?';
}

/**
 * ¿El `path` (URL completa o path de contract) corresponde a un endpoint REAL de
 * un módulo activado? Usado para: (1) filtrar handlers MSW (no mockear lo real) y
 * (2) decidir si conviene refrescar sesión antes de pegar.
 */
export function isRealAppApiPath(path: string): boolean {
  for (const mod of REAL_APP_MODULES) {
    const frags = MODULE_REAL_PATHS[mod];
    if (frags?.some((f) => pathHasFragment(path, f))) return true;
  }
  return false;
}
