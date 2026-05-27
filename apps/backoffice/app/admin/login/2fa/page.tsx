'use client';

import { AdminTotpInput } from '@/components/admin/admin-totp-input';
import {
  Admin2FAVerifyRequestSchema,
  admin2FAVerifyRequest,
  formatLockoutMessage,
} from '@/features/admin/api/contracts/auth-admin.contract';
import { isMockAdminApi } from '@/lib/admin/auth-mode';
import { useAdminPermissionStore } from '@/lib/admin/permission-store';
import { useAdminSessionStore } from '@/lib/admin/session-store';
import { applyTheme, getThemeById } from '@/lib/theme/themes';
import { cn } from '@/lib/utils/cn';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useId, useState } from 'react';

// PAGE-R-admin.C002-2fa-verify — TOTP 6 dígitos · auto-advance · lockout 24h.
// Step-up: ?stepUp=true viene de sesión global app principal sin re-pedir password.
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
  const continueTo = searchParams.get('continue') ?? '/admin/dashboard';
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

  // Si llegan sin challenge → redirect a login.
  useEffect(() => {
    if (!challenge) router.replace('/admin/login');
  }, [challenge, router]);

  useEffect(() => {
    if (isMockApi) return;
    router.replace('/admin/login');
  }, [isMockApi, router]);

  // Lockout countdown timer.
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

    const parsed = Admin2FAVerifyRequestSchema.safeParse({ challenge, code: value });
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
      // Error
      if (response.code === 'two_factor_locked') {
        const seconds = response.retry_after_seconds ?? 24 * 60 * 60;
        setState({
          kind: 'locked',
          message: formatLockoutMessage(seconds),
          retryAfterSeconds: seconds,
        });
        // Redirect a /locked tras un breve delay (UX consistent)
        setTimeout(() => router.push('/admin/login/locked?reason=tfa'), 2500);
        return;
      }
      if (response.code === 'session_expired') {
        router.replace('/admin/login?reason=session_expired');
        return;
      }
      setState({ kind: 'error', message: 'Código no válido.' });
      // Limpiar input para reintento rápido
      setCode('');
    } catch (err) {
      console.error('[admin-2fa] error:', err);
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
    <div className="flex min-h-screen items-center justify-center bg-[color:var(--color-bg)] px-6 py-10">
      <div className="w-full max-w-[440px]">
        <div className="mb-6">
          <div className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-accent)]">
            Backoffice · {isStepUp ? 'paso adicional' : '2FA'}
          </div>
          <h2 className="mt-1 font-[family-name:var(--font-display)] text-[26px] font-semibold tracking-[-0.025em] text-[color:var(--color-text-strong)]">
            {isStepUp ? 'Verificación adicional' : 'Verifica tu código'}
          </h2>
          <p className="mt-1 text-[13px] text-[color:var(--color-text-muted)]">
            {emailHint
              ? `Cuenta ${emailHint}. Introduce el código de 6 dígitos de tu app autenticadora.`
              : 'Introduce el código de 6 dígitos de tu app autenticadora.'}
          </p>
          {process.env.NODE_ENV !== 'production' && (
            <p className="mt-2 rounded-md border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-2.5 py-1.5 font-mono text-[10.5px] text-[color:var(--color-text-faint)]">
              Dev · code TOTP: <strong className="text-[color:var(--color-text)]">123456</strong>
            </p>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitCode(code);
          }}
          noValidate
          className="flex flex-col gap-4"
        >
          <AdminTotpInput
            value={code}
            onChange={setCode}
            onComplete={(full) => void submitCode(full)}
            disabled={isLocked || isSubmitting}
            invalid={!!errorMessage && !isLocked}
            describedById={errorMessage ? errorId : undefined}
            autoFocus
          />

          {errorMessage && (
            <div
              id={errorId}
              role="alert"
              aria-live="polite"
              className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-2 text-[12.5px] text-[color:var(--color-text)]"
              data-component-id="CMP-R-admin.C002-2faError"
            >
              {errorMessage}
            </div>
          )}

          <button
            type="submit"
            disabled={isLocked || isSubmitting || code.length !== 6}
            className={cn(
              'mt-2 flex h-11 items-center justify-center rounded-md text-[13.5px] font-semibold tracking-tight shadow-[var(--shadow-cta)] transition-all',
              'bg-[color:var(--color-primary)] hover:bg-[color:var(--color-primary-deep)]',
              'disabled:cursor-not-allowed disabled:opacity-60',
            )}
            style={{ color: 'rgb(255 255 255)' }}
            data-component-id="CMP-R-admin.C002-2faSubmit"
          >
            {isSubmitting ? 'Verificando…' : isLocked ? 'Bloqueado' : 'Verificar'}
          </button>

          <div className="mt-1 flex items-center justify-between text-[11px]">
            {challenge ? (
              <Link
                href={{
                  pathname: '/admin/login/recovery',
                  query: { challenge, email: emailHint, continue: continueTo },
                }}
                className="font-mono uppercase tracking-[0.12em] text-[color:var(--color-text-muted)] underline-offset-4 hover:text-[color:var(--color-primary)] hover:underline"
                data-component-id="CMP-R-admin.C002-RecoveryLink"
              >
                Usar código de recuperación
              </Link>
            ) : (
              <span />
            )}
            <button
              type="button"
              onClick={() => router.push('/admin/login')}
              className="font-mono uppercase tracking-[0.12em] text-[color:var(--color-text-muted)] underline-offset-4 hover:text-[color:var(--color-primary)] hover:underline"
            >
              Cancelar
            </button>
          </div>
        </form>
      </div>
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
