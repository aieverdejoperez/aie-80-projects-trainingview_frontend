'use client';

import { ROUTES } from '@/lib/routes/gen';
// SsoCallbackContainer — wiring de /login/sso (callback exchange).
//
// State machine: verifying → logged_in_redirect / no_account / email_conflict /
// linked_success / error{cancelled|denied|generic}. El raw `result` se mantiene
// separado de los handlers (onLink/onRetry), que se inyectan al construir la
// `SsoCallbackPhase` en render. En éxito hace login store + push según 2FA.
//
// TV-174 — Fase 2A migración UI auth. Estados de resultado fieles a Figma
// (sección OAuth 9388:2) — 2026-06-10.

import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import {
  type AuthSsoCallbackResponse,
  type AuthSsoProvider,
  ssoCallbackRequest,
  ssoLinkRequest,
  ssoStartRequest,
} from '@/features/auth/api/contracts';
import { useAuthStore } from '@/lib/auth/store';
import { AUTH_DICTIONARIES, tInterpolate } from '@/lib/i18n/dictionaries/auth';
import { useDict } from '@/lib/i18n/provider';

import {
  type SsoCallbackPhase,
  type SsoCallbackProviderProfile,
  type SsoCallbackTexts,
  SsoCallbackView,
  type SsoErrorVariant,
} from './sso-callback-view';

type CallbackError = Extract<AuthSsoCallbackResponse, { status: 'error' }>;

// Outcome puro del exchange — sin handlers (se inyectan en render).
type CallbackResult =
  | { kind: 'verifying' }
  | { kind: 'logged_in_redirect' }
  | { kind: 'no_account'; profile: SsoCallbackProviderProfile; registerHref: string }
  | { kind: 'email_conflict'; profile: SsoCallbackProviderProfile; linkToken: string }
  | { kind: 'linked_success' }
  | { kind: 'error'; variant: SsoErrorVariant; reasonText: string };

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
  access_cancelled: 'error_access_cancelled',
  permissions_denied: 'error_permissions_denied',
};

// Motivo del backend → variante visual del estado de error (Figma 9397:164/209).
const ERROR_VARIANT_MAP: Record<CallbackError['reason'], SsoErrorVariant> = {
  access_cancelled: 'cancelled',
  permissions_denied: 'denied',
  oauth_failed: 'generic',
  state_mismatch: 'generic',
  token_expired: 'generic',
  provider_unavailable: 'generic',
};

const MIN_VERIFY_DELAY_MS = 1100;

export function SsoCallbackContainer() {
  const router = useLocalizedRouter();
  const searchParams = useSearchParams();
  const t = useDict(AUTH_DICTIONARIES);
  const login = useAuthStore((s) => s.login);

  const provider = (searchParams.get('provider') as AuthSsoProvider | null) ?? null;
  const code = searchParams.get('code');
  const state = searchParams.get('state');
  const providerName = provider ? PROVIDER_NAMES[provider] : '—';

  const [result, setResult] = useState<CallbackResult>({ kind: 'verifying' });
  const [linking, setLinking] = useState(false);
  const callbackFiredRef = useRef(false);
  const verifyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (callbackFiredRef.current) return;
    callbackFiredRef.current = true;

    if (!provider || !code || !state) {
      setResult({
        kind: 'error',
        variant: 'generic',
        reasonText: errorReasonText(t, 'oauth_failed', '—'),
      });
      return;
    }

    const name = PROVIDER_NAMES[provider];
    const startTime = Date.now();

    ssoCallbackRequest({ provider, code, state, intent: 'login' })
      .then((response) => {
        const remaining = Math.max(0, MIN_VERIFY_DELAY_MS - (Date.now() - startTime));
        verifyTimeoutRef.current = setTimeout(() => {
          if (response.status === 'logged_in') {
            if (response.requires_2fa) {
              // H4 (TV-673): NUNCA pasar el access token por la URL. Con 2FA pendiente
              // la sesión no está completa; se usa el challenge_token dedicado (TV-679).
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
              setResult({ kind: 'logged_in_redirect' });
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
            setResult({
              kind: 'no_account',
              profile: {
                provider: response.provider_profile.provider,
                email: response.provider_profile.email,
              },
              registerHref: `${ROUTES.auth.signUp.sso()}?${registerParams.toString()}`,
            });
          } else if (response.status === 'email_conflict') {
            setResult({
              kind: 'email_conflict',
              profile: {
                provider: response.provider_profile.provider,
                email: response.provider_profile.email,
              },
              linkToken: response.link_token,
            });
          } else if (response.status === 'error') {
            setResult({
              kind: 'error',
              variant: ERROR_VARIANT_MAP[response.reason],
              reasonText: errorReasonText(t, response.reason, name),
            });
          } else {
            // needs_completion — no debería pasar para intent=login; fallback graceful.
            setResult({
              kind: 'error',
              variant: 'generic',
              reasonText: errorReasonText(t, 'oauth_failed', name),
            });
          }
        }, remaining);
      })
      .catch(() => {
        setResult({
          kind: 'error',
          variant: 'generic',
          reasonText: errorReasonText(t, 'oauth_failed', name),
        });
      });

    return () => {
      if (verifyTimeoutRef.current) clearTimeout(verifyTimeoutRef.current);
    };
  }, [provider, code, state, login, router, t]);

  // Vincular el provider a la cuenta existente (Figma 9397:119 → 9397:249).
  async function handleLink(linkToken: string) {
    if (!provider) return;
    setLinking(true);
    try {
      const res = await ssoLinkRequest({ provider, link_token: linkToken });
      const accessToken = res.access_token ?? res.accessToken ?? res.token.access;
      const sessionId = res.session_id ?? res.sessionId ?? null;
      login(res.user.email, accessToken, sessionId);
      setResult({ kind: 'linked_success' });
    } catch {
      setResult({
        kind: 'error',
        variant: 'generic',
        reasonText: errorReasonText(t, 'oauth_failed', providerName),
      });
    } finally {
      setLinking(false);
    }
  }

  // Reintentar el acceso (botón rojo): re-inicia el flujo OAuth con el provider.
  async function handleRetry() {
    if (!provider) {
      router.push(ROUTES.auth.login());
      return;
    }
    try {
      const { redirect_url } = await ssoStartRequest({ provider, intent: 'login' });
      router.push(redirect_url);
    } catch {
      router.push(ROUTES.auth.login());
    }
  }

  const texts: SsoCallbackTexts = {
    verifyingTitle: t.sso.verifying_title,
    verifyingSubtitle: t.sso.verifying_subtitle,
    verifyingStatus: t.sso.verifying_status,
    noAccountTitle: t.sso.no_account_title,
    noAccountBody: t.sso.no_account_body,
    noAccountEmailLabel: t.sso.no_account_email_label,
    noAccountCreateCta: t.sso.no_account_create_cta,
    noAccountBack: t.sso.no_account_back,
    errorTitle: t.sso.error_title,
    backToLogin: t.sso.back_to_login,
    footerSecurity: t.sso.footer_security,
    footerLinks: t.sso.footer_links,
  };

  // Mapea el outcome puro → fase del view inyectando los handlers.
  const phase: SsoCallbackPhase =
    result.kind === 'email_conflict'
      ? {
          kind: 'email_conflict',
          profile: result.profile,
          linking,
          onLink: () => handleLink(result.linkToken),
        }
      : result.kind === 'error'
        ? {
            kind: 'error',
            variant: result.variant,
            reasonText: result.reasonText,
            onRetry: handleRetry,
          }
        : result;

  // El view renderiza su propio split-hero branding v2 (sin AuthSplitShell legacy).
  return <SsoCallbackView phase={phase} providerName={providerName} texts={texts} />;
}

type AuthT = (typeof AUTH_DICTIONARIES)[keyof typeof AUTH_DICTIONARIES];

function errorReasonText(t: AuthT, reason: CallbackError['reason'], providerName: string): string {
  const key = ERROR_REASON_KEY_MAP[reason];
  const template = (t.sso as unknown as Record<string, string>)[key] ?? t.sso.error_oauth_failed;
  return tInterpolate(template, { provider: providerName });
}
