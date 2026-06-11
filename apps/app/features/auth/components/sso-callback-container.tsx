'use client';

import { ROUTES } from '@/lib/routes/gen';
// SsoCallbackContainer — wiring de /login/sso (callback exchange).
//
// State machine 4 fases: verifying → logged_in_redirect / no_account / error.
// Envuelve el view con AuthSplitShell legacy (pendiente TV-552). En éxito hace
// login store + push según requires_2fa.
//
// TV-174 — Fase 2A migración UI auth.

import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import {
  type AuthSsoCallbackResponse,
  type AuthSsoProvider,
  ssoCallbackRequest,
} from '@/features/auth/api/contracts';
import { useAuthStore } from '@/lib/auth/store';
import { AUTH_DICTIONARIES, tInterpolate } from '@/lib/i18n/dictionaries/auth';
import { useDict } from '@/lib/i18n/provider';
import { AuthSplitShell } from './auth-split-shell';

import { type SsoCallbackPhase, type SsoCallbackTexts, SsoCallbackView } from './sso-callback-view';

type CallbackError = Extract<AuthSsoCallbackResponse, { status: 'error' }>;

const PROVIDER_NAMES: Record<AuthSsoProvider, string> = {
  google: 'Google',
  apple: 'Apple',
  microsoft: 'Microsoft',
  facebook: 'Facebook',
};

const ERROR_REASON_KEY_MAP: Record<CallbackError['reason'], string> = {
  oauth_failed: 'error_oauth_failed',
  state_mismatch: 'error_state_mismatch',
  token_expired: 'error_token_expired',
  provider_unavailable: 'error_provider_unavailable',
};

const MIN_VERIFY_DELAY_MS = 1100;

export function SsoCallbackContainer() {
  const router = useLocalizedRouter();
  const searchParams = useSearchParams();
  const t = useDict(AUTH_DICTIONARIES, 'auth');
  const login = useAuthStore((s) => s.login);

  const provider = (searchParams.get('provider') as AuthSsoProvider | null) ?? null;
  const code = searchParams.get('code');
  const state = searchParams.get('state');

  const [phase, setPhase] = useState<SsoCallbackPhase>({ kind: 'verifying' });
  const callbackFiredRef = useRef(false);

  useEffect(() => {
    if (callbackFiredRef.current) return;
    callbackFiredRef.current = true;

    if (!provider || !code || !state) {
      setPhase({ kind: 'error', reasonText: errorReasonText(t, 'oauth_failed', '—') });
      return;
    }

    const providerName = PROVIDER_NAMES[provider];
    const startTime = Date.now();

    ssoCallbackRequest({ provider, code, state, intent: 'login' })
      .then((response) => {
        const remaining = Math.max(0, MIN_VERIFY_DELAY_MS - (Date.now() - startTime));
        setTimeout(() => {
          if (response.status === 'logged_in') {
            if (response.requires_2fa) {
              // H4 (TV-673): NUNCA pasar el access token por la URL (replay / account
              // takeover / fuga en logs/Referer/history). Tampoco hacemos login() aún: con
              // 2FA pendiente la sesión no está completa. Se usa el challenge_token dedicado
              // que expone el backend (TV-679); mientras no llegue, se redirige sin token.
              const challengeToken = response.challenge_token ?? '';
              const params = new URLSearchParams(
                challengeToken ? { challenge: challengeToken } : {},
              );
              router.push(`${ROUTES.auth.login.twoFa()}?${params.toString()}`);
            } else {
              const accessToken =
                response.access_token ?? response.accessToken ?? response.token.access;
              const sessionId = response.session_id ?? response.sessionId ?? null;
              login(response.user.email, accessToken, sessionId);
              setPhase({ kind: 'logged_in_redirect' });
              router.push(ROUTES.app.home());
              router.refresh();
            }
          } else if (response.status === 'no_account') {
            const registerParams = new URLSearchParams({
              provider: response.provider_profile.provider,
              intent: 'register',
              code: code ?? '',
              state: state ?? '',
            });
            setPhase({
              kind: 'no_account',
              profile: {
                provider: response.provider_profile.provider,
                email: response.provider_profile.email,
              },
              registerHref: `${ROUTES.auth.signUp.sso()}?${registerParams.toString()}`,
            });
          } else if (response.status === 'error') {
            setPhase({
              kind: 'error',
              reasonText: errorReasonText(t, response.reason, providerName),
            });
          } else {
            // status === 'needs_completion' — fallback graceful (no debería pasar para intent=login)
            setPhase({
              kind: 'error',
              reasonText: errorReasonText(t, 'oauth_failed', providerName),
            });
          }
        }, remaining);
      })
      .catch(() => {
        setPhase({ kind: 'error', reasonText: errorReasonText(t, 'oauth_failed', providerName) });
      });
  }, [provider, code, state, login, router, t]);

  const providerName = provider ? PROVIDER_NAMES[provider] : '—';

  const texts: SsoCallbackTexts = {
    verifyingTitle: t.sso.verifying_title,
    verifyingSubtitle: t.sso.verifying_subtitle,
    noAccountTitle: t.sso.no_account_title,
    noAccountBody: t.sso.no_account_body,
    noAccountEmailLabel: t.sso.no_account_email_label,
    noAccountCreateCta: t.sso.no_account_create_cta,
    noAccountBack: t.sso.no_account_back,
    errorTitle: t.sso.error_title,
    backToLogin: t.sso.back_to_login,
  };

  const cardComponentId =
    phase.kind === 'no_account'
      ? 'CMP-R002.C010-AUTH-SsoNoAccountCard'
      : phase.kind === 'error'
        ? 'CMP-R002.C010-AUTH-SsoErrorCard'
        : 'CMP-R002.C010-AUTH-SsoVerifyCard';

  return (
    <AuthSplitShell
      pageId="PAGE-R002.C010-login-sso"
      figmaFrame="R002.C010"
      variant="login"
      cardComponentId={cardComponentId}
    >
      <SsoCallbackView phase={phase} providerName={providerName} texts={texts} />
    </AuthSplitShell>
  );
}

type AuthT = (typeof AUTH_DICTIONARIES)[keyof typeof AUTH_DICTIONARIES];

function errorReasonText(t: AuthT, reason: CallbackError['reason'], providerName: string): string {
  const key = ERROR_REASON_KEY_MAP[reason];
  const template = (t.sso as unknown as Record<string, string>)[key] ?? t.sso.error_oauth_failed;
  return tInterpolate(template, { provider: providerName });
}
