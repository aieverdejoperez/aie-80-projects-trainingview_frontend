// MSW handlers — Auth feature (login, logout, current-user, magic-link, sso,
// register, validate-promo, verify-email, recovery, 2fa).
//
// Migrado desde lib/api/mocks/handlers.ts en TV-529.
//
// Convenciones mock para forzar escenarios de error:
//   email starts with "blocked@"   → account_blocked (423)
//   email starts with "wrong@"     → invalid_credentials con counter
//   email starts with "ratelimit@" → too_many_attempts (429)
//   email starts with "2fa@"       → requires_2fa
//   code "000000"                  → invalid_code
//   code "111111" en verify-email  → code_expired (410)
//
// Login attempts counter en memoria: 5 fallos consecutivos → too_many_attempts.

import { ROUTES } from '@/lib/routes/gen';
import { http, HttpResponse } from 'msw';
import twoFaVerifySuccess from './fixtures/2fa-verify-success.json';
import currentUser from './fixtures/current-user.json';
import loginRequires2fa from './fixtures/login-requires-2fa.json';
import loginSuccess from './fixtures/login-success.json';
import magicLinkSent from './fixtures/magic-link-sent.json';
import recoverySent from './fixtures/recovery-sent.json';
import registerSuccess from './fixtures/register-success.json';
import ssoCallbackApple from './fixtures/sso-callback-apple.json';
import ssoCallbackFacebook from './fixtures/sso-callback-facebook.json';
import ssoCallbackGoogle from './fixtures/sso-callback-google.json';
import ssoCallbackMicrosoft from './fixtures/sso-callback-microsoft.json';
import ssoCompleteSuccess from './fixtures/sso-complete-success.json';
import ssoLoginSuccess from './fixtures/sso-login-success.json';
import ssoStart from './fixtures/sso-start.json';

const API = process.env.NEXT_PUBLIC_API_BASE_URL ?? '/api';

const loginAttempts = new Map<string, number>();
const MAX_ATTEMPTS_BEFORE_RATELIMIT = 5;

export const authHandlers = [
  // ─── API-POST-auth-login ─────────────────────────────────────────────
  http.post(`${API}/auth/login`, async ({ request }) => {
    const body = (await request.json()) as { email?: string; password?: string };
    if (!body?.email || !body?.password) {
      return HttpResponse.json({ error: 'invalid_credentials' }, { status: 400 });
    }
    const emailLc = body.email.toLowerCase();

    if (emailLc.startsWith('blocked@')) {
      return HttpResponse.json(
        { error: 'account_blocked', retry_after_seconds: 900 },
        { status: 423 },
      );
    }

    if (emailLc.startsWith('ratelimit@')) {
      return HttpResponse.json(
        { error: 'too_many_attempts', retry_after_seconds: 60 },
        { status: 429 },
      );
    }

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
        {
          error: 'invalid_credentials',
          attempts: current,
          max_attempts: MAX_ATTEMPTS_BEFORE_RATELIMIT,
        },
        { status: 401 },
      );
    }

    if (emailLc.startsWith('2fa@')) {
      loginAttempts.delete(emailLc);
      // Reto 2FA: formato challenge (mock-only). El backend real aún no señala 2FA.
      return HttpResponse.json(loginRequires2fa);
    }

    loginAttempts.delete(emailLc);
    // Sesión válida: formato canónico del backend (AuthSessionResponse, 5 campos).
    // El email no se refleja en la respuesta (el backend de login tampoco lo
    // devuelve; el perfil llega por /auth/me).
    return HttpResponse.json(loginSuccess);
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
    return HttpResponse.json(magicLinkSent);
  }),

  // ─── API-POST-auth-sso-start ─────────────────────────────────────────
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
    const target = body.intent === 'register' ? ROUTES.auth.signUp.sso() : ROUTES.auth.login.sso();
    return HttpResponse.json({
      ...ssoStart,
      redirect_url: `${target}?${params.toString()}`,
    });
  }),

  // ─── API-POST-auth-sso-callback ──────────────────────────────────────
  http.post(`${API}/auth/sso/callback`, async ({ request }) => {
    const body = (await request.json()) as {
      provider?: 'google' | 'apple' | 'microsoft' | 'facebook';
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
      facebook: ssoCallbackFacebook,
    } as const;

    if (intent === 'login') {
      if (body.code.includes('noaccount_') || body.code.startsWith('noaccount_')) {
        const profileFixture = providerFixtures[body.provider];
        return HttpResponse.json({
          status: 'no_account',
          signup_token: profileFixture.signup_token,
          provider_profile: profileFixture.provider_profile,
        });
      }
      // Conflicto: el email del provider ya tiene cuenta con password → vincular
      // (Figma 9397:119). Trigger dev: code que incluye 'conflict_'.
      if (body.code.includes('conflict_')) {
        const profileFixture = providerFixtures[body.provider];
        return HttpResponse.json({
          status: 'email_conflict',
          provider_profile: profileFixture.provider_profile,
          link_token: `mock_sso_link_token_${body.provider}_0123456789`,
        });
      }
      // Acceso cancelado (Figma 9397:164) — cerró el popup, recuperable.
      if (body.code.includes('cancelled_')) {
        return HttpResponse.json({ status: 'error', reason: 'access_cancelled' }, { status: 200 });
      }
      // Permisos denegados (Figma 9397:209) — rechazó nombre/email.
      if (body.code.includes('denied_')) {
        return HttpResponse.json(
          { status: 'error', reason: 'permissions_denied' },
          { status: 200 },
        );
      }
      if (body.code.includes('2fa_')) {
        return HttpResponse.json({
          ...ssoLoginSuccess,
          requires_2fa: true,
          // H4 (TV-673): el mock emite un challenge_token dedicado (single-use, ≥10 chars)
          // en vez de que el FE reutilice el access token en la URL. El backend real debe
          // poblarlo cuando requires_2fa=true (TV-679).
          challenge_token: 'sso_2fa_challenge_mock_0123456789',
        });
      }
      const profileFixture = providerFixtures[body.provider];
      return HttpResponse.json({
        ...ssoLoginSuccess,
        user: {
          ...ssoLoginSuccess.user,
          email: profileFixture.provider_profile.email,
          display_name:
            profileFixture.provider_profile.full_name ?? ssoLoginSuccess.user.display_name,
        },
      });
    }

    return HttpResponse.json(providerFixtures[body.provider]);
  }),

  // ─── API-POST-auth-sso-link ──────────────────────────────────────────
  // Confirma la vinculación del provider a una cuenta existente (Figma 9397:119
  // → 9397:249). Valida link_token y devuelve la sesión iniciada (logged_in).
  http.post(`${API}/auth/sso/link`, async ({ request }) => {
    const body = (await request.json()) as { provider?: string; link_token?: string };
    if (!body?.provider || !body?.link_token || body.link_token.length < 10) {
      return HttpResponse.json({ error: 'invalid_link_token' }, { status: 400 });
    }
    return HttpResponse.json(ssoLoginSuccess);
  }),

  // ─── API-POST-auth-sso-complete ──────────────────────────────────────
  http.post(`${API}/auth/sso/complete`, async ({ request }) => {
    const body = (await request.json()) as {
      signup_token?: string;
      username?: string;
      full_name?: string;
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
      user: {
        ...ssoCompleteSuccess.user,
        display_name: body.full_name ?? body.username,
      },
    });
  }),

  // ─── API-POST-auth-register ──────────────────────────────────────────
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
  http.post(`${API}/auth/verify-email`, async ({ request }) => {
    const body = (await request.json()) as { email?: string; code?: string };
    if (!body?.code || body.code === '000000') {
      return HttpResponse.json({ error: 'invalid_code' }, { status: 400 });
    }
    if (body.code === '111111') {
      return HttpResponse.json({ error: 'code_expired' }, { status: 410 });
    }
    // 2FA verificado → sesión válida (formato canónico AuthSessionResponse).
    return HttpResponse.json(loginSuccess);
  }),

  // ─── API-POST-auth-resend-verification ───────────────────────────────
  http.post(`${API}/auth/resend-verification`, () =>
    HttpResponse.json({ sent: true, cooldown_seconds: 60 }),
  ),

  // ─── API-POST-auth-recovery-request ──────────────────────────────────
  http.post(`${API}/auth/forgot-password`, () => HttpResponse.json(recoverySent)),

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
];
