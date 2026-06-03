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
  "app.home": "/home",
  "app.feed": "/feed",
  "app.messages": "/messages",
  "app.planning": "/planning",
  "app.planning.calendar": "/planning/calendar",
  "app.planning.activities": "/planning/activities",
  "app.planning.sessions": "/planning/sessions",
  "app.planning.sessions.editor": "/planning/sessions/editor",
  "app.planning.library": "/planning/library",
  "app.planning.seasons": "/planning/seasons",
  "app.planning.performance": "/planning/performance",
  "app.planning.myTeam": "/planning/my-team",
  "app.planning.myCoaches": "/planning/my-coaches",
  "app.settings": "/settings",
  "app.settings.profile": "/settings/profile",
  "app.settings.security": "/settings/security",
  "app.settings.notifications": "/settings/notifications",
  "app.settings.integrations": "/settings/integrations",
  "app.settings.preferences": "/settings/preferences",
  "app.settings.privacy": "/settings/privacy",
  "app.settings.subscription": "/settings/subscription",
  "landing.home": "/",
  "landing.pricing": "/pricing",
  "landing.company": "/company",
  "landing.contact": "/contact",
  "landing.support": "/support",
  "landing.blog": "/blog",
  "landing.cases": "/cases",
  "landing.press": "/press",
  "landing.careers": "/careers",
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
    home: (locale?: Locale) => withLocale("/home", locale),
    feed: (locale?: Locale) => withLocale("/feed", locale),
    messages: (locale?: Locale) => withLocale("/messages", locale),
    planning: Object.assign((locale?: Locale) => withLocale("/planning", locale), {
        calendar: (locale?: Locale) => withLocale("/planning/calendar", locale),
        activities: (locale?: Locale) => withLocale("/planning/activities", locale),
        sessions: Object.assign((locale?: Locale) => withLocale("/planning/sessions", locale), {
            editor: (locale?: Locale) => withLocale("/planning/sessions/editor", locale),
          }),
        library: (locale?: Locale) => withLocale("/planning/library", locale),
        seasons: (locale?: Locale) => withLocale("/planning/seasons", locale),
        performance: (locale?: Locale) => withLocale("/planning/performance", locale),
        myTeam: (locale?: Locale) => withLocale("/planning/my-team", locale),
        myCoaches: (locale?: Locale) => withLocale("/planning/my-coaches", locale),
      }),
    settings: Object.assign((locale?: Locale) => withLocale("/settings", locale), {
        profile: (locale?: Locale) => withLocale("/settings/profile", locale),
        security: (locale?: Locale) => withLocale("/settings/security", locale),
        notifications: (locale?: Locale) => withLocale("/settings/notifications", locale),
        integrations: (locale?: Locale) => withLocale("/settings/integrations", locale),
        preferences: (locale?: Locale) => withLocale("/settings/preferences", locale),
        privacy: (locale?: Locale) => withLocale("/settings/privacy", locale),
        subscription: (locale?: Locale) => withLocale("/settings/subscription", locale),
      }),
  },
  landing: {
    home: (locale?: Locale) => withLocale("/", locale),
    pricing: (locale?: Locale) => withLocale("/pricing", locale),
    company: (locale?: Locale) => withLocale("/company", locale),
    contact: (locale?: Locale) => withLocale("/contact", locale),
    support: (locale?: Locale) => withLocale("/support", locale),
    blog: (locale?: Locale) => withLocale("/blog", locale),
    cases: (locale?: Locale) => withLocale("/cases", locale),
    press: (locale?: Locale) => withLocale("/press", locale),
    careers: (locale?: Locale) => withLocale("/careers", locale),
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
export const PROTECTED_PATHS = ["/admin/dashboard","/admin/users","/admin/audit","/admin/moderation","/admin/disputes","/admin/billing","/admin/coupons","/admin/dictionaries","/admin/events","/admin/feature-flags","/admin/i18n","/admin/kb","/admin/kyc","/admin/themes","/home","/feed","/messages","/planning","/planning/calendar","/planning/activities","/planning/sessions","/planning/sessions/editor","/planning/library","/planning/seasons","/planning/performance","/planning/my-team","/planning/my-coaches","/settings","/settings/profile","/settings/security","/settings/notifications","/settings/integrations","/settings/preferences","/settings/privacy","/settings/subscription","/onboarding/intro","/onboarding/profile","/onboarding/sport","/onboarding/goals","/onboarding/zones","/onboarding/integrations","/onboarding/finish"] as const;

/** Paths que requieren rol admin (consumido por middleware). */
export const ADMIN_PATHS = [] as const;

/** Paths del cluster de auth (consumido por middleware). */
export const AUTH_PATHS = ["/auth/login","/auth/login/2fa","/auth/login/2fa/recovery","/auth/login/sso","/auth/login/magic-link","/auth/sign-up","/auth/sign-up/verify","/auth/sign-up/welcome","/auth/sign-up/sso","/auth/recovery","/auth/recovery/confirm","/auth/logout"] as const;
