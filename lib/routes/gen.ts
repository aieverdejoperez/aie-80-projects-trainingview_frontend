// ============================================================================
// lib/routes/gen.ts
// AUTO-GENERATED por scripts/route-gen.mjs. NO EDITAR A MANO.
// Fuente: lib/routes/config.ts. Regenerar con `bun run routes:gen`.
// ============================================================================

import type { Locale } from '@/lib/i18n/locales';

// ---------------------------------------------------------------------------
// PATHS — strings sin locale prefix. El helper `withLocale` lo añade.
// ---------------------------------------------------------------------------

export const PATHS = {
  "auth.login": "/auth/login",
  "auth.login.twoFa": "/auth/login/2fa",
  "auth.login.twoFa.recovery": "/auth/login/2fa/recovery",
  "auth.login.sso": "/auth/login/sso",
  "auth.login.magicLink": "/auth/login/magic-link",
  "auth.signUp": "/auth/sign-up",
  "auth.signUp.verify": "/auth/sign-up/verify",
  "auth.signUp.welcome": "/auth/sign-up/welcome",
  "auth.signUp.sso": "/auth/sign-up/sso",
  "auth.recovery": "/auth/recovery",
  "auth.recovery.confirm": "/auth/recovery/confirm",
  "auth.logout": "/auth/logout",
  "admin.auth": "/admin/auth",
  "admin.auth.login": "/admin/auth/login",
  "admin.auth.login.twoFa": "/admin/auth/login/2fa",
  "admin.auth.login.locked": "/admin/auth/login/locked",
  "admin.auth.login.recovery": "/admin/auth/login/recovery",
  "admin.dashboard": "/admin/dashboard",
  "admin.users": "/admin/users",
  "admin.audit": "/admin/audit",
  "admin.moderation": "/admin/moderation",
  "admin.disputes": "/admin/disputes",
  "admin.billing": "/admin/billing",
  "admin.coupons": "/admin/coupons",
  "admin.dictionaries": "/admin/dictionaries",
  "admin.events": "/admin/events",
  "admin.featureFlags": "/admin/feature-flags",
  "admin.i18n": "/admin/i18n",
  "admin.kb": "/admin/kb",
  "admin.kyc": "/admin/kyc",
  "admin.themes": "/admin/themes",
  "admin.forbidden": "/admin/forbidden",
  "app.home": "/inicio",
  "app.feed": "/feed",
  "app.messages": "/mensajes",
  "app.planning": "/planning",
  "app.planning.calendar": "/planning/calendario",
  "app.planning.activities": "/planning/actividades",
  "app.planning.sessions": "/planning/sesiones",
  "app.planning.sessions.editor": "/planning/sesiones/editor",
  "app.planning.library": "/planning/biblioteca",
  "app.planning.seasons": "/planning/temporadas",
  "app.planning.performance": "/planning/performance",
  "app.planning.myTeam": "/planning/mi-equipo",
  "app.planning.myCoaches": "/planning/mis-coaches",
  "app.settings": "/settings",
  "app.settings.profile": "/settings/perfil",
  "app.settings.security": "/settings/seguridad",
  "app.settings.notifications": "/settings/notificaciones",
  "app.settings.integrations": "/settings/integraciones",
  "app.settings.preferences": "/settings/preferencias",
  "app.settings.privacy": "/settings/privacidad",
  "app.settings.subscription": "/settings/suscripcion",
  "landing.home": "/",
  "landing.pricing": "/pricing",
  "landing.company": "/empresa",
  "landing.contact": "/contact",
  "landing.support": "/soporte",
  "landing.blog": "/blog",
  "landing.cases": "/casos",
  "landing.press": "/press",
  "landing.careers": "/carreras",
  "landing.siku": "/siku",
  "landing.legal": "/legal",
  "landing.legal.terms": "/legal/terms",
  "landing.legal.privacy": "/legal/privacy",
  "landing.legal.cookies": "/legal/cookies",
  "landing.legal.rgpd": "/legal/rgpd",
  "onboarding.intro": "/onboarding/intro",
  "onboarding.profile": "/onboarding/profile",
  "onboarding.sport": "/onboarding/sport",
  "onboarding.goals": "/onboarding/goals",
  "onboarding.zones": "/onboarding/zones",
  "onboarding.integrations": "/onboarding/integrations",
  "onboarding.finish": "/onboarding/finish",
} as const;

export type PathKey = keyof typeof PATHS;

// ---------------------------------------------------------------------------
// ROUTES — árbol tipado. Hoja = builder function que retorna path absoluto.
// ---------------------------------------------------------------------------

export function withLocale(path: string, locale?: Locale): string {
  if (!locale) return path;
  if (path === '/') return `/${locale}`;
  return `/${locale}${path}`;
}

export const ROUTES = {
  auth: {
    login: Object.assign((locale?: Locale) => withLocale("/auth/login", locale), {
        twoFa: Object.assign((locale?: Locale) => withLocale("/auth/login/2fa", locale), {
            recovery: (locale?: Locale) => withLocale("/auth/login/2fa/recovery", locale),
          }),
        sso: (locale?: Locale) => withLocale("/auth/login/sso", locale),
        magicLink: (locale?: Locale) => withLocale("/auth/login/magic-link", locale),
      }),
    signUp: Object.assign((locale?: Locale) => withLocale("/auth/sign-up", locale), {
        verify: (locale?: Locale) => withLocale("/auth/sign-up/verify", locale),
        welcome: (locale?: Locale) => withLocale("/auth/sign-up/welcome", locale),
        sso: (locale?: Locale) => withLocale("/auth/sign-up/sso", locale),
      }),
    recovery: Object.assign((locale?: Locale) => withLocale("/auth/recovery", locale), {
        confirm: (locale?: Locale) => withLocale("/auth/recovery/confirm", locale),
      }),
    logout: (locale?: Locale) => withLocale("/auth/logout", locale),
  },
  admin: {
    auth: Object.assign((locale?: Locale) => withLocale("/admin/auth", locale), {
        login: Object.assign((locale?: Locale) => withLocale("/admin/auth/login", locale), {
            twoFa: (locale?: Locale) => withLocale("/admin/auth/login/2fa", locale),
            locked: (locale?: Locale) => withLocale("/admin/auth/login/locked", locale),
            recovery: (locale?: Locale) => withLocale("/admin/auth/login/recovery", locale),
          }),
      }),
    dashboard: (locale?: Locale) => withLocale("/admin/dashboard", locale),
    users: (locale?: Locale) => withLocale("/admin/users", locale),
    audit: (locale?: Locale) => withLocale("/admin/audit", locale),
    moderation: (locale?: Locale) => withLocale("/admin/moderation", locale),
    disputes: (locale?: Locale) => withLocale("/admin/disputes", locale),
    billing: (locale?: Locale) => withLocale("/admin/billing", locale),
    coupons: (locale?: Locale) => withLocale("/admin/coupons", locale),
    dictionaries: (locale?: Locale) => withLocale("/admin/dictionaries", locale),
    events: (locale?: Locale) => withLocale("/admin/events", locale),
    featureFlags: (locale?: Locale) => withLocale("/admin/feature-flags", locale),
    i18n: (locale?: Locale) => withLocale("/admin/i18n", locale),
    kb: (locale?: Locale) => withLocale("/admin/kb", locale),
    kyc: (locale?: Locale) => withLocale("/admin/kyc", locale),
    themes: (locale?: Locale) => withLocale("/admin/themes", locale),
    forbidden: (locale?: Locale) => withLocale("/admin/forbidden", locale),
  },
  app: {
    home: (locale?: Locale) => withLocale("/inicio", locale),
    feed: (locale?: Locale) => withLocale("/feed", locale),
    messages: (locale?: Locale) => withLocale("/mensajes", locale),
    planning: Object.assign((locale?: Locale) => withLocale("/planning", locale), {
        calendar: (locale?: Locale) => withLocale("/planning/calendario", locale),
        activities: (locale?: Locale) => withLocale("/planning/actividades", locale),
        sessions: Object.assign((locale?: Locale) => withLocale("/planning/sesiones", locale), {
            editor: (locale?: Locale) => withLocale("/planning/sesiones/editor", locale),
          }),
        library: (locale?: Locale) => withLocale("/planning/biblioteca", locale),
        seasons: (locale?: Locale) => withLocale("/planning/temporadas", locale),
        performance: (locale?: Locale) => withLocale("/planning/performance", locale),
        myTeam: (locale?: Locale) => withLocale("/planning/mi-equipo", locale),
        myCoaches: (locale?: Locale) => withLocale("/planning/mis-coaches", locale),
      }),
    settings: Object.assign((locale?: Locale) => withLocale("/settings", locale), {
        profile: (locale?: Locale) => withLocale("/settings/perfil", locale),
        security: (locale?: Locale) => withLocale("/settings/seguridad", locale),
        notifications: (locale?: Locale) => withLocale("/settings/notificaciones", locale),
        integrations: (locale?: Locale) => withLocale("/settings/integraciones", locale),
        preferences: (locale?: Locale) => withLocale("/settings/preferencias", locale),
        privacy: (locale?: Locale) => withLocale("/settings/privacidad", locale),
        subscription: (locale?: Locale) => withLocale("/settings/suscripcion", locale),
      }),
  },
  landing: {
    home: (locale?: Locale) => withLocale("/", locale),
    pricing: (locale?: Locale) => withLocale("/pricing", locale),
    company: (locale?: Locale) => withLocale("/empresa", locale),
    contact: (locale?: Locale) => withLocale("/contact", locale),
    support: (locale?: Locale) => withLocale("/soporte", locale),
    blog: (locale?: Locale) => withLocale("/blog", locale),
    cases: (locale?: Locale) => withLocale("/casos", locale),
    press: (locale?: Locale) => withLocale("/press", locale),
    careers: (locale?: Locale) => withLocale("/carreras", locale),
    siku: (locale?: Locale) => withLocale("/siku", locale),
    legal: Object.assign((locale?: Locale) => withLocale("/legal", locale), {
        terms: (locale?: Locale) => withLocale("/legal/terms", locale),
        privacy: (locale?: Locale) => withLocale("/legal/privacy", locale),
        cookies: (locale?: Locale) => withLocale("/legal/cookies", locale),
        rgpd: (locale?: Locale) => withLocale("/legal/rgpd", locale),
      }),
  },
  onboarding: {
    intro: (locale?: Locale) => withLocale("/onboarding/intro", locale),
    profile: (locale?: Locale) => withLocale("/onboarding/profile", locale),
    sport: (locale?: Locale) => withLocale("/onboarding/sport", locale),
    goals: (locale?: Locale) => withLocale("/onboarding/goals", locale),
    zones: (locale?: Locale) => withLocale("/onboarding/zones", locale),
    integrations: (locale?: Locale) => withLocale("/onboarding/integrations", locale),
    finish: (locale?: Locale) => withLocale("/onboarding/finish", locale),
  },
} as const;

// ---------------------------------------------------------------------------
// EXTERNAL — URLs fuera del producto (docs, status, social).
// ---------------------------------------------------------------------------

export const EXTERNAL = {
  "docs": "https://docs.trainingview.com",
  "status": "https://status.trainingview.com",
  "support": "mailto:soporte@trainingview.es",
  "github": "https://github.com/TrainingView",
  "twitter": "https://twitter.com/trainingview",
  "linkedin": "https://www.linkedin.com/company/trainingview"
} as const;

// ---------------------------------------------------------------------------
// META — locale config + lista path-keys para middleware/lint.
// ---------------------------------------------------------------------------

export const ROUTING_META = {
  locales: ["es","en","ca","fr","de","it","pt"] as const,
  defaultLocale: "es" as const,
  localePrefix: "always" as const,
} as const;

/** Paths que requieren cookie auth válida (consumido por middleware). */
export const PROTECTED_PATHS = ["/admin/dashboard","/admin/users","/admin/audit","/admin/moderation","/admin/disputes","/admin/billing","/admin/coupons","/admin/dictionaries","/admin/events","/admin/feature-flags","/admin/i18n","/admin/kb","/admin/kyc","/admin/themes"] as const;

/** Paths que requieren rol admin (consumido por middleware). */
export const ADMIN_PATHS = [] as const;
