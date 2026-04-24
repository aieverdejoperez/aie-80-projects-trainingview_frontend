// MSW handlers — map endpoints to JSON fixtures.
// Each handler is tagged with its MOCK-id for traceability.
// Error scenarios are triggered by convention (see per-handler comments).

import { http, HttpResponse } from 'msw';
import loginSuccess from './fixtures/auth/login-success.json';
import loginRequires2fa from './fixtures/auth/login-requires-2fa.json';
import currentUser from './fixtures/auth/current-user.json';
import magicLinkSent from './fixtures/auth/magic-link-sent.json';
import ssoStart from './fixtures/auth/sso-start.json';
import registerSuccess from './fixtures/auth/register-success.json';
import verifyEmailSuccess from './fixtures/auth/verify-email-success.json';
import recoverySent from './fixtures/auth/recovery-sent.json';
import recoveryConfirmSuccess from './fixtures/auth/recovery-confirm-success.json';
import twoFaVerifySuccess from './fixtures/auth/2fa-verify-success.json';

const API = process.env.NEXT_PUBLIC_API_BASE_URL ?? '/api';

// Mock conventions for triggering error scenarios:
//   email starts with "blocked@"   → account_blocked
//   email starts with "wrong@"     → invalid_credentials
//   email starts with "2fa@"       → requires_2fa
//   code "000000"                  → invalid_code
//   code "999999"                  → success

export const handlers = [
  // ─── API-POST-auth-login ─────────────────────────────────────────────
  http.post(`${API}/auth/login`, async ({ request }) => {
    const body = (await request.json()) as { email?: string; password?: string };
    if (!body?.email || !body?.password) {
      return HttpResponse.json({ error: 'invalid_credentials' }, { status: 400 });
    }
    if (body.email.startsWith('wrong@')) {
      return HttpResponse.json({ error: 'invalid_credentials' }, { status: 401 });
    }
    if (body.email.startsWith('blocked@')) {
      return HttpResponse.json(
        { error: 'account_blocked', retry_after_seconds: 900 },
        { status: 429 },
      );
    }
    if (body.email.startsWith('2fa@')) {
      return HttpResponse.json({
        ...loginRequires2fa,
        user: { ...loginRequires2fa.user, email: body.email },
      });
    }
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
  http.post(`${API}/auth/sso/start`, async ({ request }) => {
    const body = (await request.json()) as { provider?: string; intent?: string };
    if (!body?.provider || !body?.intent) {
      return HttpResponse.json({ error: 'oauth_failed' }, { status: 400 });
    }
    return HttpResponse.json({
      ...ssoStart,
      redirect_url: `${ssoStart.redirect_url}&provider=${body.provider}&intent=${body.intent}`,
    });
  }),

  // ─── API-POST-auth-register ──────────────────────────────────────────
  http.post(`${API}/auth/register`, async ({ request }) => {
    const body = (await request.json()) as { email?: string };
    if (!body?.email) {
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

  // ─── API-POST-auth-verify-email ──────────────────────────────────────
  http.post(`${API}/auth/verify-email`, async ({ request }) => {
    const body = (await request.json()) as { email?: string; code?: string };
    if (!body?.code || body.code === '000000') {
      return HttpResponse.json({ error: 'invalid_code' }, { status: 400 });
    }
    return HttpResponse.json({
      ...verifyEmailSuccess,
      user: { ...verifyEmailSuccess.user, email: body.email ?? verifyEmailSuccess.user.email },
    });
  }),

  // ─── API-POST-auth-resend-verification ───────────────────────────────
  http.post(`${API}/auth/resend-verification`, () =>
    HttpResponse.json({ sent: true, cooldown_seconds: 60 }),
  ),

  // ─── API-POST-auth-recovery-request ──────────────────────────────────
  http.post(`${API}/auth/recovery/request`, () => HttpResponse.json(recoverySent)),

  // ─── API-POST-auth-recovery-confirm ──────────────────────────────────
  http.post(`${API}/auth/recovery/confirm`, async ({ request }) => {
    const body = (await request.json()) as { token?: string };
    if (!body?.token || body.token.length < 10) {
      return HttpResponse.json({ error: 'invalid_token' }, { status: 400 });
    }
    if (body.token.startsWith('expired')) {
      return HttpResponse.json({ error: 'token_expired' }, { status: 410 });
    }
    return HttpResponse.json(recoveryConfirmSuccess);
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
];
