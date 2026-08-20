// apps/back-office/lib/admin/routes-config.ts
// ============================================================================
// SOLE SOURCE OF TRUTH (declarativo) de todas las URLs del backoffice.
// Espejo del shape de `apps/web/lib/routes/config.ts`, adaptado al admin.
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
//   - `localePrefix: 'always'`: el backoffice lleva SIEMPRE el locale como
//     prefijo de URL (`/<locale>/...`), igual que la app de producto. El locale
//     por defecto es `DEFAULT_LOCALE` (ver `lib/i18n-admin/locales.ts`); el
//     `prefix` base se deriva de él (no se hardcodea aquí).
//   - `baseUrl`: origen absoluto del backoffice para construir URLs completas
//     (emails, canonical, cross-service). Vacío por defecto = relativo /
//     mismo-origen; absoluto cuando se setee el dominio del backoffice.
//     Ver `adminUrl()` en `routes.ts`.
//   - Dos superficies bajo `/<locale>/`: AUTH (público) directo bajo el locale
//     (`/login`, `/login/2fa|locked|recovery`, `/forbidden`) y el PANEL
//     (autenticado) bajo el segmento `admin` (`/admin/dashboard`, …). El literal
//     `admin` vive como `prefix` del módulo `panel` (único sitio). No alimenta
//     sitemap (admin no se indexa) ni routes.json para el backend.
// ============================================================================

import { DEFAULT_LOCALE } from '@/lib/i18n-admin/locales';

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
  /** Prefix del módulo dentro del backoffice. '' = directo bajo `/es`. */
  prefix: string;
  pages: Readonly<Record<string, AdminPageNode>>;
}

interface AdminRoutesConfig {
  /**
   * Prefijo base del backoffice = el locale por defecto (`/${DEFAULT_LOCALE}`,
   * hoy `/es`). DERIVADO de `DEFAULT_LOCALE` — no se escribe el literal aquí.
   * Raíz de todas las rutas admin. Las cookies se scopean a `/` (no a este
   * prefix) para que el middleware pueda leerlas en cualquier ruta del locale.
   */
  prefix: string;
  /**
   * Estrategia de prefix de locale en URL. `always` = toda ruta del backoffice
   * lleva el locale como primer segmento (`/es/...`). Por ahora solo `es`.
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
  // Prefijo base = `/<DEFAULT_LOCALE>` (hoy `/es`). DERIVADO, no literal: cambiar
  // `DEFAULT_LOCALE` en `lib/i18n-admin/locales.ts` reescribe el prefijo global.
  prefix: `/${DEFAULT_LOCALE}`,
  localePrefix: 'always',
  baseUrl: '',

  modules: {
    // ---------------------------------------------------------------- auth (público, fuera de /admin)
    // Las rutas de auth viven directamente bajo `/<locale>` (sin prefijo `admin`):
    // `/es/login`, `/es/login/2fa`, `/es/forbidden`. Son las únicas rutas públicas.
    auth: {
      prefix: '',
      pages: {
        login: {
          path: 'login',
          public: true,
          section: 'auth',
          children: {
            sso: { path: 'sso', public: true, section: 'auth' },
            magicLink: {
              path: 'magic-link',
              public: true,
              section: 'auth',
              children: {
                verify: { path: 'verify', public: true, section: 'auth' },
              },
            },
            twoFa: {
              path: '2fa',
              public: true,
              section: 'auth',
              children: {
                recovery: { path: 'recovery', public: true, section: 'auth' },
              },
            },
            locked: { path: 'locked', public: true, section: 'auth' },
            recovery: {
              path: 'recovery',
              public: true,
              section: 'auth',
              children: {
                verify: { path: 'verify', public: true, section: 'auth' },
              },
            },
          },
        },
        forbidden: { path: 'forbidden', public: true, section: 'auth' },
      },
    },

    // ---------------------------------------------------------------- panel (autenticado, bajo /admin)
    // TODO el panel cuelga del segmento `admin`: `/es/admin/dashboard`,
    // `/es/admin/users`, … El literal del prefijo vive AQUÍ (`prefix: 'admin'`),
    // único sitio donde aparece; cambiarlo reescribe todas las URLs del panel.
    panel: {
      prefix: 'admin',
      pages: {
        dashboard: { path: 'dashboard', section: 'overview' },
        users: { path: 'users', section: 'people' },
        moderation: { path: 'moderation', section: 'people' },
        disputes: { path: 'disputes', section: 'support' },
        audit: { path: 'audit', section: 'platform' },
        identityAccess: { path: 'identity-access', section: 'platform' },
        dictionaries: { path: 'dictionaries', section: 'content' },
        // El Catálogo de deportes es un módulo con 5 sub-rutas reales deep-linkables
        // (sports/disciplines/exercises/metrics/factors/categories). El padre `/sports-catalog` redirige
        // a `.sports`. Los segmentos viven aquí como única fuente (cambiables global).
        sportsCatalog: {
          path: 'sports-catalog',
          section: 'content',
          children: {
            sports: { path: 'sports', section: 'content' },
            disciplines: { path: 'disciplines', section: 'content' },
            exercises: { path: 'exercise-variants', section: 'content' },
            intensityProfiles: {
              path: 'intensity-profiles',
              section: 'content',
            },
            metrics: { path: 'metrics', section: 'content' },
            factors: { path: 'factors', section: 'content' },
            pro: { path: 'pro', section: 'content' },
          },
        },
        siku: { path: 'siku', section: 'content' },
        faqs: { path: 'faqs', section: 'content' },
        themes: { path: 'themes', section: 'platform' },
        i18n: { path: 'i18n', section: 'content' },
        emailCommunication: {
          path: 'email-communication',
          section: 'platform',
        },
        push: {
          path: 'push',
          section: 'platform',
        },
        notifications: {
          path: 'notifications',
          section: 'platform',
        },
        push: {
          path: 'push',
          section: 'platform',
        },
        suscripciones: {
          path: 'suscripciones',
          section: 'finance',
          children: {
            plans: { path: 'plans', section: 'finance' },
          },
        },
        coupons: { path: 'coupons', section: 'finance' },
        verification: {
          path: 'verification',
          section: 'finance',
          children: {
            kyb: { path: 'kyb', section: 'finance' },
            kyc: { path: 'kyc', section: 'finance' },
            kybc: { path: 'kybc', section: 'finance' },
          },
        },
        tickets: { path: 'tickets', section: 'support' },
        events: { path: 'events', section: 'platform' },
      },
    },
  },
} as const satisfies AdminRoutesConfig;

export type AdminRoutesConfigType = typeof adminRoutesConfig;
