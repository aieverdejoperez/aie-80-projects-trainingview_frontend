// Contract test - auth (mock spec against schema).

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
  AuthSsoStartRequestSchema,
  AuthSsoStartResponseSchema,
  AuthVerifyEmailResponseSchema,
} from './index';

describe('auth contracts - fixture golden', () => {
  const cases: ReadonlyArray<[string, { parse: (v: unknown) => unknown }, unknown]> = [
    ['login-success -> AuthLoginResponse', AuthLoginResponseSchema, loginSuccess],
    ['login-requires-2fa -> AuthLoginResponse', AuthLoginResponseSchema, loginRequires2fa],
    ['current-user -> AuthCurrentUserResponse', AuthCurrentUserResponseSchema, currentUser],
    ['magic-link-sent -> AuthMagicLinkResponse', AuthMagicLinkResponseSchema, magicLinkSent],
    [
      'recovery-sent -> AuthRecoveryRequestResponse',
      AuthRecoveryRequestResponseSchema,
      recoverySent,
    ],
    [
      'recovery-confirm-success -> AuthResetPasswordWithTokenResponse',
      AuthResetPasswordWithTokenResponseSchema,
      recoveryConfirmSuccess,
    ],
    ['register-success -> AuthRegisterResponse', AuthRegisterResponseSchema, registerSuccess],
    [
      '2fa-verify-success -> Auth2faVerifyResponse',
      Auth2faVerifyResponseSchema,
      twoFaVerifySuccess,
    ],
    [
      'verify-email-success -> AuthVerifyEmailResponse',
      AuthVerifyEmailResponseSchema,
      verifyEmailSuccess,
    ],
    ['sso-start -> AuthSsoStartResponse', AuthSsoStartResponseSchema, ssoStart],
    [
      'sso-login-success -> AuthSsoCallbackResponse',
      AuthSsoCallbackResponseSchema,
      ssoLoginSuccess,
    ],
    [
      'sso-callback-google -> AuthSsoCallbackResponse',
      AuthSsoCallbackResponseSchema,
      ssoCallbackGoogle,
    ],
    [
      'sso-callback-apple -> AuthSsoCallbackResponse',
      AuthSsoCallbackResponseSchema,
      ssoCallbackApple,
    ],
    [
      'sso-callback-microsoft -> AuthSsoCallbackResponse',
      AuthSsoCallbackResponseSchema,
      ssoCallbackMicrosoft,
    ],
    [
      'sso-callback-facebook -> AuthSsoCallbackResponse',
      AuthSsoCallbackResponseSchema,
      ssoCallbackFacebook,
    ],
    [
      'sso-complete-success -> AuthSsoCompleteResponse',
      AuthSsoCompleteResponseSchema,
      ssoCompleteSuccess,
    ],
  ];

  it.each(cases)('golden: %s parses without throwing', (_label, schema, fixture) => {
    expect(() => schema.parse(fixture)).not.toThrow();
  });

  it('magic-link response accepts sent=false from backend cooldown/failure paths', () => {
    expect(() =>
      AuthMagicLinkResponseSchema.parse({
        sent: false,
        expires_at: '2030-01-01T00:15:00+00:00',
        cooldown_seconds: 60,
      }),
    ).not.toThrow();
  });
});

describe('auth/sso - dynamic mock responses', () => {
  it('no_account (trigger noaccount_) parses the callback schema', () => {
    const shape = {
      status: 'no_account',
      signupToken: ssoCallbackGoogle.signupToken,
      providerProfile: ssoCallbackGoogle.providerProfile,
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
  ])('error reason "%s" parses the callback schema', (reason) => {
    expect(() => AuthSsoCallbackResponseSchema.parse({ status: 'error', reason })).not.toThrow();
  });

  it('unknown error reason throws', () => {
    expect(() =>
      AuthSsoCallbackResponseSchema.parse({
        status: 'error',
        reason: 'totally_unknown',
      }),
    ).toThrow();
  });

  it('2FA challenge parses without session payload', () => {
    expect(() =>
      AuthSsoCallbackResponseSchema.parse({
        status: 'logged_in',
        requires2fa: true,
        challengeToken: 'challenge-token-123',
        user: null,
        token: null,
        sessionId: null,
        accessToken: null,
        accessTokenExpiresAt: null,
        refreshTokenExpiresAt: null,
      }),
    ).not.toThrow();
  });

  it('logged_in without 2FA accepts null challengeToken', () => {
    expect(() =>
      AuthSsoCallbackResponseSchema.parse({
        status: 'logged_in',
        requires2fa: false,
        challengeToken: null,
        user: ssoLoginSuccess.user,
        token: ssoLoginSuccess.token,
      }),
    ).not.toThrow();
  });
});

describe('auth/sso - request schemas', () => {
  it('start: invalid provider throws', () => {
    expect(() =>
      AuthSsoStartRequestSchema.parse({ provider: 'twitter', intent: 'login' }),
    ).toThrow();
  });

  it('start: valid with the 4 providers', () => {
    for (const provider of ['google', 'apple', 'microsoft', 'facebook']) {
      expect(() => AuthSsoStartRequestSchema.parse({ provider, intent: 'login' })).not.toThrow();
    }
  });

  it('callback: short code/state throws', () => {
    expect(() =>
      AuthSsoCallbackRequestSchema.parse({
        provider: 'google',
        code: 'ab',
        state: 'mock-state',
      }),
    ).toThrow();
  });

  it('callback: intent default is register', () => {
    const parsed = AuthSsoCallbackRequestSchema.parse({
      provider: 'google',
      code: 'mock_code_1234',
      state: 'mock-state-1',
    });
    expect(parsed.intent).toBe('register');
  });
});
