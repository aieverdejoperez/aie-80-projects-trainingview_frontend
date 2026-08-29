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

/**
 * Clasificación de una ruta de cara al guard de "slice completeness"
 * (`scripts/audit-route-slice.mjs`). Determina QUÉ artefactos exige el guard:
 *
 *  - `app-screen`   — pantalla del producto autenticado (/home, /season/*, …).
 *  - `auth-screen`  — pantalla del cluster de auth (/auth/*).
 *  - `admin`        — pantalla del área admin (cuando exista en este repo).
 *  - `backoffice`   — pantalla de backoffice (admin interno; hoy vive en apps/back-office).
 *  - `marketing`    — landing pública indexable (home, pricing, features, …).
 *  - `legal`        — páginas legales (terms, privacy, cookies, notice).
 *  - `static`       — cualquier otra ruta sin lógica de slice (placeholder, redirect).
 *
 * Campo ADITIVO y OPCIONAL: no afecta al routing ni al codegen de paths.
 */
type RouteKind =
  | 'app-screen'
  | 'auth-screen'
  | 'admin'
  | 'backoffice'
  | 'marketing'
  | 'legal'
  | 'static';

/**
 * Vertical slice asociado a la ruta. Ancla la ruta a su pantalla física:
 *  - `feature` — carpeta bajo `features/` (puede anidar: `planning/calendar`,
 *    `business/dashboard`, `social-training/groups`, …).
 *  - `screen`  — prefijo `<screen>` de `<screen>-view.tsx` /`-container.tsx`
 *    /`-view-props.ts` dentro de `features/<feature>/components/`.
 *
 * El guard deriva de aquí la ruta de los artefactos. Campo ADITIVO y OPCIONAL.
 */
interface RouteSlice {
  /** Carpeta de feature bajo `features/` (admite anidación con `/`). */
  feature: string;
  /** Prefijo `<screen>` del trío view/container/view-props. */
  screen: string;
}

interface PageNode {
  /** Segmento de URL — kebab-case obligatorio. NO incluir slashes. */
  path: string;
  /**
   * Clasificación de la ruta para el guard de slice-completeness (ADITIVO).
   * No afecta routing/codegen. Ver `RouteKind` y `scripts/audit-route-slice.mjs`.
   */
  kind?: RouteKind;
  /**
   * Vertical slice (feature + screen) que materializa esta ruta (ADITIVO).
   * Presente sólo en rutas que tienen una pantalla física (view) propia.
   * Nodos puramente de agrupación (p.ej. el padre `/season`) lo omiten.
   */
  slice?: RouteSlice;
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
          kind: 'auth-screen',
          slice: { feature: 'auth', screen: 'login' },
          analytics: 'auth.login.view',
          meta: { figmaFrame: 'PAGE-R002.C001-login-default' },
          children: {
            twoFa: {
              path: '2fa',
              kind: 'auth-screen',
              slice: { feature: 'auth', screen: 'two-fa' },
              analytics: 'auth.login.2fa.view',
              meta: { figmaFrame: 'PAGE-R002.C002-login-2fa' },
              children: {
                recovery: {
                  path: 'recovery',
                  kind: 'auth-screen',
                  slice: { feature: 'auth', screen: 'two-fa-recovery' },
                  analytics: 'auth.login.2fa.recovery.view',
                  meta: { figmaFrame: 'PAGE-R002.C003-login-2fa-recovery' },
                },
              },
            },
            sso: {
              path: 'sso',
              kind: 'auth-screen',
              slice: { feature: 'auth', screen: 'sso-callback' },
              query: {
                provider: 'string?',
                state: 'string?',
                error: 'string?',
              },
              analytics: 'auth.login.sso.callback',
              meta: { figmaFrame: 'PAGE-R002.C010-login-sso' },
            },
            magicLink: {
              path: 'magic-link',
              kind: 'auth-screen',
              slice: { feature: 'auth', screen: 'magic-link' },
              query: { token: 'string?' },
              analytics: 'auth.login.magic-link.view',
              meta: { figmaFrame: 'PAGE-R002.C004-login-magic-link' },
              children: {
                verify: {
                  path: 'verify',
                  kind: 'auth-screen',
                  slice: { feature: 'auth', screen: 'magic-link-verify' },
                  query: { token: 'string?' },
                  analytics: 'auth.login.magic-link.verify.view',
                  meta: {
                    figmaFrame: 'PAGE-R002.C004-login-magic-link-verify',
                  },
                },
              },
            },
          },
        },
        signUp: {
          path: 'sign-up',
          kind: 'auth-screen',
          slice: { feature: 'auth', screen: 'register' },
          query: { intent: 'string?', promo: 'string?' },
          analytics: 'auth.sign-up.view',
          meta: { figmaFrame: 'PAGE-R002.C006-register-account' },
          children: {
            verify: {
              path: 'verify',
              kind: 'auth-screen',
              slice: { feature: 'auth', screen: 'register-verify' },
              query: { email: 'string?' },
              analytics: 'auth.sign-up.verify.view',
              meta: {
                figmaFrame: 'PAGE-R002.C007-register-verify',
                backendConsumers: ['email-verify'],
              },
            },
            welcome: {
              path: 'welcome',
              kind: 'auth-screen',
              slice: { feature: 'auth', screen: 'register-welcome' },
              analytics: 'auth.sign-up.welcome.view',
              meta: { figmaFrame: 'PAGE-R002.C008-register-welcome' },
            },
            sso: {
              path: 'sso',
              kind: 'auth-screen',
              slice: { feature: 'auth', screen: 'register-sso' },
              query: { provider: 'string?', state: 'string?' },
              analytics: 'auth.sign-up.sso.callback',
              meta: { figmaFrame: 'PAGE-R002.C009-register-sso' },
            },
          },
        },
        recovery: {
          path: 'recovery',
          kind: 'auth-screen',
          slice: { feature: 'auth', screen: 'recovery-request' },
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
          kind: 'app-screen',
          slice: { feature: 'home', screen: 'home' },
          analytics: 'app.home.view',
          meta: { figmaFrame: 'PAGE-R007.C001-home-default' },
        },
        feed: {
          path: 'feed',
          kind: 'app-screen',
          slice: { feature: 'feed', screen: 'feed' },
          analytics: 'app.feed.view',
        },
        messages: {
          path: 'messages',
          kind: 'app-screen',
          slice: { feature: 'messaging', screen: 'messaging' },
          analytics: 'app.messages.view',
          children: {
            groups: {
              path: 'groups',
              kind: 'app-screen',
              slice: { feature: 'messaging', screen: 'messaging' },
              analytics: 'app.messages.groups.view',
            },
            athletes: {
              path: 'athletes',
              kind: 'app-screen',
              slice: { feature: 'messaging', screen: 'messaging' },
              analytics: 'app.messages.athletes.view',
            },
            archived: {
              path: 'archived',
              kind: 'app-screen',
              slice: { feature: 'messaging', screen: 'messaging' },
              analytics: 'app.messages.archived.view',
            },
          },
        },
        relationships: {
          path: 'relationships',
          kind: 'app-screen',
          analytics: 'app.relationships.view',
        },
        myTeam: {
          path: 'my-team',
          kind: 'app-screen',
          slice: { feature: 'planning/my-team', screen: 'my-team' },
          analytics: 'app.my-team.view',
        },
        // Bandeja de INVITACIONES RECIBIDAS: la pantalla de llegada que faltaba en todo el
        // producto (docs/specs/PERSONAL_Y_TEAMS_ANALISIS.md §2.1, paso 6). Se podía invitar
        // desde Personal, desde Atletas y desde Teams, y no había ni bandeja ni forma de
        // aceptar.
        //
        // TRANSVERSAL a propósito, hermana de home/messages y NO colgada de
        // `season/[seasonSlug]/`: una invitación llega ANTES de que exista ninguna temporada
        // compartida, así que exigir una temporada para poder leerla es el mismo error que
        // hoy tienen Personal y Teams (parecen de la temporada y sus datos son globales).
        invitations: {
          path: 'invitations',
          kind: 'app-screen',
          slice: { feature: 'invitations', screen: 'invitations-inbox' },
          analytics: 'app.invitations.view',
        },
        // Biblioteca de sesiones/plantillas: TRANSVERSAL, NO pertenece a una temporada
        // (decisión Carles 2026-07-09). Ruta top-level /library, hermana de home/messages.
        // Las viejas /season/[slug]/library y /season/library redirigen aquí (abajo).
        library: {
          path: 'library',
          kind: 'app-screen',
          slice: { feature: 'planning/library', screen: 'library' },
          analytics: 'app.library.view',
        },
        training: {
          path: 'training',
          kind: 'app-screen',
          analytics: 'app.training.view',
          children: {
            explore: {
              path: 'explore',
              kind: 'app-screen',
              slice: {
                feature: 'planning/explorer',
                screen: 'training-explorer',
              },
              query: {
                resource: 'string?',
                scope: 'string?',
                owner_user_id: 'string?',
              },
              analytics: 'app.training.explore.view',
            },
            seasons: {
              path: 'seasons',
              kind: 'app-screen',
              children: {
                byId: {
                  path: '[seasonId]',
                  params: ['seasonId'],
                  kind: 'app-screen',
                  analytics: 'app.training.season.detail',
                },
              },
            },
            planifications: {
              path: 'planifications',
              kind: 'app-screen',
              children: {
                byId: {
                  path: '[planificationId]',
                  params: ['planificationId'],
                  kind: 'app-screen',
                  analytics: 'app.training.planification.detail',
                },
              },
            },
            activities: {
              path: 'activities',
              kind: 'app-screen',
              children: {
                byId: {
                  path: '[activityId]',
                  params: ['activityId'],
                  kind: 'app-screen',
                  analytics: 'app.training.activity.detail',
                },
              },
            },
          },
        },
        season: {
          path: 'season',
          // Nodo de agrupación: /season (sin slug) redirige a la temporada activa. Sin view propia.
          // NOTA: el área de RUTAS se renombró planning→season (singular). La carpeta de
          // feature `features/planning/` y los eventIds analytics `app.planning.*` se
          // mantienen a propósito (slice.feature/analytics apuntan a la feature, no a la URL).
          kind: 'app-screen',
          analytics: 'app.planning.view',
          children: {
            // ── Segmento dinámico [seasonSlug] — la TEMPORADA vertebra la sección ──
            // URL canónica: /season/<seasonSlug>/…  donde el slug es híbrido
            // `slugify(nombre)-<sufijo de id>` y la RESOLUCIÓN es solo por el sufijo
            // (renombrar no rompe URLs). Helpers: features/planning/seasons/lib/season-slug.ts.
            // Modelado del segmento dinámico: mismo patrón `params` del registro
            // (sessions.editor / publicProfile) — `params` es metadata, el builder
            // devuelve el path con el token literal `[seasonSlug]` (idéntico al
            // segmento físico de app/) y los consumidores lo interpolan con
            // `withSeasonSlug(template, slug)`.
            bySeason: {
              path: '[seasonSlug]',
              params: ['seasonSlug'],
              kind: 'app-screen',
              analytics: 'app.planning.season.view',
              children: {
                programming: {
                  path: 'programming',
                  kind: 'app-screen',
                  slice: {
                    feature: 'planning/programming',
                    screen: 'programming',
                  },
                  analytics: 'app.planning.calendar.view',
                  meta: { figmaFrame: 'PAGE-R011.C001-calendar' },
                  children: {
                    programming: {
                      path: 'programming',
                      kind: 'app-screen',
                      analytics: 'app.planning.calendar.schedule',
                    },
                    week: {
                      path: 'week',
                      kind: 'app-screen',
                      analytics: 'app.planning.calendar.week',
                      children: {
                        view: {
                          path: 'view',
                          kind: 'app-screen',
                          analytics: 'app.planning.calendar.week.view',
                        },
                      },
                    },
                    month: {
                      path: 'month',
                      kind: 'app-screen',
                      analytics: 'app.planning.calendar.month',
                    },
                    day: {
                      path: 'day',
                      kind: 'app-screen',
                      analytics: 'app.planning.calendar.day',
                    },
                  },
                },
                activities: {
                  path: 'activities',
                  kind: 'app-screen',
                  slice: {
                    feature: 'planning/activities',
                    screen: 'activities-catalog',
                  },
                  analytics: 'app.planning.activities.view',
                  meta: { figmaFrame: 'PAGE-R011.C002-activities' },
                },
                sessions: {
                  path: 'sessions',
                  // Entry al editor de sesiones: `sessions` y `sessions/editor` renderizan
                  // el MISMO `SessionEditorContainer` (el editor SIKU es la vista por
                  // defecto; el listado/biblioteca vive en `library`). La pantalla física
                  // es el slice `session-editor`, declarado en el hijo `editor`. Por eso
                  // este nodo NO lleva slice propio: sería un slice falso (dos rutas
                  // reclamando el mismo `session-editor-view`).
                  kind: 'app-screen',
                  analytics: 'app.planning.sessions.view',
                  children: {
                    editor: {
                      path: 'editor',
                      kind: 'app-screen',
                      slice: {
                        feature: 'planning/sessions',
                        screen: 'session-editor',
                      },
                      params: ['id'],
                    },
                    // Alta de sesión asistida por SIKU. Pantalla física en
                    // app/(app)/season/[seasonSlug]/sessions/create/assistant/.
                    // El nodo padre `create` no tiene página propia: es solo el
                    // segmento contenedor, por eso va como `static` sin slice.
                    create: {
                      path: 'create',
                      kind: 'static',
                      analytics: 'app.planning.sessions.create',
                      children: {
                        // Ya tiene el trio completo, asi que se declara el slice:
                        // session-assistant-view.tsx (paso 1, selector de deporte del
                        // Figma 17824-10135) + session-assistant-view-props.ts +
                        // session-assistant-container.tsx, con los contratos de la
                        // feature en planning/sessions/api/contracts/.
                        assistant: {
                          path: 'assistant',
                          kind: 'app-screen',
                          analytics: 'app.planning.sessions.create.assistant.view',
                          slice: {
                            feature: 'planning/sessions',
                            screen: 'session-assistant',
                          },
                        },
                      },
                    },
                  },
                },
                privacy: {
                  path: 'privacy',
                  kind: 'app-screen',
                  analytics: 'app.planning.season.privacy.view',
                },
                // Biblioteca movida a top-level /library (transversal, no de temporada).
                // Esta ruta legacy /season/[slug]/library redirige a /library.
                library: {
                  path: 'library',
                  kind: 'static',
                  analytics: 'app.library.bySeasonRedirect',
                },
                // URL: /season/<slug>/plan (antes /season/<slug>/seasons, puente abajo).
                plan: {
                  path: 'plan',
                  kind: 'app-screen',
                  slice: { feature: 'planning/seasons', screen: 'seasons' },
                  analytics: 'app.planning.seasons.view',
                  meta: { figmaFrame: 'PAGE-R013.C001-seasons' },
                },
                // Puente legacy /season/[slug]/seasons → /season/[slug]/plan.
                seasons: {
                  path: 'seasons',
                  kind: 'static',
                  analytics: 'app.planning.seasons.bySeasonRedirect',
                },
                performance: {
                  path: 'performance',
                  kind: 'app-screen',
                  slice: { feature: 'performance', screen: 'performance' },
                  analytics: 'app.planning.performance.view',
                },
              },
            },
            // ── Rutas legacy SIN slug (compatibilidad de deep-links) ──
            // Páginas puente client (`SeasonPathRedirect`) que redirigen a la URL
            // equivalente de la temporada ACTIVA (vive en el store client/localStorage).
            // kind 'static' (redirect sin slice). No borrar mientras existan enlaces
            // antiguos; los views puros (B8, sin acceso al store) siguen enlazando aquí.
            programming: {
              path: 'programming',
              kind: 'static',
              analytics: 'app.planning.calendar.redirect',
            },
            activities: {
              path: 'activities',
              kind: 'static',
              analytics: 'app.planning.activities.redirect',
            },
            sessions: {
              path: 'sessions',
              kind: 'static',
              analytics: 'app.planning.sessions.redirect',
              children: {
                editor: {
                  path: 'editor',
                  kind: 'static',
                  analytics: 'app.planning.sessions.editor.redirect',
                },
              },
            },
            library: {
              path: 'library',
              kind: 'static',
              analytics: 'app.planning.library.redirect',
            },
            plan: {
              path: 'plan',
              kind: 'static',
              analytics: 'app.planning.plan.redirect',
            },
            seasons: {
              path: 'seasons',
              kind: 'static',
              analytics: 'app.planning.seasons.redirect',
            },
            performance: {
              path: 'performance',
              kind: 'static',
              analytics: 'app.planning.performance.redirect',
            },
          },
        },
        settings: {
          path: 'settings',
          // Nodo de agrupación: /settings redirige a /settings/profile. Sin view propia.
          kind: 'app-screen',
          analytics: 'app.settings.view',
          children: {
            profile: {
              path: 'profile',
              kind: 'app-screen',
              slice: { feature: 'account', screen: 'profile' },
              analytics: 'app.settings.profile.view',
            },
            security: {
              path: 'security',
              kind: 'app-screen',
              slice: { feature: 'account', screen: 'security' },
              analytics: 'app.settings.security.view',
            },
            notifications: {
              path: 'notifications',
              kind: 'app-screen',
              slice: { feature: 'account', screen: 'notifications' },
              analytics: 'app.settings.notifications.view',
            },
            integrations: {
              path: 'integrations',
              kind: 'app-screen',
              slice: { feature: 'account', screen: 'integrations' },
              analytics: 'app.settings.integrations.view',
            },
            preferences: {
              path: 'preferences',
              kind: 'app-screen',
              slice: { feature: 'account', screen: 'preferences' },
              analytics: 'app.settings.preferences.view',
            },
            privacy: {
              path: 'privacy',
              kind: 'app-screen',
              slice: { feature: 'account', screen: 'privacy' },
              analytics: 'app.settings.privacy.view',
            },
            subscription: {
              path: 'subscription',
              kind: 'app-screen',
              slice: { feature: 'account', screen: 'subscription' },
              analytics: 'app.settings.subscription.view',
            },
          },
        },
        marketplace: {
          path: 'marketplace',
          kind: 'app-screen',
          slice: { feature: 'marketplace', screen: 'marketplace' },
          analytics: 'app.marketplace.view',
          // Base `/marketplace` = "Descubrir". Las demás pestañas del sub-nav
          // (Centros·Actividades·Eventos·Mis compras) son rutas hijas reales.
          children: {
            centers: {
              path: 'centers',
              analytics: 'app.marketplace.centers.view',
            },
            activities: {
              path: 'activities',
              analytics: 'app.marketplace.activities.view',
            },
            events: {
              path: 'events',
              analytics: 'app.marketplace.events.view',
            },
            purchases: {
              path: 'purchases',
              analytics: 'app.marketplace.purchases.view',
            },
          },
        },
        // Atletas (modos entrenador/empresa). Base `/athletes` = "Todos".
        athletes: {
          path: 'athletes',
          kind: 'app-screen',
          analytics: 'app.athletes.view',
          slice: { feature: 'athletes', screen: 'athletes' },
          children: {
            groups: {
              path: 'groups',
              kind: 'app-screen',
              analytics: 'app.athletes.groups.view',
              slice: { feature: 'athletes', screen: 'athlete-groups' },
              children: {
                // Detalle de un grupo: miembros, tabla del club y gestión.
                byGroup: {
                  path: '[groupId]',
                  kind: 'app-screen',
                  analytics: 'app.athletes.groups.detail.view',
                  slice: {
                    feature: 'athletes',
                    screen: 'athlete-group-detail',
                  },
                  params: ['groupId'],
                },
              },
            },
            requests: {
              path: 'requests',
              kind: 'app-screen',
              analytics: 'app.athletes.requests.view',
              slice: { feature: 'athletes', screen: 'athlete-requests' },
            },
            // Sin `slice`: la pantalla de rendimiento del roster sigue pendiente. Se
            // declara cuando exista su trío view/container/contract.
            performance: {
              path: 'performance',
              analytics: 'app.athletes.performance.view',
            },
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
          kind: 'app-screen',
          slice: { feature: 'account', screen: 'public-profile' },
          analytics: 'app.public-profile.view',
          meta: { figmaFrame: 'PAGE-R021-public-profile' },
        },
        monitoring: {
          path: 'monitoring',
          // Nodo de agrupación: sin view propia.
          kind: 'app-screen',
          meta: { requiresAuth: false },
          analytics: 'app.monitoring.view',
          children: {
            devices: {
              path: 'devices',
              kind: 'app-screen',
              slice: { feature: 'monitoring/devices', screen: 'devices' },
              analytics: 'app.monitoring.devices.view',
            },
            indoor: {
              path: 'indoor',
              kind: 'app-screen',
              slice: { feature: 'monitoring/indoor', screen: 'indoor' },
              analytics: 'app.monitoring.indoor.view',
            },
            outdoor: {
              path: 'outdoor',
              kind: 'app-screen',
              slice: { feature: 'monitoring/outdoor', screen: 'outdoor' },
              analytics: 'app.monitoring.outdoor.view',
            },
            streaming: {
              path: 'streaming',
              kind: 'app-screen',
              slice: { feature: 'monitoring/streaming', screen: 'streaming' },
              analytics: 'app.monitoring.streaming.view',
            },
            test: {
              path: 'test',
              kind: 'app-screen',
              slice: { feature: 'monitoring/test', screen: 'test' },
              analytics: 'app.monitoring.test.view',
            },
          },
        },
        business: {
          path: 'business',
          // Nodo de agrupación: /business redirige a /business/dashboard. Sin view propia.
          kind: 'app-screen',
          analytics: 'app.business.view',
          children: {
            dashboard: {
              path: 'dashboard',
              kind: 'app-screen',
              slice: { feature: 'business/dashboard', screen: 'dashboard' },
              analytics: 'app.business.dashboard.view',
            },
            clients: {
              path: 'clients',
              kind: 'app-screen',
              slice: { feature: 'business/clients', screen: 'clients' },
              analytics: 'app.business.clients.view',
              children: {
                // Ficha del cliente: quién es, cuánto vale y qué tiene contratado. Es
                // además el único sitio de la app desde el que se gestionan suscripciones
                // (contratar, pausar, reanudar, dar de baja).
                byClient: {
                  path: '[clientId]',
                  kind: 'app-screen',
                  analytics: 'app.business.clients.detail.view',
                  slice: {
                    feature: 'business/clients',
                    screen: 'client-detail',
                  },
                  params: ['clientId'],
                },
              },
            },
            billing: {
              path: 'billing',
              kind: 'app-screen',
              slice: { feature: 'business/billing', screen: 'billing' },
              analytics: 'app.business.billing.view',
            },
            marketing: {
              path: 'marketing',
              kind: 'app-screen',
              slice: { feature: 'business/marketing', screen: 'marketing' },
              analytics: 'app.business.marketing.view',
            },
            reports: {
              path: 'reports',
              kind: 'app-screen',
              slice: { feature: 'business/reports', screen: 'reports' },
              analytics: 'app.business.reports.view',
            },
            services: {
              path: 'services',
              kind: 'app-screen',
              slice: { feature: 'business/services', screen: 'services' },
              analytics: 'app.business.services.view',
            },
          },
        },
        socialTraining: {
          path: 'social-training',
          // LA RAIZ DE SOCIAL ES EL MURO. Era un nodo de agrupacion sin vista, y
          // antes de eso un redirect a Grupos. Ahora monta el muro del usuario
          // (Figma S1, 19135:7401), que es lo que la navegacion promete al poner
          // «Social» — hasta hoy ese sitio lo ocupaba «Descubrir».
          kind: 'app-screen',
          analytics: 'app.social-training.view',
          children: {
            discover: {
              path: 'discover',
              // «Descubrir» (Figma S5, 19147:10106) baja de la raiz a su propia
              // ruta. Se DECLARA aqui y no se deja como pagina sin registrar: el
              // registro es el SSoT del routing y una ruta sin declarar se queda
              // fuera de `routes.json`, que es lo que consume el backend.
              kind: 'app-screen',
              analytics: 'app.social-training.view',
            },
            events: {
              path: 'events',
              kind: 'app-screen',
              slice: { feature: 'social-training/events', screen: 'events' },
              analytics: 'app.social-training.events.view',
            },
            gamification: {
              path: 'gamification',
              kind: 'app-screen',
              slice: {
                feature: 'social-training/gamification',
                screen: 'gamification',
              },
              analytics: 'app.social-training.gamification.view',
            },
            groups: {
              path: 'groups',
              kind: 'app-screen',
              slice: { feature: 'social-training/groups', screen: 'groups' },
              analytics: 'app.social-training.groups.view',
            },
            challenges: {
              path: 'challenges',
              kind: 'app-screen',
              slice: {
                feature: 'social-training/challenges',
                screen: 'challenges',
              },
              analytics: 'app.social-training.challenges.view',
              children: {
                // Detalle de un reto (Figma S8, `19151:7807`). No existia: pulsar un
                // reto de la lista no llevaba a ninguna parte, y la lista tampoco
                // tenia un solo enlace.
                byChallenge: {
                  path: '[challengeId]',
                  kind: 'app-screen',
                  analytics: 'app.social-training.challenges.detail.view',
                  slice: {
                    feature: 'social-training/challenges',
                    screen: 'challenge-detail',
                  },
                  params: ['challengeId'],
                },
              },
            },
            routes: {
              path: 'routes',
              kind: 'app-screen',
              slice: { feature: 'social-training/routes', screen: 'routes' },
              analytics: 'app.social-training.routes.view',
            },
          },
        },
        trainLink: {
          path: 'train-link',
          // Nodo de agrupación: sin view propia.
          kind: 'app-screen',
          analytics: 'app.train-link.view',
          children: {
            config: {
              path: 'config',
              kind: 'app-screen',
              slice: { feature: 'train-link/config', screen: 'config' },
              analytics: 'app.train-link.config.view',
            },
            contracts: {
              path: 'contracts',
              kind: 'app-screen',
              slice: { feature: 'train-link/contracts', screen: 'contracts' },
              analytics: 'app.train-link.contracts.view',
            },
            network: {
              path: 'network',
              kind: 'app-screen',
              slice: { feature: 'train-link/network', screen: 'network' },
              analytics: 'app.train-link.network.view',
            },
            payments: {
              path: 'payments',
              kind: 'app-screen',
              slice: { feature: 'train-link/payments', screen: 'payments' },
              analytics: 'app.train-link.payments.view',
            },
            proposals: {
              path: 'proposals',
              kind: 'app-screen',
              slice: { feature: 'train-link/proposals', screen: 'proposals' },
              analytics: 'app.train-link.proposals.view',
            },
            reviews: {
              path: 'reviews',
              kind: 'app-screen',
              slice: { feature: 'train-link/reviews', screen: 'reviews' },
              analytics: 'app.train-link.reviews.view',
            },
          },
        },
      },
    },

    // ---------------------------------------------------------------- landing (public marketing)
    landing: {
      prefix: '',
      meta: { layout: 'landing' },
      pages: {
        // NOTA: las pages de marketing/legal se renderizan desde `app/(landing)/`,
        // no desde `features/`. Por eso llevan `kind` pero NO `slice` (no hay un
        // trío view/container/view-props bajo `features/`). El guard las reporta
        // como "marketing/legal sin slice (view en app/(landing))" — nota suave,
        // no un hard gap. La excepción es `siku`, que SÍ tiene feature propia.
        home: {
          path: '',
          kind: 'marketing',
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
          kind: 'marketing',
          analytics: 'landing.pricing.view',
          meta: { sitemap: true, sitemapPriority: 0.9 },
        },
        trainingpeaksAlternative: {
          path: 'trainingpeaks-alternative',
          kind: 'marketing',
          analytics: 'landing.trainingpeaks-alternative.view',
          meta: { sitemap: true, sitemapPriority: 0.8 },
        },
        features: {
          path: 'features',
          kind: 'marketing',
          analytics: 'landing.features.view',
          meta: {
            sitemap: true,
            sitemapPriority: 0.9,
            figmaFrame: 'PAGE-R001.C003-features-default',
          },
        },
        faq: {
          path: 'faq',
          kind: 'marketing',
          analytics: 'landing.faq.view',
          meta: { sitemap: true, figmaFrame: 'PAGE-R001.C004-faq-default' },
        },
        company: {
          path: 'company',
          kind: 'marketing',
          analytics: 'landing.company.view',
          meta: { sitemap: true },
        },
        contact: {
          path: 'contact',
          kind: 'marketing',
          analytics: 'landing.contact.view',
          meta: { sitemap: true },
        },
        support: {
          path: 'support',
          kind: 'marketing',
          analytics: 'landing.support.view',
          meta: { sitemap: true },
        },
        blog: {
          path: 'blog',
          kind: 'marketing',
          analytics: 'landing.blog.view',
          meta: { sitemap: true },
          // Las tres hijas del blog existen en disco desde que entro la feature
          // (app/(landing)/blog/[slug], /category/[categorySlug], /author/[authorSlug])
          // pero NO estaban declaradas aqui, que es el SSoT del routing. Consecuencia:
          // el codigo construia `/blog/${slug}` a mano en cinco sitios y el guard B9
          // rechazaba TODO push del repo, tambien el de quien no habia tocado el blog.
          children: {
            bySlug: {
              path: '[slug]',
              params: ['slug'],
              kind: 'marketing',
              analytics: 'landing.blog.view',
            },
            category: {
              path: 'category',
              kind: 'marketing',
              analytics: 'landing.blog.view',
              children: {
                bySlug: {
                  path: '[categorySlug]',
                  params: ['categorySlug'],
                  kind: 'marketing',
                  analytics: 'landing.blog.view',
                },
              },
            },
            author: {
              path: 'author',
              kind: 'marketing',
              analytics: 'landing.blog.view',
              children: {
                bySlug: {
                  path: '[authorSlug]',
                  params: ['authorSlug'],
                  kind: 'marketing',
                  analytics: 'landing.blog.view',
                },
              },
            },
          },
        },
        cases: {
          path: 'cases',
          kind: 'marketing',
          analytics: 'landing.cases.view',
          meta: { sitemap: true },
        },
        press: {
          path: 'press',
          kind: 'marketing',
          analytics: 'landing.press.view',
          meta: { sitemap: true },
        },
        careers: {
          path: 'careers',
          kind: 'marketing',
          analytics: 'landing.careers.view',
          meta: { sitemap: true },
        },
        // Landing de monitorización (`app/(landing)/monitoring/page.tsx`). Llegó con la
        // integración de beta SIN declarar y dejó el gate `sitemap:audit` en rojo, que
        // bloquea el push de TODO el equipo: una página pública que el registry no
        // conoce es una página que el crawler no encuentra. No confundir con
        // `/monitoring` de (app), que es el nodo privado de dispositivos.
        monitoringLanding: {
          path: 'monitoring',
          kind: 'marketing',
          analytics: 'landing.monitoring.view',
          meta: { sitemap: true, sitemapPriority: 0.8 },
        },
        // sitemap:false — la página /siku (marketing) aún no existe (detectado por
        // sitemap-audit, TV-564). Listarla daría un 404 al crawler. Re-añadir
        // meta.sitemap al crear la página.
        // PENDIENTE BUILD: no confundir con `packages/siku` (el motor IA, SIKU_SPEC.md) —
        // esta es la landing marketing. Sin slice a propósito: declarar
        // `slice: { feature: 'siku', screen: 'siku' }` generaba un hard gap FALSO
        // ("falta view/container") cuando en realidad la pantalla simplemente no está
        // construida todavía. Al crear el trío view/container/view-props bajo
        // `features/siku-landing/components/` (o el nombre de feature que se elija),
        // re-añadir el slice (y meta.sitemap) aquí.
        siku: {
          path: 'siku',
          kind: 'marketing',
          analytics: 'landing.siku.view',
        },
        // LANDING DEL ENLACE DE INVITACIÓN. Resuelve el token SIN SESIÓN y enseña quién
        // invita, a qué y con qué alcance ANTES de pedir registro.
        //
        // Vive en el módulo `landing` y no en `app` por una razón de middleware, no de
        // estética: `app` declara `requiresAuth` a nivel de módulo, así que colgarla de ahí
        // mandaría al login a la única persona para la que existe esta pantalla —la que
        // todavía no tiene cuenta—. Y tampoco en `auth`, cuyo módulo entra en AUTH_PATHS:
        // ahí un usuario CON sesión que pulsa el enlace acabaría rebotado a Inicio.
        //
        // El nodo padre `invite` no tiene página propia: es sólo el segmento contenedor,
        // por eso va como `static` sin slice.
        invite: {
          path: 'invite',
          kind: 'static',
          analytics: 'landing.invite.view',
          meta: { backendConsumers: ['email-invite'] },
          children: {
            byToken: {
              path: '[token]',
              params: ['token'],
              // `app-screen` y no `marketing`: tiene datos propios (contrato + mock) y el
              // gate de slice debe exigírselos. El `kind` clasifica la PANTALLA; el módulo
              // decide el layout y la protección.
              kind: 'app-screen',
              slice: { feature: 'invitations', screen: 'invitation-landing' },
              analytics: 'landing.invite.token.view',
              meta: { backendConsumers: ['email-invite'] },
            },
          },
        },
        legal: {
          path: 'legal',
          kind: 'legal',
          children: {
            terms: {
              path: 'terms',
              kind: 'legal',
              meta: { sitemap: true, sitemapChangeFreq: 'yearly' },
            },
            privacy: {
              path: 'privacy',
              kind: 'legal',
              meta: { sitemap: true, sitemapChangeFreq: 'yearly' },
            },
            cookies: {
              path: 'cookies',
              kind: 'legal',
              meta: { sitemap: true, sitemapChangeFreq: 'yearly' },
            },
            notice: {
              path: 'notice',
              kind: 'legal',
              meta: { sitemap: true, sitemapChangeFreq: 'yearly' },
            },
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
      // NOTA: los slugs de ruta están en inglés (welcome/sports/level/…) pero las
      // views físicas conservan nombres en español (step-bienvenida/step-deportes/…).
      // El `slice.screen` ancla al nombre FÍSICO del fichero, no al slug de URL.
      pages: {
        welcome: {
          path: 'welcome',
          kind: 'app-screen',
          slice: { feature: 'onboarding', screen: 'step-bienvenida' },
          analytics: 'onboarding.welcome.view',
        },
        sports: {
          path: 'sports',
          kind: 'app-screen',
          slice: { feature: 'onboarding', screen: 'step-deportes' },
          analytics: 'onboarding.sports.view',
        },
        level: {
          path: 'level',
          kind: 'app-screen',
          slice: { feature: 'onboarding', screen: 'step-nivel' },
          analytics: 'onboarding.level.view',
        },
        goals: {
          path: 'goals',
          kind: 'app-screen',
          slice: { feature: 'onboarding', screen: 'step-objetivos' },
          analytics: 'onboarding.goals.view',
        },
        profile: {
          path: 'profile',
          kind: 'app-screen',
          slice: { feature: 'onboarding', screen: 'step-perfil' },
          analytics: 'onboarding.profile.view',
        },
        preferences: {
          path: 'preferences',
          kind: 'app-screen',
          slice: { feature: 'onboarding', screen: 'step-preferencias' },
          analytics: 'onboarding.preferences.view',
        },
        // Ramas por intent elegido en el Paso 2 del registro (¿Cuál es tu enfoque?):
        // athlete → welcome (R004) · pro → pro (R005) · business → business (R006).
        pro: {
          path: 'pro',
          kind: 'app-screen',
          slice: { feature: 'onboarding', screen: 'pro-welcome' },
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
              meta: {
                figmaFrame: 'PAGE-R005.C004-onboarding-pro-verify-identity',
              },
            },
            verifyProcessing: {
              path: 'verify-processing',
              analytics: 'onboarding.pro.verify-processing.view',
              meta: {
                figmaFrame: 'PAGE-R005.C005-onboarding-pro-verify-processing',
              },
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
              meta: {
                figmaFrame: 'PAGE-R005.C008-onboarding-pro-session-tour',
              },
            },
            inviteAthlete: {
              path: 'invite-athlete',
              analytics: 'onboarding.pro.invite-athlete.view',
              meta: {
                figmaFrame: 'PAGE-R005.C009-onboarding-pro-invite-athlete',
              },
            },
          },
        },
        business: {
          path: 'business',
          kind: 'app-screen',
          slice: { feature: 'onboarding', screen: 'org-tipo' },
          analytics: 'onboarding.business.view',
          meta: { figmaFrame: 'PAGE-R006.C001-onboarding-org-tipo' },
        },
      },
    },
  },

  external: {
    docs: 'https://docs.trainingview.es',
    status: 'https://status.trainingview.es',
    support: 'mailto:soporte@trainingview.es',
    github: 'https://github.com/TrainingView',
    twitter: 'https://twitter.com/trainingview',
    linkedin: 'https://www.linkedin.com/company/trainingview',
    aieVerdejo: 'https://www.aieverdejoperez.com',
  },
} as const satisfies RoutesConfig;
