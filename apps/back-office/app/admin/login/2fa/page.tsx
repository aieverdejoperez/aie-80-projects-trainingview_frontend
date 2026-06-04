'use client';

import { AdminTotpInput } from '@/components/admin/admin-totp-input';
import {
  Admin2FAVerifyRequestSchema,
  admin2FAVerifyRequest,
  formatLockoutMessage,
} from '@/features/admin/api/contracts/auth-admin.contract';
import { isMockAdminApi } from '@/lib/admin/auth-mode';
import { useAdminPermissionStore } from '@/lib/admin/permission-store';
import { ADMIN_ROUTES } from '@/lib/admin/routes';
import { useAdminSessionStore } from '@/lib/admin/session-store';
import { logError } from '@/lib/log-error';
import { applyTheme, getThemeById } from '@shared/theme';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useId, useState } from 'react';

// PAGE-R-admin.C002-2fa-verify — TOTP 6 dígitos · auto-advance · lockout 24h.
// Step-up: ?stepUp=true viene de sesión global app principal sin re-pedir password.
// MIGRADO A BRANDING V2 — 2026-06-02. Split-hero responsive con badge Backoffice.
// Detalle: ADR admin-002 (cookie strategy step-up) + R025_BACKOFFICE_SPEC.md §6.

type SubmitState =
  | { kind: 'idle' }
  | { kind: 'submitting' }
  | { kind: 'error'; message: string }
  | { kind: 'locked'; message: string; retryAfterSeconds: number };

export default function Admin2FAPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const challenge = searchParams.get('challenge');
  const continueTo = searchParams.get('continue') ?? ADMIN_ROUTES.dashboard();
  const emailHint = searchParams.get('email') ?? '';
  const isStepUp = searchParams.get('stepUp') === 'true';
  const isMockApi = isMockAdminApi();

  const sessionLogin = useAdminSessionStore((s) => s.login);
  const setRole = useAdminPermissionStore((s) => s.setRole);

  const [code, setCode] = useState('');
  const [state, setState] = useState<SubmitState>({ kind: 'idle' });
  const [lockoutCountdown, setLockoutCountdown] = useState<number | null>(null);
  const errorId = useId();

  useEffect(() => {
    const theme = getThemeById('data-executive');
    if (theme) applyTheme(theme);
  }, []);

  useEffect(() => {
    if (!challenge) router.replace(ADMIN_ROUTES.login());
  }, [challenge, router]);

  useEffect(() => {
    if (isMockApi) return;
    router.replace(ADMIN_ROUTES.login());
  }, [isMockApi, router]);

  useEffect(() => {
    if (state.kind !== 'locked') {
      setLockoutCountdown(null);
      return;
    }
    setLockoutCountdown(state.retryAfterSeconds);
    const interval = setInterval(() => {
      setLockoutCountdown((prev) => {
        if (prev === null || prev <= 1) {
          clearInterval(interval);
          return prev;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [state]);

  async function submitCode(value: string) {
    if (!challenge) return;
    if (state.kind === 'locked' || state.kind === 'submitting') return;

    const parsed = Admin2FAVerifyRequestSchema.safeParse({
      challenge,
      code: value,
    });
    if (!parsed.success) {
      setState({ kind: 'error', message: 'Código no válido.' });
      return;
    }

    setState({ kind: 'submitting' });
    try {
      const response = await admin2FAVerifyRequest(parsed.data);
      if (response.ok === true) {
        const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString();
        sessionLogin(
          {
            ...response.user,
            twoFactorVerified: true,
            expiresAt,
            avatarUrl: null,
          },
          true,
        );
        setRole(response.user.role);
        router.push(continueTo);
        return;
      }
      if (response.code === 'two_factor_locked') {
        const seconds = response.retry_after_seconds ?? 24 * 60 * 60;
        setState({
          kind: 'locked',
          message: formatLockoutMessage(seconds),
          retryAfterSeconds: seconds,
        });
        setTimeout(() => router.push(`${ADMIN_ROUTES.login.locked()}?reason=tfa`), 2500);
        return;
      }
      if (response.code === 'session_expired') {
        router.replace(`${ADMIN_ROUTES.login()}?reason=session_expired`);
        return;
      }
      setState({ kind: 'error', message: 'Código no válido.' });
      setCode('');
    } catch (err) {
      logError('admin-2fa', err);
      setState({ kind: 'error', message: 'Error verificando código.' });
    }
  }

  const isLocked = state.kind === 'locked';
  const isSubmitting = state.kind === 'submitting';
  const errorMessage =
    state.kind === 'error'
      ? state.message
      : state.kind === 'locked' && lockoutCountdown !== null
        ? `Verificación bloqueada · disponible de nuevo en ${formatCountdown(lockoutCountdown)}.`
        : null;

  return (
    <div
      data-brand="v2"
      data-page-id="PAGE-R-admin.C002-2fa-verify"
      className="flex min-h-screen flex-col lg:grid lg:grid-cols-2"
    >
      <aside
        className="relative flex flex-col gap-[var(--brand-v2-space-hero-stack)] bg-[var(--brand-v2-color-surface-hero-bg)] px-[var(--brand-v2-space-mobile-x)] py-[var(--brand-v2-space-mobile-y)] lg:justify-between lg:gap-0 lg:px-[var(--brand-v2-space-hero-x)] lg:py-[var(--brand-v2-space-hero-y)]"
        data-component-id="CMP-AUTH-v2-Hero"
      >
        <div className="flex flex-col gap-[var(--brand-v2-space-hero-stack)]">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-primary)] font-[family-name:var(--brand-v2-font-family-display)] text-[14px] font-[number:var(--brand-v2-text-button-label-weight)] text-[var(--brand-v2-color-text-primary)]">
              TV
            </div>
            <div className="flex flex-col">
              <span className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-wordmark-size)] font-[number:var(--brand-v2-text-wordmark-weight)] leading-[var(--brand-v2-text-wordmark-line-height)] tracking-[var(--brand-v2-text-wordmark-letter-spacing)] text-[var(--brand-v2-color-text-primary)]">
                TRAININGVIEW
              </span>
              <span className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-caption-wide-size)] font-semibold uppercase tracking-[var(--brand-v2-text-caption-wide-letter-spacing)] text-[var(--brand-v2-color-text-secondary)]">
                Backoffice
              </span>
            </div>
          </div>
          <span className="inline-flex w-fit items-center rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-primary)] px-[var(--brand-v2-space-pill-px)] py-[var(--brand-v2-space-pill-py)] font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-caption-tight-size)] font-[number:var(--brand-v2-text-button-label-weight)] uppercase tracking-[var(--brand-v2-text-caption-tight-letter-spacing)] text-[var(--brand-v2-color-text-primary)]">
            {isStepUp ? 'Paso adicional' : 'Doble factor'}
          </span>
        </div>

        <div className="flex flex-col gap-[var(--brand-v2-space-hero-stack)]">
          <p className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-display-hero-size-mobile)] font-[number:var(--brand-v2-text-display-hero-weight)] italic leading-[var(--brand-v2-text-display-hero-line-height-mobile)] tracking-[var(--brand-v2-text-display-hero-letter-spacing-mobile)] text-[var(--brand-v2-color-text-primary)] lg:text-[length:var(--brand-v2-text-display-hero-size)] lg:leading-[var(--brand-v2-text-display-hero-line-height)] lg:tracking-[var(--brand-v2-text-display-hero-letter-spacing)]">
            <span className="block">{isStepUp ? 'Verificación' : 'Verifica'}</span>
            <span className="block">{isStepUp ? 'adicional.' : 'tu código.'}</span>
          </p>
          <p className="max-w-[420px] font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-size)] font-[number:var(--brand-v2-text-body-weight)] leading-[var(--brand-v2-text-body-line-height)] text-[var(--brand-v2-color-text-secondary)]">
            {emailHint
              ? `Cuenta ${emailHint}. Introduce el código de 6 dígitos de tu app autenticadora.`
              : 'Introduce el código de 6 dígitos de tu app autenticadora.'}
          </p>
        </div>
      </aside>

      <section
        className="flex flex-1 items-start justify-center bg-[var(--brand-v2-color-surface-page)] px-[var(--brand-v2-space-mobile-x)] py-[var(--brand-v2-space-mobile-y)] lg:items-center lg:p-[var(--brand-v2-space-hero-right)]"
        data-component-id="CMP-AUTH-v2-FormPanel"
      >
        <div
          className="flex w-full flex-col gap-[var(--brand-v2-space-form-stack)] lg:max-w-[var(--brand-v2-space-form-column-width)]"
          data-component-id="CMP-R-admin.C002-2faCard"
        >
          <header className="flex flex-col gap-[var(--brand-v2-space-title-gap)]">
            <span className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-caption-wide-size)] font-[number:var(--brand-v2-text-caption-wide-weight)] uppercase tracking-[var(--brand-v2-text-caption-wide-letter-spacing)] text-[var(--brand-v2-color-text-secondary)]">
              Backoffice · {isStepUp ? 'paso adicional' : '2FA'}
            </span>
            <h1 className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-title-h1-size)] font-[number:var(--brand-v2-text-title-h1-weight)] leading-[var(--brand-v2-text-title-h1-line-height)] text-[var(--brand-v2-color-text-primary)]">
              {isStepUp ? 'Verificación adicional' : 'Verifica tu código'}
            </h1>
          </header>

          {process.env.NODE_ENV !== 'production' && (
            <div className="rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-surface-muted)] px-[var(--brand-v2-space-input-px)] py-[var(--brand-v2-space-input-py)] font-mono text-[length:var(--brand-v2-text-input-helper-error-size)] text-[var(--brand-v2-color-text-secondary)]">
              Dev · code TOTP:{' '}
              <strong className="text-[var(--brand-v2-color-text-primary)]">123456</strong>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submitCode(code);
            }}
            noValidate
            className="flex flex-col gap-[var(--brand-v2-space-form-stack)]"
          >
            <div className="flex justify-center">
              <AdminTotpInput
                value={code}
                onChange={setCode}
                onComplete={(full) => void submitCode(full)}
                disabled={isLocked || isSubmitting}
                invalid={!!errorMessage && !isLocked}
                describedById={errorMessage ? errorId : undefined}
                autoFocus
              />
            </div>

            {errorMessage && (
              <div
                id={errorId}
                role="alert"
                aria-live="polite"
                className="rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-danger-bg)] px-[var(--brand-v2-space-input-px)] py-[var(--brand-v2-space-input-py)] font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-input-helper-error-size)] text-[var(--brand-v2-color-danger-text)]"
                data-component-id="CMP-R-admin.C002-2faError"
              >
                {errorMessage}
              </div>
            )}

            <button
              type="submit"
              disabled={isLocked || isSubmitting || code.length !== 6}
              className="inline-flex h-auto items-center justify-center rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-primary)] px-[var(--brand-v2-space-button-px)] py-[var(--brand-v2-space-button-py)] font-[family-name:var(--brand-v2-font-family-body)] font-[number:var(--brand-v2-text-button-label-weight)] text-[length:var(--brand-v2-text-button-label-size)] text-[var(--brand-v2-color-text-primary)] uppercase tracking-wide shadow-none transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
              data-component-id="CMP-R-admin.C002-2faSubmit"
            >
              {isSubmitting ? 'Verificando…' : isLocked ? 'Bloqueado' : 'Verificar'}
            </button>

            <div className="flex items-center justify-between font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-hint-size)]">
              {challenge ? (
                <Link
                  href={{
                    pathname: ADMIN_ROUTES.login.recovery(),
                    query: {
                      challenge,
                      email: emailHint,
                      continue: continueTo,
                    },
                  }}
                  className="text-[var(--brand-v2-color-text-secondary)] underline-offset-4 hover:text-[var(--brand-v2-color-text-primary)] hover:underline"
                  data-component-id="CMP-R-admin.C002-RecoveryLink"
                >
                  Usar código de recuperación
                </Link>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => router.push(ADMIN_ROUTES.login())}
                className="text-[var(--brand-v2-color-text-secondary)] underline-offset-4 hover:text-[var(--brand-v2-color-text-primary)] hover:underline"
              >
                Cancelar
              </button>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}

function formatCountdown(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${String(s).padStart(2, '0')}s`;
  return `${s}s`;
}
