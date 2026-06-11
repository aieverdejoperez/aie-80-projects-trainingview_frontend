// Test de CONTRATO — auth (spec ejecutable mock ↔ schema).
//
// Regla de oro del repo: el contrato Zod + el mock MSW SON la spec ejecutable
// que el backend (Pedro) implementa. Este test garantiza que cada fixture y
// cada respuesta dinámica del handler MSW parsea contra su response schema —
// si un contrato se endurece o un mock se desalinea, esto rompe ANTES de
// llegar al backend. Patrón: features/train-link/*/contracts/*.contract.test.ts.

import { describe, expect, it } from 'vitest';

import twoFaVerifySuccess from '../mocks/fixtures/2fa-verify-success.json';
import currentUser from '../mocks/fixtures/current-user.json';
import loginRequires2fa from '../mocks/fixtures/login-requires-2fa.json';
import loginSuccess from '../mocks/fixtures/login-success.json';
import magicLinkSent from '../mocks/fixtures/magic-link-sent.json';
import recoveryConfirmSuccess from '../mocks/fixtures/recovery-confirm-success.json';
import recoverySent from '../mocks/fixtures/recovery-sent.json';
import registerSuccess from '../mocks/fixtures/register-success.json';
import ssoCallbackApple from '../mocks/fixtures/sso-callback-apple.json';
import ssoCallbackFacebook from '../mocks/fixtures/sso-callback-facebook.json';
import ssoCallbackGoogle from '../mocks/fixtures/sso-callback-google.json';
import ssoCallbackMicrosoft from '../mocks/fixtures/sso-callback-microsoft.json';
import ssoCompleteSuccess from '../mocks/fixtures/sso-complete-success.json';
import ssoLoginSuccess from '../mocks/fixtures/sso-login-success.json';
import ssoStart from '../mocks/fixtures/sso-start.json';
import verifyEmailSuccess from '../mocks/fixtures/verify-email-success.json';

import {
  Auth2faVerifyResponseSchema,
  AuthCurrentUserResponseSchema,
  AuthLoginResponseSchema,
  AuthMagicLinkResponseSchema,
  AuthRecoveryRequestResponseSchema,
  AuthRegisterResponseSchema,
  AuthResetPasswordWithTokenResponseSchema,
  AuthSsoCallbackRequestSchema,
  AuthSsoCallbackResponseSchema,
  AuthSsoCompleteResponseSchema,
  AuthSsoLinkRequestSchema,
  AuthSsoLinkResponseSchema,
  AuthSsoStartRequestSchema,
  AuthSsoStartResponseSchema,
  AuthVerifyEmailResponseSchema,
} from './index';

// ─── Fixtures golden: cada fixture parsea su response schema ────────────────

describe('contrato auth — fixtures golden', () => {
  const cases: ReadonlyArray<[string, { parse: (v: unknown) => unknown }, unknown]> = [
    ['login-success → AuthLoginResponse', AuthLoginResponseSchema, loginSuccess],
    ['login-requires-2fa → AuthLoginResponse', AuthLoginResponseSchema, loginRequires2fa],
    ['current-user → AuthCurrentUserResponse', AuthCurrentUserResponseSchema, currentUser],
    ['magic-link-sent → AuthMagicLinkResponse', AuthMagicLinkResponseSchema, magicLinkSent],
    [
      'recovery-sent → AuthRecoveryRequestResponse',
      AuthRecoveryRequestResponseSchema,
      recoverySent,
    ],
    [
      'recovery-confirm-success → AuthResetPasswordWithTokenResponse',
      AuthResetPasswordWithTokenResponseSchema,
      recoveryConfirmSuccess,
    ],
    ['register-success → AuthRegisterResponse', AuthRegisterResponseSchema, registerSuccess],
    ['2fa-verify-success → Auth2faVerifyResponse', Auth2faVerifyResponseSchema, twoFaVerifySuccess],
    [
      'verify-email-success → AuthVerifyEmailResponse',
      AuthVerifyEmailResponseSchema,
      verifyEmailSuccess,
    ],
    ['sso-start → AuthSsoStartResponse', AuthSsoStartResponseSchema, ssoStart],
    ['sso-login-success → AuthSsoCallbackResponse', AuthSsoCallbackResponseSchema, ssoLoginSuccess],
    [
      'sso-callback-google → AuthSsoCallbackResponse',
      AuthSsoCallbackResponseSchema,
      ssoCallbackGoogle,
    ],
    [
      'sso-callback-apple → AuthSsoCallbackResponse',
      AuthSsoCallbackResponseSchema,
      ssoCallbackApple,
    ],
    [
      'sso-callback-microsoft → AuthSsoCallbackResponse',
      AuthSsoCallbackResponseSchema,
      ssoCallbackMicrosoft,
    ],
    [
      'sso-callback-facebook → AuthSsoCallbackResponse',
      AuthSsoCallbackResponseSchema,
      ssoCallbackFacebook,
    ],
    [
      'sso-complete-success → AuthSsoCompleteResponse',
      AuthSsoCompleteResponseSchema,
      ssoCompleteSuccess,
    ],
    [
      'sso-login-success → AuthSsoLinkResponse (reuso /sso/link)',
      AuthSsoLinkResponseSchema,
      ssoLoginSuccess,
    ],
  ];

  it.each(cases)('golden: %s parsea sin lanzar', (_label, schema, fixture) => {
    expect(() => schema.parse(fixture)).not.toThrow();
  });
});

// ─── Respuestas DINÁMICAS del handler MSW (no-fixture) ──────────────────────
// Réplica exacta de las formas que construye features/auth/api/mocks/handlers.ts
// para los triggers dev. Si el handler o el schema cambian de forma, esto rompe.

describe('contrato auth/sso — respuestas dinámicas del mock', () => {
  it('email_conflict (trigger conflict_) parsea el callback schema', () => {
    const shape = {
      status: 'email_conflict',
      provider_profile: ssoCallbackGoogle.provider_profile,
      link_token: 'mock_sso_link_token_google_0123456789',
    };
    expect(() => AuthSsoCallbackResponseSchema.parse(shape)).not.toThrow();
  });

  it('no_account (trigger noaccount_) parsea el callback schema', () => {
    const shape = {
      status: 'no_account',
      signup_token: ssoCallbackGoogle.signup_token,
      provider_profile: ssoCallbackGoogle.provider_profile,
    };
    expect(() => AuthSsoCallbackResponseSchema.parse(shape)).not.toThrow();
  });

  it.each([
    'oauth_failed',
    'state_mismatch',
    'token_expired',
    'provider_unavailable',
    'access_cancelled',
    'permissions_denied',
  ])('error reason "%s" parsea el callback schema', (reason) => {
    expect(() => AuthSsoCallbackResponseSchema.parse({ status: 'error', reason })).not.toThrow();
  });

  it('error con reason desconocido LANZA (enum cerrado)', () => {
    expect(() =>
      AuthSsoCallbackResponseSchema.parse({ status: 'error', reason: 'totally_unknown' }),
    ).toThrow();
  });
});

// ─── Request schemas (lo que el backend recibirá) ───────────────────────────

describe('contrato auth/sso — requests', () => {
  it('start: provider fuera del enum lanza', () => {
    expect(() =>
      AuthSsoStartRequestSchema.parse({ provider: 'twitter', intent: 'login' }),
    ).toThrow();
  });

  it('start: válido con los 4 providers', () => {
    for (const provider of ['google', 'apple', 'microsoft', 'facebook']) {
      expect(() => AuthSsoStartRequestSchema.parse({ provider, intent: 'login' })).not.toThrow();
    }
  });

  it('callback: code/state cortos lanzan (min 4)', () => {
    expect(() =>
      AuthSsoCallbackRequestSchema.parse({ provider: 'google', code: 'ab', state: 'mock-state' }),
    ).toThrow();
  });

  it('callback: intent default es register', () => {
    const parsed = AuthSsoCallbackRequestSchema.parse({
      provider: 'google',
      code: 'mock_code_1234',
      state: 'mock-state-1',
    });
    expect(parsed.intent).toBe('register');
  });

  it('link: link_token corto lanza (min 10)', () => {
    expect(() =>
      AuthSsoLinkRequestSchema.parse({ provider: 'google', link_token: 'short' }),
    ).toThrow();
  });

  it('link: válido parsea', () => {
    expect(() =>
      AuthSsoLinkRequestSchema.parse({
        provider: 'google',
        link_token: 'mock_sso_link_token_google_0123456789',
      }),
    ).not.toThrow();
  });
});
