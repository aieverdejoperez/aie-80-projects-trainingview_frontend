'use client';

import { BackofficeBrandLockup } from '@/components/auth/backoffice-brand-lockup';
import { BackofficeIcon } from '@/components/auth/backoffice-icon';
import {
  BackofficeRecoveryConfirmRequestSchema,
  backofficeRecoveryConfirmRequest,
  backofficeRecoveryVerifyRequest,
} from '@/features/admin/api/contracts/backoffice-auth.contract';
import { ADMIN_ROUTES } from '@/lib/admin/routes';
import { logError } from '@/lib/log-error';
import { safeInternalPath } from '@shared/utils/safe-path';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useId, useRef, useState } from 'react';

type Status =
  | { kind: 'verifying' }
  | { kind: 'invalid'; message: string }
  | { kind: 'valid'; email: string }
  | { kind: 'submitting'; email: string }
  | { kind: 'success'; email: string };

function tokenValue(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? '') : (value ?? '');
}

function passwordIssue(value: string): string | undefined {
  if (value.length < 12) return 'Usa al menos 12 caracteres.';
  if (!/[a-z]/.test(value)) return 'Incluye una minúscula.';
  if (!/[A-Z]/.test(value)) return 'Incluye una mayúscula.';
  if (!/\d/.test(value)) return 'Incluye un número.';
  if (!/[^\w\s]/.test(value)) return 'Incluye un símbolo.';
  return undefined;
}

type PasswordStrength = 0 | 1 | 2 | 3 | 4;

function evaluatePassword(password: string): PasswordStrength {
  if (!password) return 0;
  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score++;
  return Math.min(score, 4) as PasswordStrength;
}

const strengthSegmentColors = [
  'bg-[var(--brand-v2-color-border-checkbox)]',
  'bg-[var(--brand-v2-color-danger)]',
  'bg-[var(--color-warn)]',
  'bg-[var(--color-info)]',
  'bg-[var(--color-success)]',
];

const strengthTextColors = [
  'text-[var(--brand-v2-color-text-secondary)]',
  'text-[var(--brand-v2-color-danger)]',
  'text-[var(--color-warn)]',
  'text-[var(--color-info)]',
  'text-[var(--color-success)]',
];

function PasswordStrengthMeter({ password }: { password: string }) {
  if (!password) return null;
  const score = evaluatePassword(password);
  const labels = ['', 'Débil', 'Aceptable', 'Buena', 'Fuerte'];

  return (
    <div
      className="flex flex-col gap-[var(--brand-v2-space-progress-hint)]"
      data-component-id="CMP-R002.C006-AUTH-PasswordStrength"
    >
      <div className="flex gap-1" aria-hidden="true">
        {[1, 2, 3, 4].map((segment) => (
          <span
            key={segment}
            className={`h-[var(--brand-v2-size-meter-bar-h)] flex-1 rounded-full transition ${segment <= score ? strengthSegmentColors[score] : strengthSegmentColors[0]}`}
          />
        ))}
      </div>
      <span
        className={`font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-meter-helper-size)] font-[number:var(--brand-v2-text-meter-helper-weight)] ${strengthTextColors[score]}`}
        aria-live="polite"
      >
        {labels[score]}
      </span>
    </div>
  );
}

export default function AdminRecoveryVerifyPage() {
  return (
    <Suspense fallback={null}>
      <AdminRecoveryVerifyContent />
    </Suspense>
  );
}

function AdminRecoveryVerifyContent() {
  const router = useRouter();
  const params = useParams<{ token?: string | string[] }>();
  const searchParams = useSearchParams();
  const token = tokenValue(params.token);
  const continueTo = safeInternalPath(searchParams.get('continue'), ADMIN_ROUTES.dashboard());
  const loginHref =
    continueTo === ADMIN_ROUTES.dashboard()
      ? ADMIN_ROUTES.login()
      : `${ADMIN_ROUTES.login()}?continue=${encodeURIComponent(continueTo)}`;

  const [state, setState] = useState<Status>({ kind: 'verifying' });
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [passwordError, setPasswordError] = useState<string>();
  const [confirmationError, setConfirmationError] = useState<string>();
  const [serverError, setServerError] = useState<string>();
  const inputRef = useRef<HTMLInputElement>(null);
  const errorId = useId();

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!token) {
        if (alive)
          setState({
            kind: 'invalid',
            message: 'El enlace de recuperación no es válido.',
          });
        return;
      }
      try {
        const res = await backofficeRecoveryVerifyRequest({ token });
        if (!alive) return;
        if (res.valid) {
          setState({ kind: 'valid', email: res.email });
        } else {
          setState({ kind: 'invalid', message: res.errorMessage });
        }
      } catch (err) {
        if (!alive) return;
        logError('admin-recovery-verify', err);
        setState({
          kind: 'invalid',
          message: 'No hemos podido validar el enlace.',
        });
      }
    })();
    return () => {
      alive = false;
    };
  }, [token]);

  useEffect(() => {
    if (state.kind === 'valid') inputRef.current?.focus();
  }, [state.kind]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state.kind !== 'valid') return;
    setServerError(undefined);
    setPasswordError(undefined);
    setConfirmationError(undefined);

    const normalized = password.trim();
    const issue = passwordIssue(normalized);
    if (issue) {
      setPasswordError(issue);
      return;
    }
    if (confirmation.trim() !== normalized) {
      setConfirmationError('Las contraseñas no coinciden.');
      return;
    }

    const parsed = BackofficeRecoveryConfirmRequestSchema.safeParse({
      token,
      newPassword: normalized,
    });
    if (!parsed.success) {
      setServerError('No hemos podido cambiar la contraseña.');
      return;
    }

    setState({ kind: 'submitting', email: state.email });
    try {
      const response = await backofficeRecoveryConfirmRequest({
        token,
        newPassword: normalized,
      });
      if ('success' in response) {
        setState({ kind: 'success', email: state.email });
        return;
      }
      if (response.errorCode === 'password_invalid') {
        setPasswordError(response.errorMessage);
        setState({ kind: 'valid', email: state.email });
        return;
      }
      if (
        response.errorCode === 'reset_token_invalid' ||
        response.errorCode === 'reset_token_expired'
      ) {
        setState({ kind: 'invalid', message: response.errorMessage });
        return;
      }
      setServerError(response.errorMessage || 'No hemos podido cambiar la contraseña.');
      setState({ kind: 'valid', email: state.email });
    } catch (err) {
      logError('admin-recovery-confirm', err);
      setServerError('No hemos podido cambiar la contraseña.');
      setState({ kind: 'valid', email: state.email });
    }
  }
  const busy = state.kind === 'verifying' || state.kind === 'submitting';

  return (
    <div
      className="flex min-h-screen flex-col lg:grid lg:grid-cols-2"
      data-brand="v2"
      data-page-id="PAGE-R-admin.C004-recovery-verify"
    >
      <aside
        className="relative flex flex-col gap-[var(--brand-v2-space-hero-stack)] bg-[var(--color-surface-inset)] px-[var(--brand-v2-space-mobile-x)] py-[var(--brand-v2-space-mobile-y)] lg:px-[var(--brand-v2-space-hero-x)] lg:py-[var(--brand-v2-space-hero-y)]"
        data-component-id="CMP-AUTH-v2-Hero"
      >
        <BackofficeBrandLockup />
        <div className="flex flex-1 flex-col items-center justify-center gap-[var(--brand-v2-space-hero-stack)]">
          <span
            className="flex size-32 items-center justify-center rounded-xl bg-[var(--brand-v2-color-surface-muted)]"
            aria-hidden="true"
          >
            <BackofficeIcon
              name="shield"
              size={48}
              className="text-[color:var(--brand-v2-color-text-primary)]"
            />
          </span>
          <p className="text-center font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-display-hero-size-mobile)] font-[number:var(--brand-v2-text-display-hero-weight)] uppercase italic leading-none tracking-[var(--brand-v2-text-display-hero-letter-spacing-mobile)] lg:text-[length:var(--brand-v2-text-display-hero-size)] lg:tracking-[var(--brand-v2-text-display-hero-letter-spacing)]">
            <span className="block text-[color:var(--color-primary-deep)]">NUEVA</span>
            <span className="block text-[color:var(--brand-v2-color-text-primary)]">
              CONTRASEÑA.
            </span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <BackofficeIcon
            name="zap"
            size={16}
            className="text-[var(--color-text-faint)]"
            aria-hidden="true"
          />
          <span className="font-[family-name:var(--brand-v2-font-family-display)] text-2xs font-medium uppercase tracking-wide text-[var(--color-text-faint)]">
            ACCESO SEGURO
          </span>
        </div>
      </aside>

      <section className="flex flex-1 items-start justify-center bg-[var(--brand-v2-color-surface-page)] px-[var(--brand-v2-space-mobile-x)] py-[var(--brand-v2-space-mobile-y)] lg:h-screen lg:items-center lg:overflow-y-auto lg:px-[var(--brand-v2-space-hero-right)] lg:py-[var(--brand-v2-space-hero-y)]">
        <div className="flex w-full flex-col gap-[var(--brand-v2-space-form-stack)] lg:max-w-[var(--brand-v2-space-form-column-width)]">
          <header className="flex flex-col gap-[var(--brand-v2-space-title-gap)]">
            <h1 className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-title-h1-size)] font-[number:var(--brand-v2-text-title-h1-weight)] leading-[var(--brand-v2-text-title-h1-line-height)] text-[var(--brand-v2-color-text-primary)]">
              Elige una nueva contraseña
            </h1>
            <p className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-size)] leading-[var(--brand-v2-text-body-line-height)] text-[var(--brand-v2-color-text-secondary)]">
              Crea una contraseña nueva para volver a acceder a tu cuenta.
            </p>
          </header>

          {state.kind === 'verifying' ? (
            <div
              role="status"
              aria-live="polite"
              className="rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-surface-muted)] px-[var(--brand-v2-space-input-px)] py-[var(--brand-v2-space-input-py)] font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-hint-size)] text-[var(--brand-v2-color-text-primary)]"
            >
              Verificando enlace de recuperación…
            </div>
          ) : state.kind === 'invalid' ? (
            <div className="flex flex-col gap-4 rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-surface-muted)] px-[var(--brand-v2-space-input-px)] py-[var(--brand-v2-space-input-py)]">
              <p className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-size)] text-[var(--brand-v2-color-text-primary)]">
                {state.message}
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href={ADMIN_ROUTES.login.recovery()}
                  className="inline-flex items-center justify-center rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-primary)] px-[var(--brand-v2-space-button-px)] py-[var(--brand-v2-space-button-py)] font-[family-name:var(--brand-v2-font-family-body)] font-[number:var(--brand-v2-text-button-label-weight)] text-[length:var(--brand-v2-text-button-label-size)] uppercase tracking-wide text-[var(--brand-v2-color-text-on-primary)]"
                >
                  Solicitar otro enlace
                </Link>
                <Link
                  href={loginHref}
                  className="text-[var(--brand-v2-color-text-secondary)] underline-offset-4 hover:text-[var(--brand-v2-color-text-primary)] hover:underline"
                >
                  Volver al login
                </Link>
              </div>
            </div>
          ) : state.kind === 'success' ? (
            <div className="flex flex-col gap-4 rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-surface-muted)] px-[var(--brand-v2-space-input-px)] py-[var(--brand-v2-space-input-py)]">
              <p className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-size)] text-[var(--brand-v2-color-text-primary)]">
                Contraseña actualizada para {state.email}. Ya puedes iniciar sesión con la nueva
                clave.
              </p>
              <Link
                href={loginHref}
                className="inline-flex w-fit items-center justify-center rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-primary)] px-[var(--brand-v2-space-button-px)] py-[var(--brand-v2-space-button-py)] font-[family-name:var(--brand-v2-font-family-body)] font-[number:var(--brand-v2-text-button-label-weight)] text-[length:var(--brand-v2-text-button-label-size)] uppercase tracking-wide text-[var(--brand-v2-color-text-on-primary)]"
              >
                Ir al login
              </Link>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              noValidate
              className="flex flex-col gap-[var(--brand-v2-space-form-stack)]"
              aria-busy={busy || undefined}
            >
              {serverError && (
                <div
                  role="alert"
                  aria-live="polite"
                  className="rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-danger-bg)] px-[var(--brand-v2-space-input-px)] py-[var(--brand-v2-space-input-py)] font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-input-helper-error-size)] text-[var(--brand-v2-color-danger-text)]"
                >
                  {serverError}
                </div>
              )}
              <label className="flex flex-col gap-[var(--brand-v2-space-input-stack)]">
                <span className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-input-label-size)] font-[number:var(--brand-v2-text-input-label-weight)] uppercase tracking-wide text-[var(--brand-v2-color-text-primary)]">
                  Nueva contraseña
                </span>
                <input
                  ref={inputRef}
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={12}
                  value={password}
                  disabled={busy}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setPasswordError(undefined);
                  }}
                  aria-invalid={Boolean(passwordError)}
                  aria-describedby={passwordError ? errorId : undefined}
                  className="h-[var(--brand-v2-size-input-height)] rounded-[var(--brand-v2-radius-pill)] border-0 bg-[var(--brand-v2-color-surface-muted)] px-[var(--brand-v2-space-input-px)] py-[var(--brand-v2-space-input-py)] font-[family-name:var(--brand-v2-font-family-body)] text-[var(--brand-v2-color-text-primary)] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--brand-v2-color-primary)] disabled:opacity-60"
                  placeholder="Nueva contraseña"
                />
                <PasswordStrengthMeter password={password} />
                {passwordError ? (
                  <span
                    id={errorId}
                    role="alert"
                    className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-input-helper-error-size)] text-[var(--brand-v2-color-danger-text)]"
                  >
                    {passwordError}
                  </span>
                ) : (
                  <span className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-input-helper-error-size)] text-[var(--brand-v2-color-text-secondary)]">
                    Mínimo 12 caracteres, con mayúscula, minúscula, número y símbolo.
                  </span>
                )}
              </label>
              <label className="flex flex-col gap-[var(--brand-v2-space-input-stack)]">
                <span className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-input-label-size)] font-[number:var(--brand-v2-text-input-label-weight)] uppercase tracking-wide text-[var(--brand-v2-color-text-primary)]">
                  Confirmar contraseña
                </span>
                <input
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={12}
                  value={confirmation}
                  disabled={busy}
                  onChange={(e) => {
                    setConfirmation(e.target.value);
                    setConfirmationError(undefined);
                  }}
                  aria-invalid={Boolean(confirmationError)}
                  className="h-[var(--brand-v2-size-input-height)] rounded-[var(--brand-v2-radius-pill)] border-0 bg-[var(--brand-v2-color-surface-muted)] px-[var(--brand-v2-space-input-px)] py-[var(--brand-v2-space-input-py)] font-[family-name:var(--brand-v2-font-family-body)] text-[var(--brand-v2-color-text-primary)] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--brand-v2-color-primary)] disabled:opacity-60"
                  placeholder="Repite la nueva contraseña"
                />
                {confirmationError ? (
                  <span className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-input-helper-error-size)] text-[var(--brand-v2-color-danger-text)]">
                    {confirmationError}
                  </span>
                ) : null}
              </label>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex h-auto items-center justify-center rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-primary)] px-[var(--brand-v2-space-button-px)] py-[var(--brand-v2-space-button-py)] font-[family-name:var(--brand-v2-font-family-body)] font-[number:var(--brand-v2-text-button-label-weight)] text-[length:var(--brand-v2-text-button-label-size)] text-[var(--brand-v2-color-text-on-primary)] uppercase tracking-wide shadow-none transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {state.kind === 'submitting' ? 'Guardando…' : 'Guardar contraseña'}
              </button>
              <p className="text-center font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-hint-size)] text-[var(--brand-v2-color-text-secondary)]">
                <Link
                  href={loginHref}
                  className="font-semibold text-[var(--brand-v2-color-text-primary)] underline-offset-4 hover:underline"
                >
                  ← Volver a iniciar sesión
                </Link>
              </p>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
