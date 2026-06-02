// lib/routes/config.ts
// ============================================================================
// SOLE SOURCE OF TRUTH para todas las URLs del producto TrainingView.
// ----------------------------------------------------------------------------
// Este archivo es **declarativo y serializable**. No contiene lógica.
//
// El script `scripts/route-gen.mjs` lo lee y emite:
//   - lib/routes/gen.ts       → constantes tipadas + builders + types
//   - lib/routes/routes.json  → versión JSON consumida por backend (emails, etc.)
//   - public/sitemap.xml      → SEO (sólo pages con `meta.sitemap: true`)
//   - middleware/matchers     → arrays de paths para el middleware
//
// Reglas de oro:
//   1. NUNCA editar `lib/routes/gen.ts` a mano (lo sobrescribe el codegen).
//   2. Toda URL del producto se declara aquí. Nada de strings sueltas en código.
//   3. CI ejecuta `bun run routes:gen --check` y bloquea si gen.ts está stale.
//
// Stage 1 (2026-06-02): foundation + demo. Migración real de pages a
// app/[locale]/ vendrá en Stage 2 (planificada como sesión dedicada).
// ============================================================================

/* eslint-disable @typescript-eslint/no-explicit-any */

import { DEFAULT_LOCALE, type Locale, SUPPORTED_LOCALES } from '@/lib/i18n/locales';

// ----------------------------------------------------------------------------
// SCHEMA TYPES (no se exportan: son contract del config)
// ----------------------------------------------------------------------------

interface PageNode {
  /** Segmento de URL — kebab-case obligatorio. NO incluir slashes. */
  path: string;
  /** Marca como página dinámica con segmento `[param]`. Si presente, el builder pedirá ese param tipado. */
  params?: readonly string[];
  /** Query params permitidos, con tipo. Si presente, builder acepta segundo arg `{ q?: string }`. */
  query?: Readonly<
    Record<string, 'string' | 'number' | 'boolean' | 'string?' | 'number?' | 'boolean?'>
  >;
  /** Hashes permitidos (whitelist). Si presente, builder acepta `{ hash?: '...' }`. */
  hash?: readonly string[];
  /** ID canónico para analytics (default: derivado del path). */
  analytics?: string;
  /** Metadatos consumidos por sitemap/middleware/SEO. */
  meta?: {
    /** Incluir en sitemap.xml. Default `false` (auth/admin/api no se indexan). */
    sitemap?: boolean;
    /** Prioridad sitemap [0..1]. Default 0.5. */
    sitemapPriority?: number;
    /** Frecuencia de cambio sitemap. */
    sitemapChangeFreq?: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';
    /** Bloquear en robots.txt. Default `false`. */
    robotsDisallow?: boolean;
    /** Requiere sesión autenticada. Middleware lo enforce. */
    requiresAuth?: boolean;
    /** Requiere rol específico (admin). */
    requiresRole?: 'admin-operator' | 'admin-finance' | 'admin-support';
    /** Layout asociado (auth | app | admin | landing | onboarding). Informacional. */
    layout?: 'auth' | 'app' | 'admin' | 'landing' | 'onboarding';
    /** Tipo de handler. `page` (default) renderiza JSX; `route-handler` es API/server route. */
    type?: 'page' | 'route-handler';
    /** Frame Figma asociado (PAGE-RXXX.CXXX-...) para trazabilidad. */
    figmaFrame?: string;
    /** Backend templates email/SMS que referencian esta URL. Pedro consume routes.json. */
    backendConsumers?: readonly ('email-recovery' | 'email-verify' | 'email-invite' | 'sms-2fa')[];
  };
  /** Sub-páginas anidadas (también tipadas). */
  children?: Readonly<Record<string, PageNode>>;
}

interface ModuleNode {
  /** Prefix del módulo en URL. `'auth'` → `/auth/...`. `''` → root. */
  prefix: string;
  meta?: PageNode['meta'];
  pages: Readonly<Record<string, PageNode>>;
}

interface RoutesConfig {
  /** Locales soportados (re-export desde lib/i18n/locales.ts para single source). */
  locales: readonly Locale[];
  /** Locale por defecto. */
  defaultLocale: Locale;
  /** Estrategia de prefix locale en URL. `always` = /es/... siempre. */
  localePrefix: 'always' | 'as-needed' | 'never';
  /** Módulos del producto. */
  modules: Readonly<Record<string, ModuleNode>>;
  /** URLs externas (docs, status, soporte, social). Mismo SSoT. */
  external: Readonly<Record<string, string>>;
}

// ----------------------------------------------------------------------------
// CONFIG — todas las URLs del producto TrainingView
// ----------------------------------------------------------------------------

export const routesConfig = {
  locales: SUPPORTED_LOCALES,
  defaultLocale: DEFAULT_LOCALE,
  localePrefix: 'always',

  modules: {
    // ---------------------------------------------------------------- auth
    auth: {
      prefix: 'auth',
      meta: { layout: 'auth' },
      pages: {
        login: {
          path: 'login',
          analytics: 'auth.login.view',
          meta: { figmaFrame: 'PAGE-R002.C001-login-default' },
          children: {
            twoFa: {
              path: '2fa',
              analytics: 'auth.login.2fa.view',
              meta: { figmaFrame: 'PAGE-R002.C002-login-2fa' },
              children: {
                recovery: {
                  path: 'recovery',
                  analytics: 'auth.login.2fa.recovery.view',
                  meta: { figmaFrame: 'PAGE-R002.C003-login-2fa-recovery' },
                },
              },
            },
            sso: {
              path: 'sso',
              query: { provider: 'string?', state: 'string?', error: 'string?' },
              analytics: 'auth.login.sso.callback',
              meta: { figmaFrame: 'PAGE-R002.C010-login-sso' },
            },
            magicLink: {
              path: 'magic-link',
              query: { token: 'string?' },
              analytics: 'auth.login.magic-link.view',
              meta: { figmaFrame: 'PAGE-R002.C004-login-magic-link' },
            },
          },
        },
        signUp: {
          path: 'sign-up',
          query: { intent: 'string?', promo: 'string?' },
          analytics: 'auth.sign-up.view',
          meta: { figmaFrame: 'PAGE-R002.C006-register-account' },
          children: {
            verify: {
              path: 'verify',
              query: { email: 'string?' },
              analytics: 'auth.sign-up.verify.view',
              meta: {
                figmaFrame: 'PAGE-R002.C007-register-verify',
                backendConsumers: ['email-verify'],
              },
            },
            welcome: {
              path: 'welcome',
              analytics: 'auth.sign-up.welcome.view',
              meta: { figmaFrame: 'PAGE-R002.C008-register-welcome' },
            },
            sso: {
              path: 'sso',
              query: { provider: 'string?', state: 'string?' },
              analytics: 'auth.sign-up.sso.callback',
              meta: { figmaFrame: 'PAGE-R002.C009-register-sso' },
            },
          },
        },
        recovery: {
          path: 'recovery',
          analytics: 'auth.recovery.view',
          meta: { figmaFrame: 'PAGE-R01.C16-recovery-request' },
          children: {
            confirm: {
              path: 'confirm',
              query: { token: 'string?', email: 'string?' },
              analytics: 'auth.recovery.confirm.view',
              meta: {
                figmaFrame: 'PAGE-R01.C17-recovery-confirm',
                backendConsumers: ['email-recovery'],
              },
            },
          },
        },
        logout: {
          path: 'logout',
          meta: { type: 'route-handler' },
        },
      },
    },

    // ---------------------------------------------------------------- admin
    admin: {
      prefix: 'admin',
      meta: { layout: 'admin', requiresRole: 'admin-operator' },
      pages: {
        // Auth admin sub-módulo
        auth: {
          path: 'auth',
          children: {
            login: {
              path: 'login',
              analytics: 'admin.auth.login.view',
              meta: { figmaFrame: 'PAGE-R025.C001-admin-login' },
              children: {
                twoFa: { path: '2fa', analytics: 'admin.auth.login.2fa.view' },
                locked: { path: 'locked', analytics: 'admin.auth.login.locked.view' },
                recovery: { path: 'recovery', analytics: 'admin.auth.login.recovery.view' },
              },
            },
          },
        },
        // Operaciones admin (selección — el resto se completa en Stage 2)
        dashboard: {
          path: 'dashboard',
          analytics: 'admin.dashboard.view',
          meta: { requiresAuth: true },
        },
        users: { path: 'users', analytics: 'admin.users.view', meta: { requiresAuth: true } },
        audit: { path: 'audit', analytics: 'admin.audit.view', meta: { requiresAuth: true } },
        moderation: {
          path: 'moderation',
          analytics: 'admin.moderation.view',
          meta: { requiresAuth: true },
        },
        disputes: {
          path: 'disputes',
          analytics: 'admin.disputes.view',
          meta: { requiresAuth: true },
        },
        billing: { path: 'billing', analytics: 'admin.billing.view', meta: { requiresAuth: true } },
        coupons: { path: 'coupons', analytics: 'admin.coupons.view', meta: { requiresAuth: true } },
        dictionaries: {
          path: 'dictionaries',
          analytics: 'admin.dictionaries.view',
          meta: { requiresAuth: true },
        },
        events: { path: 'events', analytics: 'admin.events.view', meta: { requiresAuth: true } },
        featureFlags: {
          path: 'feature-flags',
          analytics: 'admin.feature-flags.view',
          meta: { requiresAuth: true },
        },
        i18n: { path: 'i18n', analytics: 'admin.i18n.view', meta: { requiresAuth: true } },
        kb: { path: 'kb', analytics: 'admin.kb.view', meta: { requiresAuth: true } },
        kyc: { path: 'kyc', analytics: 'admin.kyc.view', meta: { requiresAuth: true } },
        themes: { path: 'themes', analytics: 'admin.themes.view', meta: { requiresAuth: true } },
        forbidden: { path: 'forbidden', meta: {} },
      },
    },

    // ---------------------------------------------------------------- app (authenticated product)
    app: {
      prefix: '',
      meta: { layout: 'app', requiresAuth: true },
      pages: {
        home: {
          path: 'inicio',
          analytics: 'app.home.view',
          meta: { figmaFrame: 'PAGE-R007.C001-home-default' },
        },
        feed: { path: 'feed', analytics: 'app.feed.view' },
        messages: { path: 'mensajes', analytics: 'app.messages.view' },
        planning: {
          path: 'planning',
          analytics: 'app.planning.view',
          children: {
            calendar: {
              path: 'calendario',
              analytics: 'app.planning.calendar.view',
              meta: { figmaFrame: 'PAGE-R011.C001-calendar' },
            },
            activities: {
              path: 'actividades',
              analytics: 'app.planning.activities.view',
              meta: { figmaFrame: 'PAGE-R011.C002-activities' },
            },
            sessions: {
              path: 'sesiones',
              analytics: 'app.planning.sessions.view',
              children: { editor: { path: 'editor', params: ['id'] } },
            },
            library: { path: 'biblioteca', analytics: 'app.planning.library.view' },
            seasons: {
              path: 'temporadas',
              analytics: 'app.planning.seasons.view',
              meta: { figmaFrame: 'PAGE-R013.C001-seasons' },
            },
            performance: { path: 'performance', analytics: 'app.planning.performance.view' },
            myTeam: { path: 'mi-equipo', analytics: 'app.planning.my-team.view' },
            myCoaches: { path: 'mis-coaches', analytics: 'app.planning.my-coaches.view' },
          },
        },
        settings: {
          path: 'settings',
          analytics: 'app.settings.view',
          children: {
            profile: { path: 'perfil', analytics: 'app.settings.profile.view' },
            security: { path: 'seguridad', analytics: 'app.settings.security.view' },
            notifications: { path: 'notificaciones', analytics: 'app.settings.notifications.view' },
            integrations: { path: 'integraciones', analytics: 'app.settings.integrations.view' },
            preferences: { path: 'preferencias', analytics: 'app.settings.preferences.view' },
            privacy: { path: 'privacidad', analytics: 'app.settings.privacy.view' },
            subscription: { path: 'suscripcion', analytics: 'app.settings.subscription.view' },
          },
        },
        // Otros módulos product que están como StubPage en plan-doc — se completan en Stage 2/3
      },
    },

    // ---------------------------------------------------------------- landing (public marketing)
    landing: {
      prefix: '',
      meta: { layout: 'landing' },
      pages: {
        home: {
          path: '',
          analytics: 'landing.home.view',
          meta: {
            sitemap: true,
            sitemapPriority: 1.0,
            sitemapChangeFreq: 'weekly',
            figmaFrame: 'PAGE-R001.C001-home-default',
          },
        },
        pricing: {
          path: 'pricing',
          analytics: 'landing.pricing.view',
          meta: { sitemap: true, sitemapPriority: 0.9 },
        },
        company: { path: 'empresa', analytics: 'landing.company.view', meta: { sitemap: true } },
        contact: { path: 'contact', analytics: 'landing.contact.view', meta: { sitemap: true } },
        support: { path: 'soporte', analytics: 'landing.support.view', meta: { sitemap: true } },
        blog: { path: 'blog', analytics: 'landing.blog.view', meta: { sitemap: true } },
        cases: { path: 'casos', analytics: 'landing.cases.view', meta: { sitemap: true } },
        press: { path: 'press', analytics: 'landing.press.view', meta: { sitemap: true } },
        careers: { path: 'carreras', analytics: 'landing.careers.view', meta: { sitemap: true } },
        siku: { path: 'siku', analytics: 'landing.siku.view', meta: { sitemap: true } },
        legal: {
          path: 'legal',
          children: {
            terms: { path: 'terms', meta: { sitemap: true, sitemapChangeFreq: 'yearly' } },
            privacy: { path: 'privacy', meta: { sitemap: true, sitemapChangeFreq: 'yearly' } },
            cookies: { path: 'cookies', meta: { sitemap: true, sitemapChangeFreq: 'yearly' } },
            rgpd: { path: 'rgpd', meta: { sitemap: true, sitemapChangeFreq: 'yearly' } },
          },
        },
      },
    },

    // ---------------------------------------------------------------- onboarding
    onboarding: {
      prefix: 'onboarding',
      meta: { layout: 'onboarding', requiresAuth: true },
      pages: {
        intro: { path: 'intro', analytics: 'onboarding.intro.view' },
        profile: { path: 'profile', analytics: 'onboarding.profile.view' },
        sport: { path: 'sport', analytics: 'onboarding.sport.view' },
        goals: { path: 'goals', analytics: 'onboarding.goals.view' },
        zones: { path: 'zones', analytics: 'onboarding.zones.view' },
        integrations: { path: 'integrations', analytics: 'onboarding.integrations.view' },
        finish: { path: 'finish', analytics: 'onboarding.finish.view' },
      },
    },
  },

  external: {
    docs: 'https://docs.trainingview.com',
    status: 'https://status.trainingview.com',
    support: 'mailto:soporte@trainingview.es',
    github: 'https://github.com/TrainingView',
    twitter: 'https://twitter.com/trainingview',
    linkedin: 'https://www.linkedin.com/company/trainingview',
  },
} as const satisfies RoutesConfig;

export type RoutesConfigType = typeof routesConfig;
