'use client';

import { BackofficeBrandLockup } from '@/components/auth/backoffice-brand-lockup';
import { BackofficeIcon } from '@/components/auth/backoffice-icon';
import {
  BackofficePasswordRecoveryRequestSchema,
  backofficePasswordRecoveryRequest,
} from '@/features/admin/api/contracts/backoffice-auth.contract';
import { ADMIN_ROUTES } from '@/lib/admin/routes';
import { logError } from '@/lib/log-error';
import { safeInternalPath } from '@shared/utils/safe-path';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useId, useRef, useState } from 'react';

// PAGE-R-admin.C003-recovery — solicitud de recuperación de contraseña.
// Mantiene branding Backoffice V2 y anti-enumeración: la UI no revela si el
// correo existe o si tiene acceso; siempre guía a revisar el email.

type SubmitState =
  | { kind: 'idle' }
  | { kind: 'submitting' }
  | { kind: 'error'; message: string }
  | { kind: 'success' };

const RECOVERY_SUCCESS_TITLE = 'Revisa tu correo';
const RECOVERY_SUCCESS_MESSAGE =
  'Si existe una cuenta con ese correo, te hemos enviado un enlace para restablecer tu contraseña. Revisa tu bandeja de entrada.';

export default function AdminRecoveryRequestPage() {
  return (
    <Suspense fallback={null}>
      <AdminRecoveryRequestContent />
    </Suspense>
  );
}

function AdminRecoveryRequestContent() {
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get('email') ?? '';
  const continueTo = safeInternalPath(searchParams.get('continue'), ADMIN_ROUTES.dashboard());
  const loginHref =
    continueTo === ADMIN_ROUTES.dashboard()
      ? ADMIN_ROUTES.login()
      : `${ADMIN_ROUTES.login()}?continue=${encodeURIComponent(continueTo)}`;

  const [email, setEmail] = useState(initialEmail);
  const [emailTouched, setEmailTouched] = useState(false);
  const [emailError, setEmailError] = useState<string | undefined>();
  const [serverError, setServerError] = useState<string | undefined>();
  const [state, setState] = useState<SubmitState>({ kind: 'idle' });
  const inputRef = useRef<HTMLInputElement>(null);
  const errorId = useId();

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const isSubmitting = state.kind === 'submitting';
  const sent = state.kind === 'success';

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting || sent) return;

    setServerError(undefined);
    setEmailTouched(true);

    const parsed = BackofficePasswordRecoveryRequestSchema.safeParse({
      email: email.trim(),
    });
    if (!parsed.success) {
      const issue = parsed.error.issues.find((item) => item.path[0] === 'email');
      setEmailError(issue?.message ?? 'Email inválido.');
      return;
    }

    setEmailError(undefined);
    setState({ kind: 'submitting' });

    try {
      await backofficePasswordRecoveryRequest(parsed.data);
      setState({ kind: 'success' });
    } catch (err) {
      logError('admin-recovery-request', err);
      setState({
        kind: 'error',
        message: 'No hemos podido procesar la solicitud. Inténtalo de nuevo.',
      });
      setServerError('No hemos podido procesar la solicitud. Inténtalo de nuevo.');
    }
  }

  return (
    <div
      data-brand="v2"
      data-page-id="PAGE-R-admin.C003-recovery"
      className="relative flex min-h-screen flex-col overflow-hidden bg-[var(--brand-v2-color-surface-page)] lg:grid lg:h-screen lg:grid-cols-2 lg:bg-transparent"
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
              name="shield-check"
              size={48}
              className="text-[color:var(--brand-v2-color-text-primary)]"
            />
          </span>
          <p className="text-center font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-display-hero-size-mobile)] font-[number:var(--brand-v2-text-display-hero-weight)] uppercase italic leading-none tracking-[var(--brand-v2-text-display-hero-letter-spacing-mobile)] lg:text-[length:var(--brand-v2-text-display-hero-size)] lg:tracking-[var(--brand-v2-text-display-hero-letter-spacing)]">
            <span className="block text-[color:var(--color-primary-deep)]">RECUPERA</span>
            <span className="block text-[color:var(--brand-v2-color-text-primary)]">
              TU ACCESO.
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
            OPTIMIZACIÓN DE ALTO RENDIMIENTO
          </span>
        </div>
      </aside>

      <section
        className="relative z-10 flex flex-1 flex-col items-center bg-[var(--brand-v2-color-surface-page)] px-[var(--brand-v2-space-mobile-x)] py-[var(--brand-v2-space-mobile-y)] lg:h-screen lg:overflow-y-auto lg:px-[var(--brand-v2-space-hero-right)] lg:py-[var(--brand-v2-space-hero-y)]"
        data-component-id="CMP-AUTH-v2-FormPanel"
      >
        <div className="flex w-full flex-1 flex-col justify-center lg:max-w-[var(--brand-v2-space-form-column-width)]">
          <div
            className="flex w-full flex-col gap-[var(--brand-v2-space-form-stack)]"
            data-component-id="CMP-R003.C001-AUTH-RecoveryRequestCard"
          >
            {sent ? (
              <div
                className="flex flex-col gap-[var(--brand-v2-space-form-stack)]"
                role="status"
                aria-live="polite"
              >
                <header className="flex flex-col gap-[var(--brand-v2-space-title-gap)]">
                  <h1 className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-title-h1-size)] font-[number:var(--brand-v2-text-title-h1-weight)] leading-[var(--brand-v2-text-title-h1-line-height)] text-[var(--brand-v2-color-text-primary)]">
                    {RECOVERY_SUCCESS_TITLE}
                  </h1>
                  <p className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-size)] leading-[var(--brand-v2-text-body-line-height)] text-[var(--brand-v2-color-text-secondary)]">
                    {RECOVERY_SUCCESS_MESSAGE}
                  </p>
                </header>
                <p className="text-center font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-hint-size)] text-[var(--brand-v2-color-text-secondary)]">
                  <Link
                    href={loginHref}
                    className="font-semibold text-[var(--brand-v2-color-text-primary)] underline-offset-4 hover:underline"
                  >
                    ← Volver a iniciar sesión
                  </Link>
                </p>
              </div>
            ) : (
              <>
                <header className="flex flex-col gap-[var(--brand-v2-space-title-gap)]">
                  <h1 className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-title-h1-size)] font-[number:var(--brand-v2-text-title-h1-weight)] leading-[var(--brand-v2-text-title-h1-line-height)] text-[var(--brand-v2-color-text-primary)]">
                    Recuperar contraseña
                  </h1>
                  <p className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-size)] leading-[var(--brand-v2-text-body-line-height)] text-[var(--brand-v2-color-text-secondary)]">
                    Te enviaremos un enlace por email para que puedas cambiar tu contraseña.
                  </p>
                </header>

                <form
                  onSubmit={handleSubmit}
                  noValidate
                  className="flex flex-col gap-[var(--brand-v2-space-form-stack)]"
                  aria-busy={isSubmitting || undefined}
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
                      Email
                    </span>
                    <div className="relative">
                      <BackofficeIcon
                        name="mail"
                        size={17}
                        className="pointer-events-none absolute left-[var(--brand-v2-space-input-px)] top-1/2 -translate-y-1/2 text-[var(--color-text-faint)]"
                        aria-hidden="true"
                      />
                      <input
                        ref={inputRef}
                        type="email"
                        autoComplete="email"
                        autoCapitalize="off"
                        autoCorrect="off"
                        spellCheck={false}
                        required
                        maxLength={254}
                        value={email}
                        disabled={isSubmitting}
                        onChange={(event) => {
                          setEmail(event.target.value);
                          if (emailTouched) setEmailError(undefined);
                        }}
                        onBlur={() => setEmailTouched(true)}
                        aria-invalid={Boolean(emailError)}
                        aria-describedby={emailError ? errorId : undefined}
                        className="h-[var(--brand-v2-size-input-height)] w-full rounded-[var(--brand-v2-radius-pill)] border-0 bg-[var(--brand-v2-color-surface-muted)] py-[var(--brand-v2-space-input-py)] pl-11 pr-[var(--brand-v2-space-input-px)] font-[family-name:var(--brand-v2-font-family-body)] text-[var(--brand-v2-color-text-primary)] outline-none transition-colors focus:ring-2 focus:ring-[var(--brand-v2-color-primary)] disabled:opacity-60"
                      />
                    </div>
                    {emailError ? (
                      <span
                        id={errorId}
                        role="alert"
                        className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-input-helper-error-size)] text-[var(--brand-v2-color-danger-text)]"
                      >
                        {emailError}
                      </span>
                    ) : (
                      <span className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-input-helper-error-size)] text-[var(--brand-v2-color-text-secondary)]">
                        Te enviaremos un enlace seguro para restablecer la contraseña.
                      </span>
                    )}
                  </label>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex h-auto items-center justify-center rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-primary)] px-[var(--brand-v2-space-button-px)] py-[var(--brand-v2-space-button-py)] font-[family-name:var(--brand-v2-font-family-body)] font-[number:var(--brand-v2-text-button-label-weight)] text-[length:var(--brand-v2-text-button-label-size)] text-[var(--brand-v2-color-text-primary)] uppercase tracking-wide shadow-none transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isSubmitting ? 'Enviando…' : 'Enviar enlace de recuperación'}
                  </button>

                  <div className="flex items-start gap-3 rounded-[var(--brand-v2-radius-checkbox)] border-[1.5px] border-[var(--brand-v2-color-primary)] bg-[var(--color-primary-soft)] px-4 py-3.5">
                    <BackofficeIcon
                      name="shield"
                      size={18}
                      className="mt-px shrink-0 text-[color:var(--brand-v2-color-text-primary)]"
                      aria-hidden="true"
                    />
                    <div className="flex flex-col gap-px">
                      <p className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-hint-size)] font-semibold text-[var(--brand-v2-color-text-primary)]">
                        Por tu seguridad, no revelamos si el email existe
                      </p>
                      <p className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-hint-size)] text-[var(--brand-v2-color-text-secondary)]">
                        Si está registrado, recibirás el enlace en segundos
                      </p>
                    </div>
                  </div>

                  <p className="text-center font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-hint-size)] text-[var(--brand-v2-color-text-secondary)]">
                    <Link
                      href={loginHref}
                      className="font-semibold text-[var(--brand-v2-color-text-primary)] underline-offset-4 hover:underline"
                    >
                      ← Volver a iniciar sesión
                    </Link>
                  </p>
                </form>
              </>
            )}
          </div>
        </div>

        <div className="mt-[var(--brand-v2-space-form-stack)] flex w-full flex-col items-center justify-between gap-[var(--brand-v2-space-progress-hint)] sm:flex-row lg:max-w-[var(--brand-v2-space-form-column-width)]">
          <span className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-caption-wide-size)] text-[var(--color-text-faint)]">
            © 2026 TrainingView
          </span>
          <span className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-caption-wide-size)] font-[number:var(--brand-v2-text-caption-wide-weight)] uppercase tracking-[var(--brand-v2-text-caption-wide-letter-spacing)] text-[var(--color-text-faint)]">
            Privacidad · Términos · Soporte
          </span>
        </div>
      </section>
    </div>
  );
}
