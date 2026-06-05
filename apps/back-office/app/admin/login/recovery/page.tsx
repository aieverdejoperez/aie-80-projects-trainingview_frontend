'use client';

import {
  AdminRecoveryRequestSchema,
  adminRecoveryRequest,
} from '@/features/admin/api/contracts/auth-admin.contract';
import { useAdminPermissionStore } from '@/lib/admin/permission-store';
import { ADMIN_ROUTES } from '@/lib/admin/routes';
import { useAdminSessionStore } from '@/lib/admin/session-store';
import { logError } from '@/lib/log-error';
import { applyTheme, getThemeById } from '@shared/theme';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';

// PAGE-R-admin.C003-recovery — código de recuperación 8 chars uppercase.
// Single-use · backend decrementa contador. <=2 restantes → warning UI.
// MIGRADO A BRANDING V2 — 2026-06-02. Split-hero responsive con badge Backoffice.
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
  const continueTo = searchParams.get('continue') ?? ADMIN_ROUTES.dashboard();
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
    if (!challenge) router.replace(ADMIN_ROUTES.login());
  }, [challenge, router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!challenge) return;
    if (state.kind === 'submitting') return;

    const parsed = AdminRecoveryRequestSchema.safeParse({ challenge, code });
    if (!parsed.success) {
      setState({
        kind: 'error',
        message: 'Código de recuperación inválido (debe ser 8 chars).',
      });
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
        setTimeout(() => router.push(continueTo), 1500);
        return;
      }
      if (response.code === 'session_expired') {
        router.replace(`${ADMIN_ROUTES.login()}?reason=session_expired`);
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
      logError('admin-recovery', err);
      setState({ kind: 'error', message: 'Error verificando código.' });
    }
  }

  const isSubmitting = state.kind === 'submitting';
  const errorMessage = state.kind === 'error' ? state.message : null;
  const successInfo = state.kind === 'success' ? state : null;

  return (
    <div
      data-brand="v2"
      data-page-id="PAGE-R-admin.C003-recovery"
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
            Recovery
          </span>
        </div>

        <div className="flex flex-col gap-[var(--brand-v2-space-hero-stack)]">
          <p className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-display-hero-size-mobile)] font-[number:var(--brand-v2-text-display-hero-weight)] italic leading-[var(--brand-v2-text-display-hero-line-height-mobile)] tracking-[var(--brand-v2-text-display-hero-letter-spacing-mobile)] text-[var(--brand-v2-color-text-primary)] lg:text-[length:var(--brand-v2-text-display-hero-size)] lg:leading-[var(--brand-v2-text-display-hero-line-height)] lg:tracking-[var(--brand-v2-text-display-hero-letter-spacing)]">
            <span className="block">Código de</span>
            <span className="block">recuperación.</span>
          </p>
          <p className="max-w-[420px] font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-size)] font-[number:var(--brand-v2-text-body-weight)] leading-[var(--brand-v2-text-body-line-height)] text-[var(--brand-v2-color-text-secondary)]">
            {emailHint
              ? `Cuenta ${emailHint}. Introduce uno de tus códigos de un solo uso (8 caracteres alfanuméricos).`
              : 'Introduce uno de tus códigos de un solo uso (8 caracteres alfanuméricos).'}
          </p>
        </div>
      </aside>

      <section
        className="flex flex-1 items-start justify-center bg-[var(--brand-v2-color-surface-page)] px-[var(--brand-v2-space-mobile-x)] py-[var(--brand-v2-space-mobile-y)] lg:items-center lg:p-[var(--brand-v2-space-hero-right)]"
        data-component-id="CMP-AUTH-v2-FormPanel"
      >
        <div
          className="flex w-full flex-col gap-[var(--brand-v2-space-form-stack)] lg:max-w-[var(--brand-v2-space-form-column-width)]"
          data-component-id="CMP-R-admin.C003-RecoveryCard"
        >
          <header className="flex flex-col gap-[var(--brand-v2-space-title-gap)]">
            <span className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-caption-wide-size)] font-[number:var(--brand-v2-text-caption-wide-weight)] uppercase tracking-[var(--brand-v2-text-caption-wide-letter-spacing)] text-[var(--brand-v2-color-text-secondary)]">
              Backoffice · recovery
            </span>
            <h1 className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-title-h1-size)] font-[number:var(--brand-v2-text-title-h1-weight)] leading-[var(--brand-v2-text-title-h1-line-height)] text-[var(--brand-v2-color-text-primary)]">
              Código de recuperación
            </h1>
          </header>

          {process.env.NODE_ENV !== 'production' && (
            <div className="rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-surface-muted)] px-[var(--brand-v2-space-input-px)] py-[var(--brand-v2-space-input-py)] font-mono text-[length:var(--brand-v2-text-input-helper-error-size)] text-[var(--brand-v2-color-text-secondary)]">
              Dev · cualquier código 8 chars [A-Z0-9]. Ej:{' '}
              <strong className="text-[var(--brand-v2-color-text-primary)]">MOCK1234</strong>
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            noValidate
            className="flex flex-col gap-[var(--brand-v2-space-form-stack)]"
          >
            <label
              htmlFor="admin-recovery-code"
              className="flex flex-col gap-[var(--brand-v2-space-input-stack)]"
            >
              <span className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-input-label-size)] font-[number:var(--brand-v2-text-input-label-weight)] uppercase tracking-wide text-[var(--brand-v2-color-text-primary)]">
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
                className="h-[var(--brand-v2-size-input-height)] rounded-[var(--brand-v2-radius-pill)] border-0 bg-[var(--brand-v2-color-surface-muted)] px-[var(--brand-v2-space-input-px)] py-[var(--brand-v2-space-input-py)] text-center font-mono text-[18px] tracking-[0.3em] text-[var(--brand-v2-color-text-primary)] outline-none transition-colors focus:ring-2 focus:ring-[var(--brand-v2-color-primary)] disabled:opacity-60"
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
                className="rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-danger-bg)] px-[var(--brand-v2-space-input-px)] py-[var(--brand-v2-space-input-py)] font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-input-helper-error-size)] text-[var(--brand-v2-color-danger-text)]"
                data-component-id="CMP-R-admin.C003-RecoveryError"
              >
                {errorMessage}
              </div>
            )}

            {successInfo && (
              <div
                role="status"
                aria-live="polite"
                className="rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-surface-muted)] px-[var(--brand-v2-space-input-px)] py-[var(--brand-v2-space-input-py)] font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-input-helper-error-size)] text-[var(--brand-v2-color-text-primary)]"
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
                      <span className="text-[var(--brand-v2-color-text-secondary)]">
                        Genera nuevos códigos pronto desde Settings.
                      </span>
                    )}
                  </>
                ) : (
                  <span className="text-[var(--brand-v2-color-text-secondary)]">
                    Era tu último código. Genera nuevos en Settings.
                  </span>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting || code.length !== 8 || !!successInfo}
              className="inline-flex h-auto items-center justify-center rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-primary)] px-[var(--brand-v2-space-button-px)] py-[var(--brand-v2-space-button-py)] font-[family-name:var(--brand-v2-font-family-body)] font-[number:var(--brand-v2-text-button-label-weight)] text-[length:var(--brand-v2-text-button-label-size)] text-[var(--brand-v2-color-text-primary)] uppercase tracking-wide shadow-none transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {successInfo ? 'Acceso concedido…' : isSubmitting ? 'Verificando…' : 'Acceder'}
            </button>

            <div className="flex items-center justify-between font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-hint-size)]">
              {challenge ? (
                <Link
                  href={{
                    pathname: ADMIN_ROUTES.login.twoFa(),
                    query: {
                      challenge,
                      email: emailHint,
                      continue: continueTo,
                    },
                  }}
                  className="text-[var(--brand-v2-color-text-secondary)] underline-offset-4 hover:text-[var(--brand-v2-color-text-primary)] hover:underline"
                >
                  ← Volver a TOTP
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
