// apps/back-office/lib/admin/routes-config.ts
// ============================================================================
// SOLE SOURCE OF TRUTH (declarativo) de todas las URLs del backoffice.
// Espejo del shape de `apps/app/lib/routes/config.ts`, adaptado al admin.
// ----------------------------------------------------------------------------
// Este archivo es **declarativo y serializable**. No contiene lógica de runtime:
// solo el árbol de módulos/páginas del backoffice con su metadata. Los builders
// tipados (`ADMIN_ROUTES`, `ADMIN_PUBLIC_PATHS`, `ADMIN_HOME`, `ADMIN_PREFIX`)
// se DERIVAN de este config en `lib/admin/routes.ts` (la API pública estable).
//
// Reglas de oro:
//   1. Toda URL de navegación del backoffice se declara aquí (un solo árbol).
//   2. Ningún literal '/admin/...' suelto en el código — se usa ADMIN_ROUTES.*
//      (lo enforce el guard `scripts/audit-admin-routes.mjs`).
//   3. `routes.ts` deriva su API pública de este config; no se edita a mano la
//      lista de paths en dos sitios (single source of truth).
//
// Diferencias deliberadas con el config de la app de producto:
//   - `localePrefix: 'never'`: el backoffice es single-domain, desktop-only,
//     subdominio propio (admin.trainingview.*) y NO comparte el locale routing
//     de la app. El campo está presente (igual que en el app) para dejar el
//     hueco a un futuro multi-locale sin reescribir el shape.
//   - `baseUrl`: origen absoluto del backoffice para construir URLs completas
//     (emails, canonical, cross-service). Vacío por defecto = relativo /
//     mismo-origen; absoluto cuando se setee el dominio del backoffice.
//     Ver `adminUrl()` en `routes.ts`.
//   - Superficie PLANA bajo /admin/ (sin árbol profundo), salvo los hijos de
//     `login` (2fa / locked / recovery). No alimenta sitemap (admin no se
//     indexa) ni routes.json para el backend.
// ============================================================================

// ----------------------------------------------------------------------------
// SCHEMA TYPES (no se exportan como API: son el contract del config)
// ----------------------------------------------------------------------------

interface AdminPageNode {
  /** Segmento de URL — kebab-case obligatorio. NO incluir slashes. */
  path: string;
  /** Accesible sin sesión admin (lo consume el middleware vía ADMIN_PUBLIC_PATHS). */
  public?: boolean;
  /** Sección de navegación a la que pertenece (informacional, para el sidebar). */
  section?: 'overview' | 'people' | 'content' | 'finance' | 'support' | 'platform' | 'auth';
  /** Sub-páginas anidadas (p.ej. los hijos de `login`). */
  children?: Readonly<Record<string, AdminPageNode>>;
}

interface AdminModuleNode {
  /** Prefix del módulo dentro del backoffice. '' = directo bajo `/admin`. */
  prefix: string;
  pages: Readonly<Record<string, AdminPageNode>>;
}

interface AdminRoutesConfig {
  /** Prefijo base del backoffice. Raíz de todas las rutas admin + scope de cookies. */
  prefix: string;
  /**
   * Estrategia de prefix de locale en URL. `never` = el backoffice no lleva
   * locale en la URL (single-domain por ahora). Campo presente para futuro,
   * igual que en el config de la app.
   */
  localePrefix: 'always' | 'as-needed' | 'never';
  /**
   * Origen absoluto del backoffice (https://admin.trainingview.*). Vacío por
   * defecto = relativo/mismo-origen. Permite generar URLs absolutas completas
   * sin hardcodear el dominio (lo resuelve `adminUrl()` desde el env).
   */
  baseUrl?: string;
  /** Módulos del backoffice. */
  modules: Readonly<Record<string, AdminModuleNode>>;
}

// ----------------------------------------------------------------------------
// CONFIG — todas las URLs del backoffice TrainingView
// ----------------------------------------------------------------------------

export const adminRoutesConfig = {
  prefix: '/admin',
  localePrefix: 'never',
  baseUrl: '',

  modules: {
    // ---------------------------------------------------------------- auth (público)
    auth: {
      prefix: '',
      pages: {
        login: {
          path: 'login',
          public: true,
          section: 'auth',
          children: {
            twoFa: { path: '2fa', public: true, section: 'auth' },
            locked: { path: 'locked', public: true, section: 'auth' },
            recovery: { path: 'recovery', public: true, section: 'auth' },
          },
        },
      },
    },

    // ---------------------------------------------------------------- panel (autenticado)
    panel: {
      prefix: '',
      pages: {
        dashboard: { path: 'dashboard', section: 'overview' },
        users: { path: 'users', section: 'people' },
        moderation: { path: 'moderation', section: 'people' },
        disputes: { path: 'disputes', section: 'support' },
        audit: { path: 'audit', section: 'platform' },
        security: { path: 'security', section: 'platform' },
        featureFlags: { path: 'feature-flags', section: 'platform' },
        dictionaries: { path: 'dictionaries', section: 'content' },
        sports: { path: 'sports', section: 'content' },
        disciplines: { path: 'disciplines', section: 'content' },
        exercises: { path: 'exercises', section: 'content' },
        siku: { path: 'siku', section: 'content' },
        themes: { path: 'themes', section: 'platform' },
        i18n: { path: 'i18n', section: 'content' },
        notifications: { path: 'notifications', section: 'platform' },
        billing: { path: 'billing', section: 'finance' },
        coupons: { path: 'coupons', section: 'finance' },
        kyc: { path: 'kyc', section: 'finance' },
        kb: { path: 'kb', section: 'support' },
        tickets: { path: 'tickets', section: 'support' },
        events: { path: 'events', section: 'platform' },
        tokens: { path: 'tokens', section: 'platform' },
        forbidden: { path: 'forbidden', section: 'overview' },
      },
    },
  },
} as const satisfies AdminRoutesConfig;

export type AdminRoutesConfigType = typeof adminRoutesConfig;
