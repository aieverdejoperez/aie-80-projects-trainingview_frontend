'use client';

import {
  AdminRecoveryRequestSchema,
  adminRecoveryRequest,
} from '@/features/admin/api/contracts/auth-admin.contract';
import { useAdminPermissionStore } from '@/lib/admin/permission-store';
import { useAdminSessionStore } from '@/lib/admin/session-store';
import { applyTheme, getThemeById } from '@/lib/theme/themes';
import { cn } from '@/lib/utils/cn';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';

// PAGE-R-admin.C003-recovery — código de recuperación 8 chars uppercase.
// Single-use · backend decrementa contador. <=2 restantes → warning UI.
// Detalle: ADR admin-002 + R025_BACKOFFICE_SPEC.md §4.1.

type SubmitState =
  | { kind: 'idle' }
  | { kind: 'submitting' }
  | { kind: 'error'; message: string }
  | { kind: 'success'; remaining: number };

export default function AdminRecoveryPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const challenge = searchParams.get('challenge');
  const continueTo = searchParams.get('continue') ?? '/admin/dashboard';
  const emailHint = searchParams.get('email') ?? '';

  const sessionLogin = useAdminSessionStore((s) => s.login);
  const setRole = useAdminPermissionStore((s) => s.setRole);

  const [code, setCode] = useState('');
  const [state, setState] = useState<SubmitState>({ kind: 'idle' });
  const errorId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const theme = getThemeById('data-executive');
    if (theme) applyTheme(theme);
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!challenge) router.replace('/admin/login');
  }, [challenge, router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!challenge) return;
    if (state.kind === 'submitting') return;

    const parsed = AdminRecoveryRequestSchema.safeParse({ challenge, code });
    if (!parsed.success) {
      setState({ kind: 'error', message: 'Código de recuperación inválido (debe ser 8 chars).' });
      return;
    }

    setState({ kind: 'submitting' });
    try {
      const response = await adminRecoveryRequest(parsed.data);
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
        setState({ kind: 'success', remaining: response.remaining_codes });
        // Mostrar confirmación + redirect tras 1.5s para que el admin vea remaining_codes
        setTimeout(() => router.push(continueTo), 1500);
        return;
      }
      if (response.code === 'session_expired') {
        router.replace('/admin/login?reason=session_expired');
        return;
      }
      if (response.code === 'recovery_exhausted') {
        setState({
          kind: 'error',
          message: 'No quedan códigos de recuperación. Contacta con super_admin para regenerar.',
        });
        return;
      }
      setState({ kind: 'error', message: 'Código de recuperación inválido.' });
    } catch (err) {
      console.error('[admin-recovery] error:', err);
      setState({ kind: 'error', message: 'Error verificando código.' });
    }
  }

  const isSubmitting = state.kind === 'submitting';
  const errorMessage = state.kind === 'error' ? state.message : null;
  const successInfo = state.kind === 'success' ? state : null;

  return (
    <div className="flex min-h-screen items-center justify-center bg-[color:var(--color-bg)] px-6 py-10">
      <div className="w-full max-w-[440px]">
        <div className="mb-6">
          <div className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-accent)]">
            Backoffice · recovery
          </div>
          <h2 className="mt-1 font-[family-name:var(--font-display)] text-[26px] font-semibold tracking-[-0.025em] text-[color:var(--color-text-strong)]">
            Código de recuperación
          </h2>
          <p className="mt-1 text-[13px] text-[color:var(--color-text-muted)]">
            {emailHint
              ? `Cuenta ${emailHint}. Introduce uno de tus códigos de un solo uso (8 caracteres alfanuméricos).`
              : 'Introduce uno de tus códigos de un solo uso (8 caracteres alfanuméricos).'}
          </p>
          {process.env.NODE_ENV !== 'production' && (
            <p className="mt-2 rounded-md border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-2.5 py-1.5 font-mono text-[10.5px] text-[color:var(--color-text-faint)]">
              Dev · cualquier código 8 chars [A-Z0-9] válido. Ej:{' '}
              <strong className="text-[color:var(--color-text)]">MOCK1234</strong>
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <label htmlFor="admin-recovery-code" className="flex flex-col gap-1.5">
            <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
              Código de recuperación
            </span>
            <input
              ref={inputRef}
              id="admin-recovery-code"
              autoComplete="one-time-code"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={8}
              required
              value={code}
              disabled={isSubmitting || !!successInfo}
              onChange={(e) =>
                setCode(
                  e.target.value
                    .toUpperCase()
                    .replace(/[^A-Z0-9]/g, '')
                    .slice(0, 8),
                )
              }
              className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-3 text-center font-mono text-[18px] tracking-[0.3em] text-[color:var(--color-text-strong)] outline-none ring-2 ring-transparent transition-all focus:border-[color:var(--color-primary)] focus:ring-[color:var(--color-primary-soft)] disabled:opacity-60"
              aria-invalid={!!errorMessage}
              aria-describedby={errorMessage ? errorId : undefined}
              data-component-id="CMP-R-admin.C003-RecoveryInput"
            />
          </label>

          {errorMessage && (
            <div
              id={errorId}
              role="alert"
              aria-live="polite"
              className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-2 text-[12.5px] text-[color:var(--color-text)]"
              data-component-id="CMP-R-admin.C003-RecoveryError"
            >
              {errorMessage}
            </div>
          )}

          {successInfo && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-3 py-2 text-[12.5px] text-[color:var(--color-text)]"
              data-component-id="CMP-R-admin.C003-RecoverySuccess"
            >
              Código aceptado.{' '}
              {successInfo.remaining > 0 ? (
                <>
                  Quedan{' '}
                  <strong>
                    {successInfo.remaining} {successInfo.remaining === 1 ? 'código' : 'códigos'}
                  </strong>{' '}
                  restantes.{' '}
                  {successInfo.remaining <= 2 && (
                    <span className="text-[color:var(--color-primary-deep)]">
                      Genera nuevos códigos pronto desde Settings.
                    </span>
                  )}
                </>
              ) : (
                <span className="text-[color:var(--color-primary-deep)]">
                  Era tu último código. Genera nuevos en Settings.
                </span>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting || code.length !== 8 || !!successInfo}
            className={cn(
              'mt-2 flex h-11 items-center justify-center rounded-md text-[13.5px] font-semibold tracking-tight shadow-[var(--shadow-cta)] transition-all',
              'bg-[color:var(--color-primary)] hover:bg-[color:var(--color-primary-deep)]',
              'disabled:cursor-not-allowed disabled:opacity-60',
            )}
            style={{ color: 'rgb(255 255 255)' }}
          >
            {successInfo ? 'Acceso concedido…' : isSubmitting ? 'Verificando…' : 'Acceder'}
          </button>

          <div className="mt-1 flex items-center justify-between text-[11px]">
            {challenge ? (
              <Link
                href={{
                  pathname: '/admin/login/2fa',
                  query: { challenge, email: emailHint, continue: continueTo },
                }}
                className="font-mono uppercase tracking-[0.12em] text-[color:var(--color-text-muted)] underline-offset-4 hover:text-[color:var(--color-primary)] hover:underline"
              >
                ← Volver a TOTP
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
