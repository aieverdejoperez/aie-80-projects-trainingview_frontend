'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  admin2FAVerifyRequest,
  Admin2FAVerifyRequestSchema,
} from '@/lib/api/contracts/auth-admin.contract';
import { useAdminPermissionStore } from '@/lib/admin/permission-store';
import { useAdminSessionStore } from '@/lib/admin/session-store';
import { applyTheme, getThemeById } from '@/lib/theme/themes';
import { cn } from '@/lib/utils/cn';

// PAGE-R-admin.C002-2fa-stub — STUB EJ-02 (cierra el flujo login).
// EJ-03 implementa: 6 cells navegables con teclado, link recovery, recovery codes, lockout 2FA.

export default function Admin2FAStubPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const challenge = searchParams.get('challenge');
  const continueTo = searchParams.get('continue') ?? '/admin/dashboard';
  const emailHint = searchParams.get('email') ?? '';

  const sessionLogin = useAdminSessionStore((s) => s.login);
  const setRole = useAdminPermissionStore((s) => s.setRole);

  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const errorId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const theme = getThemeById('data-executive');
    if (theme) applyTheme(theme);
    inputRef.current?.focus();
  }, []);

  // Si llegan sin challenge → redirect a login.
  useEffect(() => {
    if (!challenge) router.replace('/admin/login');
  }, [challenge, router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!challenge) return;
    setError(null);

    const parsed = Admin2FAVerifyRequestSchema.safeParse({ challenge, code });
    if (!parsed.success) {
      setError('Código no válido.');
      return;
    }

    setSubmitting(true);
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
      if (response.code === 'session_expired') {
        router.replace('/admin/login?reason=session_expired');
        return;
      }
      setError('Código no válido.');
    } catch (err) {
      console.error('[admin-2fa] error:', err);
      setError('Error verificando código.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[color:var(--color-bg)] px-6 py-10">
      <div className="w-full max-w-[420px]">
        <div className="mb-6">
          <div className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-accent)]">
            Backoffice · 2FA
          </div>
          <h2 className="mt-1 font-[family-name:var(--font-display)] text-[26px] font-semibold tracking-[-0.025em] text-[color:var(--color-text-strong)]">
            Verifica tu código
          </h2>
          <p className="mt-1 text-[13px] text-[color:var(--color-text-muted)]">
            {emailHint
              ? `Cuenta ${emailHint}. Introduce el código de 6 dígitos de tu app autenticadora.`
              : 'Introduce el código de 6 dígitos de tu app autenticadora.'}
          </p>
          <p className="mt-2 rounded-md border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-2.5 py-1.5 font-mono text-[10.5px] text-[color:var(--color-text-faint)]">
            EJ-02 stub · code dev: <strong className="text-[color:var(--color-text)]">123456</strong>
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
          <label htmlFor="admin-2fa-code" className="flex flex-col gap-1.5">
            <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
              Código TOTP
            </span>
            <input
              ref={inputRef}
              id="admin-2fa-code"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="\d{6}"
              maxLength={6}
              required
              value={code}
              disabled={submitting}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-3 text-center font-mono text-[20px] tracking-[0.4em] text-[color:var(--color-text-strong)] outline-none ring-2 ring-transparent transition-all focus:border-[color:var(--color-primary)] focus:ring-[color:var(--color-primary-soft)] disabled:opacity-60"
              aria-invalid={!!error}
              aria-describedby={error ? errorId : undefined}
            />
          </label>

          {error && (
            <div
              id={errorId}
              role="alert"
              aria-live="polite"
              className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-2 text-[12.5px] text-[color:var(--color-text)]"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || code.length !== 6}
            className={cn(
              'mt-2 flex h-11 items-center justify-center rounded-md text-[13.5px] font-semibold tracking-tight shadow-[var(--shadow-cta)] transition-all',
              'bg-[color:var(--color-primary)] hover:bg-[color:var(--color-primary-deep)]',
              'disabled:cursor-not-allowed disabled:opacity-60',
            )}
            style={{ color: 'rgb(255 255 255)' }}
          >
            {submitting ? 'Verificando…' : 'Verificar'}
          </button>

          <button
            type="button"
            onClick={() => router.push('/admin/login')}
            className="mt-2 text-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-muted)] underline-offset-4 hover:text-[color:var(--color-primary)] hover:underline"
          >
            Cancelar y volver a login
          </button>
        </form>
      </div>
    </div>
  );
}
