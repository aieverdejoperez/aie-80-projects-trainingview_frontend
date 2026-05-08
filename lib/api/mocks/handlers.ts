// MSW handlers — map endpoints to JSON fixtures.
// Each handler is tagged with its MOCK-id for traceability.
// Error scenarios are triggered by convention (see per-handler comments).

import { http, HttpResponse } from 'msw';
import { adminAuthHandlers } from './admin-handlers';
import { accountHandlers } from './account-handlers';
import loginSuccess from './fixtures/auth/login-success.json';
import loginRequires2fa from './fixtures/auth/login-requires-2fa.json';
import currentUser from './fixtures/auth/current-user.json';
import magicLinkSent from './fixtures/auth/magic-link-sent.json';
import ssoStart from './fixtures/auth/sso-start.json';
import ssoCallbackGoogle from './fixtures/auth/sso-callback-google.json';
import ssoCallbackApple from './fixtures/auth/sso-callback-apple.json';
import ssoCallbackMicrosoft from './fixtures/auth/sso-callback-microsoft.json';
import ssoCompleteSuccess from './fixtures/auth/sso-complete-success.json';
import ssoLoginSuccess from './fixtures/auth/sso-login-success.json';
import registerSuccess from './fixtures/auth/register-success.json';
import recoverySent from './fixtures/auth/recovery-sent.json';
import twoFaVerifySuccess from './fixtures/auth/2fa-verify-success.json';
import onboardingProgressEmpty from './fixtures/onboarding/progress-empty.json';
import onboardingSaveStep from './fixtures/onboarding/save-step-success.json';
import onboardingSkip from './fixtures/onboarding/skip-success.json';
import onboardingSkipStep from './fixtures/onboarding/skip-step-success.json';
import onboardingComplete from './fixtures/onboarding/complete-success.json';
import onboardingOauthGarmin from './fixtures/onboarding/oauth-start-garmin.json';

const API = process.env.NEXT_PUBLIC_API_BASE_URL ?? '/api';

// Mock conventions for triggering error scenarios:
//   email starts with "blocked@"   → account_blocked (locked, requires unlock email)
//   email starts with "wrong@"     → invalid_credentials con counter de intentos
//   email starts with "ratelimit@" → too_many_attempts (429 con retry_after_seconds)
//   email starts with "2fa@"       → requires_2fa
//   code "000000"                  → invalid_code
//   code "expired" en verify-email → code_expired (410)
//   code "999999"                  → success
//
// Login attempts counter: en memoria, por email. 5 fallos consecutivos → too_many_attempts.

// Counter en memoria de intentos fallidos consecutivos por email
const loginAttempts = new Map<string, number>();
const MAX_ATTEMPTS_BEFORE_RATELIMIT = 5;

export const handlers = [
  // ─── API-POST-auth-login ─────────────────────────────────────────────
  http.post(`${API}/auth/login`, async ({ request }) => {
    const body = (await request.json()) as { email?: string; password?: string };
    if (!body?.email || !body?.password) {
      return HttpResponse.json({ error: 'invalid_credentials' }, { status: 400 });
    }
    const emailLc = body.email.toLowerCase();

    // Lockout permanente (cuenta bloqueada por seguridad)
    if (emailLc.startsWith('blocked@')) {
      return HttpResponse.json(
        { error: 'account_blocked', retry_after_seconds: 900 },
        { status: 423 },
      );
    }

    // Rate-limit forzado (429)
    if (emailLc.startsWith('ratelimit@')) {
      return HttpResponse.json(
        { error: 'too_many_attempts', retry_after_seconds: 60 },
        { status: 429 },
      );
    }

    // Credenciales incorrectas con counter
    if (emailLc.startsWith('wrong@')) {
      const current = (loginAttempts.get(emailLc) ?? 0) + 1;
      loginAttempts.set(emailLc, current);
      if (current >= MAX_ATTEMPTS_BEFORE_RATELIMIT) {
        loginAttempts.delete(emailLc);
        return HttpResponse.json(
          { error: 'too_many_attempts', retry_after_seconds: 60, attempts: current },
          { status: 429 },
        );
      }
      return HttpResponse.json(
        { error: 'invalid_credentials', attempts: current, max_attempts: MAX_ATTEMPTS_BEFORE_RATELIMIT },
        { status: 401 },
      );
    }

    // 2FA required
    if (emailLc.startsWith('2fa@')) {
      loginAttempts.delete(emailLc);
      return HttpResponse.json({
        ...loginRequires2fa,
        user: { ...loginRequires2fa.user, email: body.email },
      });
    }

    // Login OK
    loginAttempts.delete(emailLc);
    return HttpResponse.json({
      ...loginSuccess,
      user: { ...loginSuccess.user, email: body.email },
    });
  }),

  // ─── API-POST-auth-logout ────────────────────────────────────────────
  http.post(`${API}/auth/logout`, () => HttpResponse.json({ ok: true })),

  // ─── API-GET-auth-current-user ───────────────────────────────────────
  http.get(`${API}/auth/me`, () => HttpResponse.json(currentUser)),

  // ─── API-POST-auth-magic-link ────────────────────────────────────────
  http.post(`${API}/auth/magic-link`, async ({ request }) => {
    const body = (await request.json()) as { email?: string };
    if (!body?.email) {
      return HttpResponse.json({ error: 'invalid_credentials' }, { status: 400 });
    }
    // Anti-enum: always return same response regardless of account existence.
    return HttpResponse.json(magicLinkSent);
  }),

  // ─── API-POST-auth-sso-start ─────────────────────────────────────────
  // Mock: redirige a un endpoint local (callback simulado) en lugar del provider real
  // para que el flujo se mantenga en localhost durante dev. En prod backend devuelve la
  // URL OAuth real (accounts.google.com / appleid.apple.com / login.microsoftonline.com).
  // - intent='register' → /register/sso (flujo SSO callback + completion)
  // - intent='login'    → /login/sso (flujo SSO callback + redirect /inicio o no_account CTA)
  http.post(`${API}/auth/sso/start`, async ({ request }) => {
    const body = (await request.json()) as {
      provider?: string;
      intent?: string;
      initial_intent?: string;
    };
    if (!body?.provider || !body?.intent) {
      return HttpResponse.json({ error: 'oauth_failed' }, { status: 400 });
    }
    const params = new URLSearchParams({
      sso_mock: 'true',
      provider: body.provider,
      intent: body.intent,
      code: `mock_oauth_code_${Date.now()}`,
      state: ssoStart.state,
    });
    if (body.initial_intent) params.set('initial_intent', body.initial_intent);
    const target = body.intent === 'register' ? '/register/sso' : '/login/sso';
    return HttpResponse.json({
      ...ssoStart,
      redirect_url: `${target}?${params.toString()}`,
    });
  }),

  // ─── API-POST-auth-sso-callback ──────────────────────────────────────
  // R002.C009 (register) + R002.C010 (login) — exchange OAuth code → user profile.
  // Trigger errors (independientes de intent):
  //   code "fail_*"     → oauth_failed (401)
  //   code "expired_*"  → token_expired (410)
  //   state == "wrong_state" → state_mismatch (400)
  //
  // intent-aware paths:
  //   intent='register' (default) + provider → needs_completion (provider profile + signup_token)
  //   intent='login' default → logged_in (sesión inmediata, mock existing user)
  //   intent='login' + code "noaccount_*" → no_account (offer to register)
  //   intent='login' + code "2fa_*" → logged_in con requires_2fa=true
  http.post(`${API}/auth/sso/callback`, async ({ request }) => {
    const body = (await request.json()) as {
      provider?: 'google' | 'apple' | 'microsoft';
      code?: string;
      state?: string;
      intent?: 'login' | 'register';
    };
    if (!body?.provider || !body?.code || !body?.state) {
      return HttpResponse.json({ status: 'error', reason: 'oauth_failed' }, { status: 400 });
    }
    if (body.state === 'wrong_state') {
      return HttpResponse.json({ status: 'error', reason: 'state_mismatch' }, { status: 400 });
    }
    if (body.code.startsWith('expired_')) {
      return HttpResponse.json({ status: 'error', reason: 'token_expired' }, { status: 410 });
    }
    if (body.code.startsWith('fail_')) {
      return HttpResponse.json({ status: 'error', reason: 'oauth_failed' }, { status: 401 });
    }

    const intent = body.intent ?? 'register';
    const providerFixtures = {
      google: ssoCallbackGoogle,
      apple: ssoCallbackApple,
      microsoft: ssoCallbackMicrosoft,
    } as const;

    if (intent === 'login') {
      // login + code prefix → no_account: usuario no tiene cuenta con ese provider.
      if (body.code.includes('noaccount_') || body.code.startsWith('noaccount_')) {
        const profileFixture = providerFixtures[body.provider];
        return HttpResponse.json({
          status: 'no_account',
          signup_token: profileFixture.signup_token,
          provider_profile: profileFixture.provider_profile,
        });
      }
      // login + code prefix → 2FA required.
      if (body.code.includes('2fa_')) {
        return HttpResponse.json({
          ...ssoLoginSuccess,
          requires_2fa: true,
        });
      }
      // Default login: existing user, sesión OK.
      const profileFixture = providerFixtures[body.provider];
      return HttpResponse.json({
        ...ssoLoginSuccess,
        user: {
          ...ssoLoginSuccess.user,
          email: profileFixture.provider_profile.email,
          display_name: profileFixture.provider_profile.full_name ?? ssoLoginSuccess.user.display_name,
        },
      });
    }

    // intent === 'register' (default)
    return HttpResponse.json(providerFixtures[body.provider]);
  }),

  // ─── API-POST-auth-sso-complete ──────────────────────────────────────
  // R002.C009 — finaliza registro tras SSO callback. Backend: crea user +
  // user_role_assignments(role='athlete') (RN-A-000) + cookie sesión.
  http.post(`${API}/auth/sso/complete`, async ({ request }) => {
    const body = (await request.json()) as {
      signup_token?: string;
      username?: string;
      accepted_terms?: boolean;
      accepted_privacy?: boolean;
    };
    if (!body?.signup_token || !body?.username) {
      return HttpResponse.json({ error: 'invalid_credentials' }, { status: 400 });
    }
    if (!body.accepted_terms || !body.accepted_privacy) {
      return HttpResponse.json({ error: 'invalid_credentials' }, { status: 400 });
    }
    return HttpResponse.json({
      ...ssoCompleteSuccess,
      user: { ...ssoCompleteSuccess.user, display_name: body.username },
    });
  }),

  // ─── API-POST-auth-register ──────────────────────────────────────────
  // R002.C006 — registro Step 1. Mock por defecto: cualquier email + password >=8 OK.
  // Trigger error: `exists@*` → 409 email_already_registered.
  http.post(`${API}/auth/register`, async ({ request }) => {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
      username?: string;
      initial_intent?: 'athlete' | 'pro' | 'business';
    };
    if (!body?.email || !body?.password) {
      return HttpResponse.json({ error: 'invalid_credentials' }, { status: 400 });
    }
    if (body.email.startsWith('exists@')) {
      return HttpResponse.json({ error: 'email_already_registered' }, { status: 409 });
    }
    return HttpResponse.json({
      ...registerSuccess,
      email: body.email,
    });
  }),

  // ─── API-POST-auth-validate-promo ────────────────────────────────────
  // R002.C006 — validación inline cupón/licencia. Mock conventions:
  //   coupon "TVPRO*"  → valid  20% / 3 cycles
  //   coupon "TV50"    → valid  50% / 1 cycle
  //   license "FREE*"  → valid  plan_unlocked='free'
  //   license "CLUB*"  → valid  plan_unlocked='club_basic'
  //   "*EXPIRED*"      → invalid expired
  //   "*USED*"         → invalid used
  //   resto            → invalid not_found
  http.post(`${API}/auth/validate-promo`, async ({ request }) => {
    const body = (await request.json()) as { code?: string; type?: 'coupon' | 'license' };
    if (!body?.code || !body?.type) {
      return HttpResponse.json({ valid: false, reason: 'not_found' });
    }
    const upper = body.code.toUpperCase();
    if (upper.includes('EXPIRED')) return HttpResponse.json({ valid: false, reason: 'expired' });
    if (upper.includes('USED')) return HttpResponse.json({ valid: false, reason: 'used' });

    if (body.type === 'coupon') {
      if (upper.startsWith('TVPRO')) {
        return HttpResponse.json({
          valid: true,
          type: 'coupon',
          discount_percent: 20,
          cycles: 3,
          label: '20% de descuento durante 3 meses',
          expires_at: '2027-04-25T00:00:00.000Z',
        });
      }
      if (upper === 'TV50') {
        return HttpResponse.json({
          valid: true,
          type: 'coupon',
          discount_percent: 50,
          cycles: 1,
          label: '50% de descuento en el primer mes',
          expires_at: '2026-12-31T00:00:00.000Z',
        });
      }
      return HttpResponse.json({ valid: false, reason: 'not_found' });
    }
    // type === 'license'
    if (upper.startsWith('FREE')) {
      return HttpResponse.json({
        valid: true,
        type: 'license',
        plan_unlocked: 'free',
        label: 'Acceso gratuito permanente',
        expires_at: '2099-12-31T00:00:00.000Z',
      });
    }
    if (upper.startsWith('CLUB')) {
      return HttpResponse.json({
        valid: true,
        type: 'license',
        plan_unlocked: 'club_basic',
        label: 'Plan Club Basic activado',
        expires_at: '2027-04-25T00:00:00.000Z',
      });
    }
    return HttpResponse.json({ valid: false, reason: 'not_found' });
  }),

  // ─── API-POST-auth-verify-email ──────────────────────────────────────
  // Convención mock:
  //   "000000" → invalid_code (400)
  //   "111111" → code_expired (410) — diferenciado para R002.C020 redesign
  //   resto    → success
  http.post(`${API}/auth/verify-email`, async ({ request }) => {
    const body = (await request.json()) as { email?: string; code?: string };
    if (!body?.code || body.code === '000000') {
      return HttpResponse.json({ error: 'invalid_code' }, { status: 400 });
    }
    if (body.code === '111111') {
      return HttpResponse.json({ error: 'code_expired' }, { status: 410 });
    }
    return HttpResponse.json({
      ...loginSuccess,
      user: { ...loginSuccess.user, email: body.email ?? loginSuccess.user.email },
    });
  }),

  // ─── API-POST-auth-resend-verification ───────────────────────────────
  http.post(`${API}/auth/resend-verification`, () =>
    HttpResponse.json({ sent: true, cooldown_seconds: 60 }),
  ),

  // ─── API-POST-auth-recovery-request ──────────────────────────────────
  http.post(`${API}/auth/forgot-password`, () => HttpResponse.json(recoverySent)),

  // ─── API-POST-auth-recovery-confirm ──────────────────────────────────
  http.post(`${API}/auth/reset-password`, async ({ request }) => {
    const body = (await request.json()) as {
      email?: string;
      temporary_password?: string;
      new_password?: string;
    };
    if (!body?.email || !body?.temporary_password || !body?.new_password) {
      return HttpResponse.json({ error: 'invalid_recovery_secret' }, { status: 400 });
    }
    if (body.temporary_password.startsWith('expired')) {
      return HttpResponse.json({ error: 'invalid_recovery_secret' }, { status: 400 });
    }
    return HttpResponse.json({ success: true });
  }),

  // ─── API-POST-auth-2fa-verify ────────────────────────────────────────
  http.post(`${API}/auth/2fa/verify`, async ({ request }) => {
    const body = (await request.json()) as { code?: string };
    if (!body?.code || body.code === '000000') {
      return HttpResponse.json({ error: 'invalid_code' }, { status: 400 });
    }
    return HttpResponse.json(twoFaVerifySuccess);
  }),

  // ─── API-POST-auth-2fa-recovery ──────────────────────────────────────
  http.post(`${API}/auth/2fa/recovery`, async ({ request }) => {
    const body = (await request.json()) as { recovery_code?: string };
    if (!body?.recovery_code || body.recovery_code.length < 8) {
      return HttpResponse.json({ error: 'invalid_code' }, { status: 400 });
    }
    return HttpResponse.json(twoFaVerifySuccess);
  }),

  // ═══════════════════════════════════════════════════════════════════════
  // R004 — ONBOARDING ATLETA
  // ═══════════════════════════════════════════════════════════════════════

  // ─── API-GET-onboarding-progress ─────────────────────────────────────
  http.put(`${API}/users/me/profile`, async ({ request }) => {
    const body = (await request.json()) as {
      first_name?: string;
      last_name?: string;
      birthdate?: string;
      phone?: string | null;
      avatar_url?: string | null;
      time_zone?: string;
    };
    if (!body?.first_name || !body?.last_name || !body?.birthdate || !body?.time_zone) {
      return HttpResponse.json({ error: 'invalid_credentials' }, { status: 400 });
    }
    return HttpResponse.json({ success: true });
  }),

  http.get(`${API}/onboarding/progress`, () => HttpResponse.json(onboardingProgressEmpty)),

  // ─── API-PUT-onboarding-step/:step ───────────────────────────────────
  // Acepta perfil|deportes|nivel|objetivos|preferencias. El backend real validará Zod
  // por step; el mock siempre devuelve éxito. Awarded badges en perfil + preferencias.
  http.put(`${API}/onboarding/step/:step`, ({ params }) => {
    const step = String(params.step);
    const next: Record<string, string | null> = {
      perfil: 'deportes',
      deportes: 'nivel',
      nivel: 'objetivos',
      objetivos: 'preferencias',
      preferencias: null,
    };
    const badges =
      step === 'perfil'
        ? [{ code: 'profile_complete', points: 15 }]
        : [];
    return HttpResponse.json({
      ...onboardingSaveStep,
      step,
      next_step: next[step] ?? null,
      awarded_badges: badges,
    });
  }),

  // ─── API-POST-onboarding-skip ────────────────────────────────────────
  http.post(`${API}/onboarding/skip`, () => HttpResponse.json(onboardingSkip)),

  // ─── API-POST-onboarding-skip-step ───────────────────────────────────
  http.post(`${API}/onboarding/skip-step`, async ({ request }) => {
    const body = (await request.json()) as { step?: string };
    const step = body?.step ?? 'deportes';
    const next: Record<string, string | null> = {
      deportes: 'nivel',
      nivel: 'objetivos',
      objetivos: 'preferencias',
      preferencias: null,
    };
    return HttpResponse.json({ ...onboardingSkipStep, step, next_step: next[step] ?? null });
  }),

  // ─── API-POST-onboarding-complete ────────────────────────────────────
  http.post(`${API}/onboarding/complete`, () => HttpResponse.json(onboardingComplete)),

  // ─── API-POST-onboarding-integrations-oauth-start ────────────────────
  http.post(`${API}/onboarding/integrations/oauth-start`, async ({ request }) => {
    const body = (await request.json()) as { provider?: string };
    return HttpResponse.json({
      ...onboardingOauthGarmin,
      redirect_url: `/onboarding/integraciones/callback?provider=${body?.provider ?? 'garmin'}&code=mock-success&state=mock`,
      state: `mock-${body?.provider ?? 'garmin'}-${Date.now().toString(36)}`,
    });
  }),

  // ─── ADMIN AUTH (R025) — handlers separados en admin-handlers.ts ─────
  ...adminAuthHandlers,

  // ─── ACCOUNT (R047-R052) — perfil + seguridad + privacidad + ... ─────
  ...accountHandlers,
];
