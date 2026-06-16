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
        },
        // NOTA: `/logout` NO se declara aquí. Es una infra route (route handler en
        // app/logout/route.ts) que limpia cookies server-side y redirige a la
        // Landing — hermana de /api y /bff, no una página navegable de producto.
        // Vive fuera del namespace /auth/ y del prefijo de locale a propósito
        // (single exit path, regla CLAUDE.md §6). El guard la trata como infra.
      },
    },

    // ---------------------------------------------------------------- app (authenticated product)
    app: {
      prefix: '',
      meta: { layout: 'app', requiresAuth: true },
      pages: {
        home: {
          path: 'home',
          analytics: 'app.home.view',
          meta: { figmaFrame: 'PAGE-R007.C001-home-default' },
        },
        feed: { path: 'feed', analytics: 'app.feed.view' },
        messages: {
          path: 'messages',
          analytics: 'app.messages.view',
          // Las pestañas de la bandeja (Todos·Equipos·Atletas·Archivados) son
          // FILTROS de la misma página, no rutas hijas. Se navegan con `?filter=`.
          query: { filter: 'string?' },
        },
        planning: {
          path: 'planning',
          analytics: 'app.planning.view',
          children: {
            calendar: {
              path: 'calendar',
              analytics: 'app.planning.calendar.view',
              meta: { figmaFrame: 'PAGE-R011.C001-calendar' },
            },
            activities: {
              path: 'activities',
              analytics: 'app.planning.activities.view',
              meta: { figmaFrame: 'PAGE-R011.C002-activities' },
            },
            sessions: {
              path: 'sessions',
              analytics: 'app.planning.sessions.view',
              children: { editor: { path: 'editor', params: ['id'] } },
            },
            library: { path: 'library', analytics: 'app.planning.library.view' },
            seasons: {
              path: 'seasons',
              analytics: 'app.planning.seasons.view',
              meta: { figmaFrame: 'PAGE-R013.C001-seasons' },
            },
            performance: { path: 'performance', analytics: 'app.planning.performance.view' },
            myTeam: { path: 'my-team', analytics: 'app.planning.my-team.view' },
            myCoaches: { path: 'my-coaches', analytics: 'app.planning.my-coaches.view' },
          },
        },
        settings: {
          path: 'settings',
          analytics: 'app.settings.view',
          children: {
            profile: { path: 'profile', analytics: 'app.settings.profile.view' },
            security: { path: 'security', analytics: 'app.settings.security.view' },
            notifications: { path: 'notifications', analytics: 'app.settings.notifications.view' },
            integrations: { path: 'integrations', analytics: 'app.settings.integrations.view' },
            preferences: { path: 'preferences', analytics: 'app.settings.preferences.view' },
            privacy: { path: 'privacy', analytics: 'app.settings.privacy.view' },
            subscription: { path: 'subscription', analytics: 'app.settings.subscription.view' },
          },
        },
        marketplace: {
          path: 'marketplace',
          analytics: 'app.marketplace.view',
          // Base `/marketplace` = "Descubrir". Las demás pestañas del sub-nav
          // (Centros·Actividades·Eventos·Mis compras) son rutas hijas reales.
          children: {
            centers: { path: 'centers', analytics: 'app.marketplace.centers.view' },
            activities: { path: 'activities', analytics: 'app.marketplace.activities.view' },
            events: { path: 'events', analytics: 'app.marketplace.events.view' },
            purchases: { path: 'purchases', analytics: 'app.marketplace.purchases.view' },
          },
        },
        // Atletas (modos entrenador/empresa). Base `/athletes` = "Todos".
        athletes: {
          path: 'athletes',
          analytics: 'app.athletes.view',
          children: {
            groups: { path: 'groups', analytics: 'app.athletes.groups.view' },
            requests: { path: 'requests', analytics: 'app.athletes.requests.view' },
            performance: { path: 'performance', analytics: 'app.athletes.performance.view' },
          },
        },
        // Perfil público de un usuario por handle. Namespace `/u/[handle]`
        // (FASE 2G). Auth-gated como el resto de `app` (heredaba de `(app)/perfil`).
        // Slug `u` provisional (decisión de IA de producto reversible: 1 línea aquí).
        // params es metadata: el builder devuelve `/u`; los consumidores hacen
        // `${ROUTES.app.publicProfile()}/${handle}`. UI real pendiente de mockup
        // (Laurent). Ver docs/ROUTES.md §2.
        publicProfile: {
          path: 'u',
          params: ['handle'],
          analytics: 'app.public-profile.view',
          meta: { figmaFrame: 'PAGE-R021-public-profile' },
        },
        monitoring: {
          path: 'monitoring',
          analytics: 'app.monitoring.view',
          children: {
            devices: { path: 'devices', analytics: 'app.monitoring.devices.view' },
            indoor: { path: 'indoor', analytics: 'app.monitoring.indoor.view' },
            outdoor: { path: 'outdoor', analytics: 'app.monitoring.outdoor.view' },
            streaming: { path: 'streaming', analytics: 'app.monitoring.streaming.view' },
            test: { path: 'test', analytics: 'app.monitoring.test.view' },
          },
        },
        business: {
          path: 'business',
          analytics: 'app.business.view',
          children: {
            dashboard: { path: 'dashboard', analytics: 'app.business.dashboard.view' },
            clients: { path: 'clients', analytics: 'app.business.clients.view' },
            billing: { path: 'billing', analytics: 'app.business.billing.view' },
            marketing: { path: 'marketing', analytics: 'app.business.marketing.view' },
            reports: { path: 'reports', analytics: 'app.business.reports.view' },
            services: { path: 'services', analytics: 'app.business.services.view' },
          },
        },
        socialTraining: {
          path: 'social-training',
          analytics: 'app.social-training.view',
          children: {
            events: { path: 'events', analytics: 'app.social-training.events.view' },
            gamification: {
              path: 'gamification',
              analytics: 'app.social-training.gamification.view',
            },
            groups: { path: 'groups', analytics: 'app.social-training.groups.view' },
            challenges: { path: 'challenges', analytics: 'app.social-training.challenges.view' },
            routes: { path: 'routes', analytics: 'app.social-training.routes.view' },
          },
        },
        trainLink: {
          path: 'train-link',
          analytics: 'app.train-link.view',
          children: {
            config: { path: 'config', analytics: 'app.train-link.config.view' },
            contracts: { path: 'contracts', analytics: 'app.train-link.contracts.view' },
            network: { path: 'network', analytics: 'app.train-link.network.view' },
            payments: { path: 'payments', analytics: 'app.train-link.payments.view' },
            proposals: { path: 'proposals', analytics: 'app.train-link.proposals.view' },
            reviews: { path: 'reviews', analytics: 'app.train-link.reviews.view' },
          },
        },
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
        features: {
          path: 'features',
          analytics: 'landing.features.view',
          meta: {
            sitemap: true,
            sitemapPriority: 0.9,
            figmaFrame: 'PAGE-R001.C003-features-default',
          },
        },
        faq: {
          path: 'faq',
          analytics: 'landing.faq.view',
          meta: { sitemap: true, figmaFrame: 'PAGE-R001.C004-faq-default' },
        },
        company: { path: 'company', analytics: 'landing.company.view', meta: { sitemap: true } },
        contact: { path: 'contact', analytics: 'landing.contact.view', meta: { sitemap: true } },
        support: { path: 'support', analytics: 'landing.support.view', meta: { sitemap: true } },
        blog: { path: 'blog', analytics: 'landing.blog.view', meta: { sitemap: true } },
        cases: { path: 'cases', analytics: 'landing.cases.view', meta: { sitemap: true } },
        press: { path: 'press', analytics: 'landing.press.view', meta: { sitemap: true } },
        careers: { path: 'careers', analytics: 'landing.careers.view', meta: { sitemap: true } },
        // sitemap:false — la página /siku aún no existe (detectado por sitemap-audit, TV-564).
        // Listarla daría un 404 al crawler. Re-añadir meta.sitemap al crear la página.
        siku: { path: 'siku', analytics: 'landing.siku.view' },
        legal: {
          path: 'legal',
          children: {
            terms: { path: 'terms', meta: { sitemap: true, sitemapChangeFreq: 'yearly' } },
            privacy: { path: 'privacy', meta: { sitemap: true, sitemapChangeFreq: 'yearly' } },
            cookies: { path: 'cookies', meta: { sitemap: true, sitemapChangeFreq: 'yearly' } },
            notice: { path: 'notice', meta: { sitemap: true, sitemapChangeFreq: 'yearly' } },
          },
        },
      },
    },

    // ---------------------------------------------------------------- onboarding
    onboarding: {
      prefix: 'onboarding',
      meta: { layout: 'onboarding', requiresAuth: true },
      // Pasos según la implementación física (en inglés). Si el diseño añade
      // pasos (zones, integrations, finish), declararlos aquí primero.
      pages: {
        welcome: { path: 'welcome', analytics: 'onboarding.welcome.view' },
        sports: { path: 'sports', analytics: 'onboarding.sports.view' },
        level: { path: 'level', analytics: 'onboarding.level.view' },
        goals: { path: 'goals', analytics: 'onboarding.goals.view' },
        profile: { path: 'profile', analytics: 'onboarding.profile.view' },
        preferences: { path: 'preferences', analytics: 'onboarding.preferences.view' },
        // Ramas por intent elegido en el Paso 2 del registro (¿Cuál es tu enfoque?):
        // athlete → welcome (R004) · pro → pro (R005) · business → business (R006).
        pro: {
          path: 'pro',
          analytics: 'onboarding.pro.view',
          meta: { figmaFrame: 'PAGE-R005.C001-onboarding-pro-welcome' },
          // Wizard coach/pro R005 — 8 pasos lineales bajo /onboarding/pro/*.
          children: {
            details: {
              path: 'details',
              analytics: 'onboarding.pro.details.view',
              meta: { figmaFrame: 'PAGE-R005.C002-onboarding-pro-details' },
            },
            expertise: {
              path: 'expertise',
              analytics: 'onboarding.pro.expertise.view',
              meta: { figmaFrame: 'PAGE-R005.C003-onboarding-pro-expertise' },
            },
            verifyIdentity: {
              path: 'verify-identity',
              analytics: 'onboarding.pro.verify-identity.view',
              meta: { figmaFrame: 'PAGE-R005.C004-onboarding-pro-verify-identity' },
            },
            verifyProcessing: {
              path: 'verify-processing',
              analytics: 'onboarding.pro.verify-processing.view',
              meta: { figmaFrame: 'PAGE-R005.C005-onboarding-pro-verify-processing' },
            },
            verified: {
              path: 'verified',
              analytics: 'onboarding.pro.verified.view',
              meta: { figmaFrame: 'PAGE-R005.C006-onboarding-pro-verified' },
            },
            services: {
              path: 'services',
              analytics: 'onboarding.pro.services.view',
              meta: { figmaFrame: 'PAGE-R005.C007-onboarding-pro-services' },
            },
            sessionTour: {
              path: 'session-tour',
              analytics: 'onboarding.pro.session-tour.view',
              meta: { figmaFrame: 'PAGE-R005.C008-onboarding-pro-session-tour' },
            },
            inviteAthlete: {
              path: 'invite-athlete',
              analytics: 'onboarding.pro.invite-athlete.view',
              meta: { figmaFrame: 'PAGE-R005.C009-onboarding-pro-invite-athlete' },
            },
          },
        },
        business: {
          path: 'business',
          analytics: 'onboarding.business.view',
          meta: { figmaFrame: 'PAGE-R006.C001-onboarding-org-tipo' },
        },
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
