// apps/backoffice/lib/admin/routes.ts
// ============================================================================
// SSoT de las rutas del backoffice (routing-002, aplicado al admin).
// ----------------------------------------------------------------------------
// Toda URL de navegación del backoffice se declara aquí. Ningún literal
// '/admin/...' suelto en el código — se usa ADMIN_ROUTES.* (lo enforce el guard
// `scripts/audit-admin-routes.mjs`).
//
// Por qué hand-authored (sin codegen, a diferencia de la app principal):
//   - Superficie pequeña y PLANA bajo /admin/ (sin árbol profundo).
//   - SIN prefijo de locale: el backoffice es desktop-only, subdominio propio
//     (admin.trainingview.*), no comparte el locale routing de la app de producto.
//   - No alimenta sitemap (admin no se indexa) ni routes.json para el backend.
// Un codegen tipo route-gen.mjs sería desproporcionado para 23 rutas planas.
// Si el backoffice creciera a árbol/locale, migrar a config.ts + codegen.
// ============================================================================

/** Prefijo base del backoffice. Raíz de todas las rutas admin y scope de cookies. */
export const ADMIN_PREFIX = '/admin';

/** Builder trivial: el backoffice no lleva locale, el path es el valor final. */
const r = (path: string) => () => path;

export const ADMIN_ROUTES = {
  login: Object.assign(r('/admin/login'), {
    twoFa: r('/admin/login/2fa'),
    locked: r('/admin/login/locked'),
    recovery: r('/admin/login/recovery'),
  }),
  dashboard: r('/admin/dashboard'),
  users: r('/admin/users'),
  moderation: r('/admin/moderation'),
  disputes: r('/admin/disputes'),
  audit: r('/admin/audit'),
  security: r('/admin/security'),
  featureFlags: r('/admin/feature-flags'),
  dictionaries: r('/admin/dictionaries'),
  sportsCatalog: r('/admin/sports-catalog'),
  siku: r('/admin/siku'),
  themes: r('/admin/themes'),
  i18n: r('/admin/i18n'),
  notifications: r('/admin/notifications'),
  notificationsEmailValidation: r('/admin/notifications/email-validation'),
  billing: r('/admin/billing'),
  coupons: r('/admin/coupons'),
  kyc: r('/admin/kyc'),
  kb: r('/admin/kb'),
  tickets: r('/admin/tickets'),
  events: r('/admin/events'),
  tokens: r('/admin/tokens'),
  forbidden: r('/admin/forbidden'),
} as const;

/** Paths accesibles sin sesión admin (consumido por el middleware). */
export const ADMIN_PUBLIC_PATHS: readonly string[] = [
  ADMIN_ROUTES.login(),
  ADMIN_ROUTES.login.twoFa(),
  ADMIN_ROUTES.login.locked(),
  ADMIN_ROUTES.login.recovery(),
];

/** Home del backoffice (destino por defecto post-login y de "volver al inicio"). */
export const ADMIN_HOME = ADMIN_ROUTES.dashboard();
