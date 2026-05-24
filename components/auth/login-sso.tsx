'use client';

import {
  type AuthSsoCallbackResponse,
  type AuthSsoProvider,
  ssoCallbackRequest,
} from '@/features/auth/api/contracts';
import { useAuthStore } from '@/lib/auth/store';
import { AUTH_DICTIONARIES, tInterpolate } from '@/lib/i18n/dictionaries/auth';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import { ArrowRight, CheckCircle2, Loader2, ShieldAlert, UserPlus } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { AuthSplitShell } from './auth-split-shell';

// CMP-R002.C010-AUTH-LoginSso — flow SSO de inicio de sesión: callback exchange +
// 4 paths (logged_in / no_account / requires_2fa / error). Skills: /ui-ux-pro-max +
// /ui-ux-designer + /ux-design + /frontend-design + /impeccable.
//
// State machine:
//   verifying  →  logged_in_redirect  →  /inicio
//                  ↓ requires_2fa
//                  → /login/2fa?challenge=...
//                  ↓ no_account
//                  → CTA "Crear cuenta con {provider}" → /register/sso?... (preserva code/state)
//                  ↓ error (oauth_failed | state_mismatch | token_expired | provider_unavailable)
//                  → CTA "Volver al inicio de sesión" → /login

type CallbackError = Extract<AuthSsoCallbackResponse, { status: 'error' }>;
type CallbackNoAccount = Extract<AuthSsoCallbackResponse, { status: 'no_account' }>;

type SsoLoginPhase =
  | { kind: 'verifying' }
  | { kind: 'logged_in_redirect' }
  | { kind: 'no_account'; data: CallbackNoAccount }
  | { kind: 'error'; reason: CallbackError['reason'] };

const PROVIDER_NAMES: Record<AuthSsoProvider, string> = {
  google: 'Google',
  apple: 'Apple',
  microsoft: 'Microsoft',
};

export function LoginSsoFlow() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const t = useDict(AUTH_DICTIONARIES);
  const login = useAuthStore((s) => s.login);

  const provider = (searchParams.get('provider') as AuthSsoProvider | null) ?? null;
  const code = searchParams.get('code');
  const state = searchParams.get('state');

  const [phase, setPhase] = useState<SsoLoginPhase>({ kind: 'verifying' });
  const callbackFiredRef = useRef(false);

  useEffect(() => {
    if (callbackFiredRef.current) return;
    callbackFiredRef.current = true;

    if (!provider || !code || !state) {
      setPhase({ kind: 'error', reason: 'oauth_failed' });
      return;
    }

    const minDelay = 1100;
    const startTime = Date.now();

    ssoCallbackRequest({ provider, code, state, intent: 'login' })
      .then((response) => {
        const elapsed = Date.now() - startTime;
        const remaining = Math.max(0, minDelay - elapsed);
        setTimeout(() => {
          if (response.status === 'logged_in') {
            const accessToken =
              response.access_token ?? response.accessToken ?? response.token.access;
            const sessionId = response.session_id ?? response.sessionId ?? null;
            login(response.user.email, accessToken, sessionId);
            if (response.requires_2fa) {
              const params = new URLSearchParams({ challenge: accessToken });
              router.push(`/login/2fa?${params.toString()}`);
            } else {
              setPhase({ kind: 'logged_in_redirect' });
              router.push('/inicio');
              router.refresh();
            }
          } else if (response.status === 'no_account') {
            setPhase({ kind: 'no_account', data: response });
          } else if (response.status === 'error') {
            setPhase({ kind: 'error', reason: response.reason });
          } else {
            // status === 'needs_completion' — should not happen for intent=login but
            // forward to /register/sso flow as graceful fallback.
            setPhase({ kind: 'error', reason: 'oauth_failed' });
          }
        }, remaining);
      })
      .catch(() => {
        setPhase({ kind: 'error', reason: 'oauth_failed' });
      });
  }, [provider, code, state, login, router]);

  const providerName = provider ? PROVIDER_NAMES[provider] : '—';

  // PHASE: VERIFYING + LOGGED_IN_REDIRECT (spinner)
  if (phase.kind === 'verifying' || phase.kind === 'logged_in_redirect') {
    return (
      <AuthSplitShell
        pageId="PAGE-R002.C010-login-sso"
        figmaFrame="R002.C010"
        variant="login"
        cardComponentId="CMP-R002.C010-AUTH-SsoVerifyCard"
      >
        <div className="flex flex-col items-center gap-5 py-10 text-center">
          <div className="relative">
            <span
              aria-hidden="true"
              className="absolute inset-0 -m-3 rounded-full"
              style={{
                background:
                  'radial-gradient(circle, color-mix(in oklch, var(--color-primary) 18%, transparent), transparent 70%)',
              }}
            />
            <span
              className="relative flex h-14 w-14 items-center justify-center rounded-full"
              style={{
                background:
                  'linear-gradient(135deg, var(--color-primary), var(--color-primary-deep))',
              }}
            >
              <Loader2 size={26} className="animate-spin text-white" aria-hidden="true" />
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <h1 className="font-[family-name:var(--font-display)] text-[22px] font-bold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
              {tInterpolate(t.sso.verifying_title, { provider: providerName })}
            </h1>
            <p className="text-[13.5px] text-[color:var(--color-text-muted)]">
              {t.sso.verifying_subtitle}
            </p>
          </div>
        </div>
      </AuthSplitShell>
    );
  }

  // PHASE: NO_ACCOUNT (offer register)
  if (phase.kind === 'no_account') {
    const profile = phase.data.provider_profile;
    // Construir URL hacia /register/sso preservando code+state+provider para que
    // el usuario complete el registro sin volver a autenticar con el provider.
    const registerParams = new URLSearchParams({
      provider: profile.provider,
      intent: 'register',
      code: code ?? '',
      state: state ?? '',
    });
    return (
      <AuthSplitShell
        pageId="PAGE-R002.C010-login-sso"
        figmaFrame="R002.C010"
        variant="login"
        cardComponentId="CMP-R002.C010-AUTH-SsoNoAccountCard"
      >
        <div className="flex flex-col gap-5">
          <div className="flex flex-col items-center gap-3 text-center">
            <span
              className="flex h-14 w-14 items-center justify-center rounded-full"
              style={{
                background: 'color-mix(in oklch, var(--color-warn) 14%, var(--color-surface))',
              }}
            >
              <UserPlus size={24} className="text-[color:var(--color-warn)]" aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-1">
              <h1 className="font-[family-name:var(--font-display)] text-[22px] font-bold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
                {t.sso.no_account_title}
              </h1>
              <p className="text-[13.5px] leading-relaxed text-[color:var(--color-text-muted)]">
                {tInterpolate(t.sso.no_account_body, { provider: providerName })}
              </p>
            </div>
          </div>

          {/* Provider chip — neutro (no verde porque NO ha logueado) */}
          <div
            className="flex items-center gap-3 rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3.5 py-2.5"
            data-component-id="CMP-R002.C010-AUTH-ProviderChip"
          >
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)]"
              aria-hidden="true"
            >
              <ProviderIcon provider={profile.provider} />
            </span>
            <div className="flex min-w-0 flex-col">
              <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[color:var(--color-text-faint)]">
                {tInterpolate(t.sso.no_account_email_label, { provider: providerName })}
              </span>
              <span className="truncate text-[14px] font-semibold text-[color:var(--color-text-strong)]">
                {profile.email}
              </span>
            </div>
          </div>

          {/* CTA primary: crear cuenta */}
          <Link
            href={`/register/sso?${registerParams.toString()}`}
            className={cn(
              'inline-flex h-12 w-full items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[color:var(--color-primary)] text-[15px] font-semibold text-white transition',
              'shadow-[var(--shadow-cta)] hover:bg-[color:var(--color-primary-deep)] hover:-translate-y-px active:translate-y-0',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]',
            )}
            data-component-id="CMP-R002.C010-AUTH-CreateAccountCTA"
          >
            {tInterpolate(t.sso.no_account_create_cta, { provider: providerName })}
            <ArrowRight size={16} aria-hidden="true" />
          </Link>

          <Link
            href="/login"
            className="text-center text-[13px] text-[color:var(--color-text-muted)] underline-offset-4 hover:text-[color:var(--color-text-strong)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
            data-component-id="CMP-R002.C010-AUTH-NoAccountBackLink"
          >
            {t.sso.no_account_back}
          </Link>
        </div>
      </AuthSplitShell>
    );
  }

  // PHASE: ERROR
  const reasonKeyMap: Record<CallbackError['reason'], keyof typeof t.sso> = {
    oauth_failed: 'error_oauth_failed',
    state_mismatch: 'error_state_mismatch',
    token_expired: 'error_token_expired',
    provider_unavailable: 'error_provider_unavailable',
  };
  const reasonText = tInterpolate(t.sso[reasonKeyMap[phase.reason]] as string, {
    provider: providerName,
  });
  return (
    <AuthSplitShell
      pageId="PAGE-R002.C010-login-sso"
      figmaFrame="R002.C010"
      variant="login"
      cardComponentId="CMP-R002.C010-AUTH-SsoErrorCard"
    >
      <div className="flex flex-col items-center gap-5 py-6 text-center">
        <span
          className="flex h-14 w-14 items-center justify-center rounded-full"
          style={{
            background: 'color-mix(in oklch, var(--color-danger) 14%, var(--color-surface))',
          }}
        >
          <ShieldAlert size={26} className="text-[color:var(--color-danger)]" aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-1">
          <h1 className="font-[family-name:var(--font-display)] text-[22px] font-bold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
            {t.sso.error_title}
          </h1>
          <p className="text-[13.5px] text-[color:var(--color-text-muted)]">{reasonText}</p>
        </div>
        <Link
          href="/login"
          className="inline-flex h-11 items-center justify-center rounded-[var(--radius-md)] bg-[color:var(--color-primary)] px-5 text-[14px] font-semibold text-white transition hover:bg-[color:var(--color-primary-deep)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
          data-component-id="CMP-R002.C010-AUTH-SsoErrorBackButton"
        >
          {t.sso.back_to_login}
        </Link>
      </div>
    </AuthSplitShell>
  );
}

// ─── Provider icon (consistente con SocialButton + register-sso) ──────
function ProviderIcon({ provider }: { provider: AuthSsoProvider }) {
  if (provider === 'google') {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.76h3.56c2.08-1.92 3.28-4.74 3.28-8.09z"
          fill="#4285F4"
        />
        <path
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.76c-.98.66-2.24 1.06-3.72 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A10.99 10.99 0 0012 23z"
          fill="#34A853"
        />
        <path
          d="M5.84 14.11A6.6 6.6 0 015.5 12c0-.73.13-1.44.34-2.11V7.05H2.18A10.99 10.99 0 001 12c0 1.77.42 3.45 1.18 4.95l3.66-2.84z"
          fill="#FBBC05"
        />
        <path
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.05l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"
          fill="#EA4335"
        />
      </svg>
    );
  }
  if (provider === 'apple') {
    return (
      <svg width="16" height="18" viewBox="0 0 16 20" aria-hidden="true">
        <path
          d="M11.62 10.55c.03 3.14 2.75 4.19 2.78 4.2-.02.07-.43 1.48-1.42 2.93-.85 1.26-1.74 2.51-3.13 2.53-1.37.03-1.8-.81-3.37-.81-1.56 0-2.04.78-3.34.84-1.34.05-2.36-1.36-3.22-2.61C.1 14.79-1.2 9.82 1.16 6.5c1.17-1.67 3.26-2.72 5.5-2.76 1.32-.03 2.56.9 3.37.9.81 0 2.32-1.11 3.91-.95.67.03 2.55.27 3.76 2.05-.1.06-2.24 1.31-2.22 3.9zM9.1 2.35c.73-.88 1.21-2.1 1.08-3.32-1.05.04-2.32.7-3.07 1.58-.67.78-1.26 2.03-1.1 3.22 1.17.09 2.37-.59 3.1-1.48z"
          fill="currentColor"
        />
      </svg>
    );
  }
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="1" y="1" width="10" height="10" fill="#F25022" />
      <rect x="13" y="1" width="10" height="10" fill="#7FBA00" />
      <rect x="1" y="13" width="10" height="10" fill="#00A4EF" />
      <rect x="13" y="13" width="10" height="10" fill="#FFB900" />
    </svg>
  );
}

// Suprimir unused import warning — CheckCircle2 se conserva para futuras variantes
// (e.g., logged_in con flash de éxito antes de redirect).
void CheckCircle2;
