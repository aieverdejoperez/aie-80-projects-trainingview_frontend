'use client';

import { AdminTotpInput } from '@/components/admin/admin-totp-input';
import {
  backofficeTwoFactorVerifyRequest,
  formatLockoutMessage,
} from '@/features/admin/api/contracts/backoffice-auth.contract';
import { useAdminPermissionStore } from '@/lib/admin/permission-store';
import { ADMIN_ROUTES } from '@/lib/admin/routes';
import { useAdminSessionStore } from '@/lib/admin/session-store';
import { logError } from '@/lib/log-error';
import { BrandLockup } from '@shared/ui';
import { safeInternalPath } from '@shared/utils/safe-path';
import { Clipboard, Clock } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useId, useState } from 'react';

// PAGE-R-admin.C002-2fa-verify — TOTP 6 dígitos · clipboard paste · lockout.
// Step-up: ?stepUp=true viene de sesión global app principal sin re-pedir password.
// Mantiene el mismo patrón de la app web: error inline, recovery link y contador.

type SubmitState =
  | { kind: 'idle' }
  | { kind: 'submitting' }
  | { kind: 'error'; title: string; body: string }
  | { kind: 'locked'; message: string; retryAfterSeconds: number };

const CHALLENGE_EXPIRED = {
  title: 'Sesión caducada',
  body: 'Tu intento de login ha caducado. Vuelve a solicitar un enlace.',
};

const CODE_INVALID = {
  title: 'Verificación fallida',
  body: 'Código incorrecto. Revisa tu app de autenticación.',
};

export default function Admin2FAPage() {
  return (
    <Suspense fallback={null}>
      <Admin2FAContent />
    </Suspense>
  );
}

function Admin2FAContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const challenge = searchParams.get('challenge') ?? '';
  const continueTo = safeInternalPath(searchParams.get('continue'), ADMIN_ROUTES.dashboard());
  const emailHint = searchParams.get('email') ?? '';
  const isStepUp = searchParams.get('stepUp') === 'true';

  const sessionLogin = useAdminSessionStore((s) => s.login);
  const setRole = useAdminPermissionStore((s) => s.setRole);

  const [code, setCode] = useState('');
  const [state, setState] = useState<SubmitState>({ kind: 'idle' });
  const [attemptsLeft, setAttemptsLeft] = useState<number | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(30);
  const [lockoutCountdown, setLockoutCountdown] = useState<number | null>(null);
  const errorId = useId();

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const id = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [secondsLeft]);

  useEffect(() => {
    if (!challenge) {
      setState({ kind: 'error', ...CHALLENGE_EXPIRED });
      return;
    }
    if (state.kind === 'error' && state.title === CHALLENGE_EXPIRED.title) {
      setState({ kind: 'idle' });
    }
  }, [challenge, state.kind]);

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

  async function handlePaste() {
    try {
      const text = await navigator.clipboard.readText();
      const digits = text.replace(/\D/g, '').slice(0, 6);
      if (digits) setCode(digits);
    } catch {
      // Clipboard sin permiso: no-op silencioso.
    }
  }

  async function submitCode(value: string) {
    if (!challenge) {
      setState({ kind: 'error', ...CHALLENGE_EXPIRED });
      return;
    }
    if (state.kind === 'locked' || state.kind === 'submitting') return;

    if (!/^\d{6}$/.test(value)) {
      setState({ kind: 'error', ...CODE_INVALID });
      setAttemptsLeft((prev) => (prev === null ? 4 : Math.max(0, prev - 1)));
      setCode('');
      return;
    }

    setState({ kind: 'submitting' });
    try {
      const response = await backofficeTwoFactorVerifyRequest({
        challenge,
        code: value,
      });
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
          'session',
        );
        setRole(response.user.role);
        router.push(continueTo);
        router.refresh();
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
        setState({ kind: 'error', ...CHALLENGE_EXPIRED });
        setCode('');
        return;
      }

      setState({ kind: 'error', ...CODE_INVALID });
      setAttemptsLeft((prev) => (prev === null ? 4 : Math.max(0, prev - 1)));
      setCode('');
    } catch (err) {
      logError('admin-2fa', err);
      setState({
        kind: 'error',
        title: 'Error verificando código.',
        body: 'No hemos podido validar el código. Inténtalo de nuevo.',
      });
      setAttemptsLeft((prev) => (prev === null ? 4 : Math.max(0, prev - 1)));
    }
  }

  const isLocked = state.kind === 'locked';
  const isSubmitting = state.kind === 'submitting';
  const errorTitle = state.kind === 'error' ? state.title : null;
  const errorBody = state.kind === 'error' ? state.body : null;
  const alertTitle = state.kind === 'locked' ? 'Verificación bloqueada' : errorTitle;
  const alertBody = state.kind === 'locked' ? state.message : errorBody;
  const recoveryHref =
    continueTo === ADMIN_ROUTES.dashboard()
      ? `${ADMIN_ROUTES.login.recovery()}${emailHint ? `?email=${encodeURIComponent(emailHint)}` : ''}`
      : `${ADMIN_ROUTES.login.recovery()}?continue=${encodeURIComponent(continueTo)}${emailHint ? `&email=${encodeURIComponent(emailHint)}` : ''}`;
  const twoFactorRecoveryHref =
    ADMIN_ROUTES.login.twoFa.recovery() +
    '?challenge=' +
    encodeURIComponent(challenge) +
    '&continue=' +
    encodeURIComponent(continueTo) +
    (emailHint ? '&email=' + encodeURIComponent(emailHint) : '');
  const requestNewLinkHref =
    continueTo === ADMIN_ROUTES.dashboard()
      ? ADMIN_ROUTES.login.magicLink()
      : `${ADMIN_ROUTES.login.magicLink()}?continue=${encodeURIComponent(continueTo)}`;

  const errorMessage =
    state.kind === 'locked' ? state.message : state.kind === 'error' ? state.body : null;

  return (
    <div
      data-brand="v2"
      data-page-id="PAGE-R-admin.C002-2fa-verify"
      className="relative flex min-h-screen flex-col overflow-hidden bg-[var(--brand-v2-color-surface-page)] lg:grid lg:grid-cols-2"
    >
      <aside
        className="relative flex flex-col gap-[var(--brand-v2-space-hero-stack)] bg-[var(--brand-v2-color-surface-hero-bg)] px-[var(--brand-v2-space-mobile-x)] py-[var(--brand-v2-space-mobile-y)] lg:justify-between lg:gap-0 lg:px-[var(--brand-v2-space-hero-x)] lg:py-[var(--brand-v2-space-hero-y)]"
        data-component-id="CMP-AUTH-v2-Hero"
      >
        <div className="flex flex-col gap-[var(--brand-v2-space-hero-stack)]">
          <div className="flex flex-col gap-0.5">
            <BrandLockup />
            <span className="font-mono text-[length:var(--text-2xs)] font-bold uppercase tracking-[0.18em] text-[color:var(--color-accent)]">
              Backoffice
            </span>
          </div>
          <span className="inline-flex w-fit items-center rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-primary)] px-[var(--brand-v2-space-pill-px)] py-[var(--brand-v2-space-pill-py)] font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-caption-tight-size)] font-[number:var(--brand-v2-text-button-label-weight)] uppercase tracking-[var(--brand-v2-text-caption-tight-letter-spacing)] text-[var(--brand-v2-color-text-primary)]">
            {isStepUp ? 'Paso adicional' : 'Doble factor'}
          </span>
        </div>

        <div className="flex flex-col gap-[var(--brand-v2-space-hero-stack)]">
          <p className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-display-hero-size-mobile)] font-[number:var(--brand-v2-text-display-hero-weight)] italic leading-[var(--brand-v2-text-display-hero-line-height-mobile)] tracking-[var(--brand-v2-text-display-hero-letter-spacing-mobile)] text-[var(--brand-v2-color-text-primary)] lg:text-[length:var(--brand-v2-text-display-hero-size)] lg:leading-[var(--brand-v2-text-display-hero-line-height)] lg:tracking-[var(--brand-v2-text-display-hero-letter-spacing)]">
            <span className="block">Verifica</span>
            <span className="block">tu código.</span>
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
        <div className="flex w-full flex-col gap-[var(--brand-v2-space-form-stack)] lg:max-w-[var(--brand-v2-space-form-column-width)]">
          <header className="flex flex-col gap-[var(--brand-v2-space-title-gap)]">
            <span className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-caption-wide-size)] font-[number:var(--brand-v2-text-caption-wide-weight)] uppercase tracking-[var(--brand-v2-text-caption-wide-letter-spacing)] text-[var(--brand-v2-color-text-secondary)]">
              Backoffice · 2FA
            </span>
            <h1 className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-title-h1-size)] font-[number:var(--brand-v2-text-title-h1-weight)] leading-[var(--brand-v2-text-title-h1-line-height)] text-[var(--brand-v2-color-text-primary)]">
              Verifica tu código
            </h1>
            <p className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-size)] leading-[var(--brand-v2-text-body-line-height)] text-[var(--brand-v2-color-text-secondary)]">
              {challenge
                ? 'Comprobamos el token y, si es correcto, te llevamos directamente al panel.'
                : 'Tu intento de login ha caducado. Vuelve a solicitar un enlace.'}
            </p>
          </header>

          {process.env.NODE_ENV !== 'production' && (
            <div className="rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-surface-muted)] px-[var(--brand-v2-space-input-px)] py-[var(--brand-v2-space-input-py)] font-mono text-[length:var(--brand-v2-text-input-helper-error-size)] text-[var(--brand-v2-color-text-secondary)]">
              Dev · code TOTP:{' '}
              <strong className="text-[var(--brand-v2-color-text-primary)]">123456</strong>
            </div>
          )}

          <div
            className="flex w-full flex-col gap-[var(--brand-v2-space-form-stack)]"
            aria-busy={isSubmitting || undefined}
          >
            {alertTitle && (
              <div
                role="alert"
                aria-live="polite"
                id={errorId}
                className="rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-danger-bg)] px-[var(--brand-v2-space-input-px)] py-[var(--brand-v2-space-input-py)] font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-input-helper-error-size)] text-[var(--brand-v2-color-danger-text)]"
                data-component-id="CMP-R-admin.C002-2faError"
              >
                <div className="font-semibold">{alertTitle}</div>
                <div className="mt-1">{alertBody}</div>
                {attemptsLeft !== null && attemptsLeft > 0 && (
                  <div className="mt-1">Te quedan {attemptsLeft} intentos.</div>
                )}
                {state.kind === 'locked' && lockoutCountdown !== null && (
                  <div className="mt-1">
                    Verificación bloqueada · disponible de nuevo en{' '}
                    {formatCountdown(lockoutCountdown)}.
                  </div>
                )}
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
                  invalid={!!errorMessage}
                  describedById={errorMessage ? errorId : undefined}
                  autoFocus
                />
              </div>

              <div className="flex items-center justify-center gap-[var(--space-progress-hint)]">
                <Clock
                  className="h-[var(--size-icon-sm)] w-[var(--size-icon-sm)] text-[var(--brand-v2-color-danger-text)]"
                  aria-hidden="true"
                />
                <span className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-hint-size)] font-[number:var(--brand-v2-text-button-label-weight)] text-[var(--brand-v2-color-danger-text)]">
                  Código válido {formatCountdown(secondsLeft)}
                </span>
              </div>

              <button
                type="submit"
                disabled={isLocked || isSubmitting || code.length !== 6}
                className="inline-flex h-auto items-center justify-center rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-primary)] px-[var(--brand-v2-space-button-px)] py-[var(--brand-v2-space-button-py)] font-[family-name:var(--brand-v2-font-family-body)] font-[number:var(--brand-v2-text-button-label-weight)] text-[length:var(--brand-v2-text-button-label-size)] text-[var(--brand-v2-color-text-primary)] uppercase tracking-wide shadow-none transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
                data-component-id="CMP-R-admin.C002-2faSubmit"
              >
                {isSubmitting ? 'Verificando…' : isLocked ? 'Bloqueado' : 'Verificar'}
              </button>

              <Link
                href={twoFactorRecoveryHref}
                className="text-[var(--brand-v2-color-text-secondary)] underline-offset-4 hover:text-[var(--brand-v2-color-text-primary)] hover:underline"
              >
                Usar un código de recuperación
              </Link>
              <div className="flex items-center justify-between gap-4 font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-hint-size)]">
                <button
                  type="button"
                  onClick={handlePaste}
                  className="inline-flex items-center gap-2 text-[var(--brand-v2-color-text-secondary)] underline-offset-4 hover:text-[var(--brand-v2-color-text-primary)] hover:underline"
                >
                  <Clipboard
                    className="h-[var(--size-icon-sm)] w-[var(--size-icon-sm)]"
                    aria-hidden="true"
                  />
                  Pegar código
                </button>
                <Link
                  href={twoFactorRecoveryHref}
                  className="text-[var(--brand-v2-color-text-secondary)] underline-offset-4 hover:text-[var(--brand-v2-color-text-primary)] hover:underline"
                >
                  Recuperar contraseña
                </Link>
              </div>

              <div className="flex items-center justify-between font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-hint-size)]">
                <Link
                  href={requestNewLinkHref}
                  className="text-[var(--brand-v2-color-text-secondary)] underline-offset-4 hover:text-[var(--brand-v2-color-text-primary)] hover:underline"
                >
                  Solicitar nuevo enlace
                </Link>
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
        </div>
      </section>
    </div>
  );
}

function formatCountdown(seconds: number): string {
  const total = Math.max(0, seconds);
  const mm = String(Math.floor(total / 60)).padStart(2, '0');
  const ss = String(total % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}
