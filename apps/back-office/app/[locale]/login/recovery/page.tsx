'use client';

import {
  BackofficePasswordRecoveryRequestSchema,
  backofficePasswordRecoveryRequest,
} from '@/features/admin/api/contracts/backoffice-auth.contract';
import { ADMIN_ROUTES } from '@/lib/admin/routes';
import { logError } from '@/lib/log-error';
import { BrandLockup } from '@shared/ui';
import { safeInternalPath } from '@shared/utils/safe-path';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';

// PAGE-R-admin.C003-recovery — solicitud de recuperación de contraseña.
// Mantiene branding Backoffice V2 y anti-enumeración: la UI no revela si el
// correo existe o si tiene acceso; siempre guía a revisar el email.

type SubmitState =
  | { kind: 'idle' }
  | { kind: 'submitting' }
  | { kind: 'error'; message: string }
  | { kind: 'success' };

export default function AdminRecoveryRequestPage() {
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

    const parsed = BackofficePasswordRecoveryRequestSchema.safeParse({ email: email.trim() });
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
      className="flex min-h-screen flex-col lg:grid lg:grid-cols-2"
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
            Recuperación
          </span>
        </div>

        <div className="flex flex-col gap-[var(--brand-v2-space-hero-stack)]">
          <p className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-display-hero-size-mobile)] font-[number:var(--brand-v2-text-display-hero-weight)] italic leading-[var(--brand-v2-text-display-hero-line-height-mobile)] tracking-[var(--brand-v2-text-display-hero-letter-spacing-mobile)] text-[var(--brand-v2-color-text-primary)] lg:text-[length:var(--brand-v2-text-display-hero-size)] lg:leading-[var(--brand-v2-text-display-hero-line-height)] lg:tracking-[var(--brand-v2-text-display-hero-letter-spacing)]">
            <span className="block">Recupera</span>
            <span className="block">tu acceso.</span>
          </p>
          <p className="max-w-[420px] font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-size)] font-[number:var(--brand-v2-text-body-weight)] leading-[var(--brand-v2-text-body-line-height)] text-[var(--brand-v2-color-text-secondary)]">
            Introduce el email de tu cuenta de Backoffice. Si tiene acceso autorizado, recibirás un
            enlace para restablecer la contraseña.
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
              Backoffice · recovery
            </span>
            <h1 className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-title-h1-size)] font-[number:var(--brand-v2-text-title-h1-weight)] leading-[var(--brand-v2-text-title-h1-line-height)] text-[var(--brand-v2-color-text-primary)]">
              Solicitar recuperación
            </h1>
            <p className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-size)] leading-[var(--brand-v2-text-body-line-height)] text-[var(--brand-v2-color-text-secondary)]">
              El sistema te enviará un enlace de un solo uso. No revelamos si el correo existe o si
              tiene permisos de acceso.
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

            {sent ? (
              <div
                role="status"
                aria-live="polite"
                className="rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-surface-muted)] px-[var(--brand-v2-space-input-px)] py-[var(--brand-v2-space-input-py)] font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-hint-size)] text-[var(--brand-v2-color-text-primary)]"
              >
                Si la cuenta existe y tiene acceso a Backoffice, recibirás un email con un enlace
                para restablecer la contraseña.
              </div>
            ) : (
              <label className="flex flex-col gap-[var(--brand-v2-space-input-stack)]">
                <span className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-input-label-size)] font-[number:var(--brand-v2-text-input-label-weight)] uppercase tracking-wide text-[var(--brand-v2-color-text-primary)]">
                  Email
                </span>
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
                    if (emailTouched) {
                      setEmailError(undefined);
                    }
                  }}
                  onBlur={() => setEmailTouched(true)}
                  aria-invalid={Boolean(emailError)}
                  aria-describedby={emailError ? errorId : undefined}
                  className="h-[var(--brand-v2-size-input-height)] rounded-[var(--brand-v2-radius-pill)] border-0 bg-[var(--brand-v2-color-surface-muted)] px-[var(--brand-v2-space-input-px)] py-[var(--brand-v2-space-input-py)] font-[family-name:var(--brand-v2-font-family-body)] text-[var(--brand-v2-color-text-primary)] outline-none transition-colors focus:ring-2 focus:ring-[var(--brand-v2-color-primary)] disabled:opacity-60"
                  placeholder="admin@trainingview.test"
                />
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
                    Usa el email corporativo asociado a tu cuenta de Backoffice.
                  </span>
                )}
              </label>
            )}

            {!sent && (
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex h-auto items-center justify-center rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-primary)] px-[var(--brand-v2-space-button-px)] py-[var(--brand-v2-space-button-py)] font-[family-name:var(--brand-v2-font-family-body)] font-[number:var(--brand-v2-text-button-label-weight)] text-[length:var(--brand-v2-text-button-label-size)] text-[var(--brand-v2-color-text-primary)] uppercase tracking-wide shadow-none transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmitting ? 'Enviando…' : 'Solicitar enlace'}
              </button>
            )}

            <div className="flex items-center justify-between gap-4 font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-hint-size)]">
              <span className="text-[var(--brand-v2-color-text-secondary)]">
                {sent
                  ? 'Revisa tu correo para continuar.'
                  : 'La solicitud no revela si el correo existe.'}
              </span>
              <Link
                href={loginHref}
                className="text-[var(--brand-v2-color-text-secondary)] underline-offset-4 hover:text-[var(--brand-v2-color-text-primary)] hover:underline"
              >
                Volver al login
              </Link>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}
