'use client';

import { useEffect, useId, useRef, useState } from 'react';

import { BrandLockup } from '@shared/ui';
import Link from 'next/link';

import {
  BackofficeMagicLinkRequestSchema,
  backofficeMagicLinkRequest,
} from '@/features/admin/api/contracts/magic-link.contract';
import { ADMIN_ROUTES } from '@/lib/admin/routes';

// PAGE-R-admin.C004-magic-link — solicitud de acceso sin contraseña para Backoffice.
// UI coherente con branding v2, sin depender de componentes visuales de WEB.

type SubmitState =
  | { kind: 'idle' }
  | { kind: 'submitting' }
  | { kind: 'error'; message: string }
  | { kind: 'sent' };

export function AdminMagicLinkPage() {
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | undefined>();
  const [serverError, setServerError] = useState<string | undefined>();
  const [sentToEmail, setSentToEmail] = useState('');
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [state, setState] = useState<SubmitState>({ kind: 'idle' });
  const [submitNonce, setSubmitNonce] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const errorId = useId();

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  async function submitMagicLink() {
    setServerError(undefined);
    const parsed = BackofficeMagicLinkRequestSchema.safeParse({ email: email.trim() });
    if (!parsed.success) {
      const issue = parsed.error.issues.find((item) => item.path[0] === 'email');
      setEmailError(issue?.message ?? 'Introduce un email válido.');
      return;
    }

    setEmailError(undefined);
    setState({ kind: 'submitting' });

    try {
      const response = await backofficeMagicLinkRequest(parsed.data);
      if (!response.sent) {
        throw new Error('No hemos podido enviar el enlace.');
      }

      setSentToEmail(parsed.data.email);
      setState({ kind: 'sent' });
      startCooldown(response.cooldownSeconds ?? 60);
    } catch {
      setState({ kind: 'error', message: 'No hemos podido enviar el enlace. Inténtalo de nuevo.' });
    }
  }

  function startCooldown(seconds: number) {
    if (timerRef.current) clearInterval(timerRef.current);
    setCooldownSeconds(seconds);
    timerRef.current = setInterval(() => {
      setCooldownSeconds((prev) => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }

  function handleResend() {
    if (cooldownSeconds > 0 || state.kind === 'submitting') return;
    setSubmitNonce((prev) => prev + 1);
    void submitMagicLink();
  }

  const isSubmitting = state.kind === 'submitting';
  const errorMessage = state.kind === 'error' ? state.message : serverError;

  return (
    <div
      data-brand="v2"
      data-page-id="PAGE-R-admin.C004-magic-link"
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
            Acceso sin contraseña
          </span>
        </div>

        <div className="flex flex-col gap-[var(--brand-v2-space-hero-stack)]">
          <p className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-display-hero-size-mobile)] font-[number:var(--brand-v2-text-display-hero-weight)] italic leading-[var(--brand-v2-text-display-hero-line-height-mobile)] tracking-[var(--brand-v2-text-display-hero-letter-spacing-mobile)] text-[var(--brand-v2-color-text-primary)] lg:text-[length:var(--brand-v2-text-display-hero-size)] lg:leading-[var(--brand-v2-text-display-hero-line-height)] lg:tracking-[var(--brand-v2-text-display-hero-letter-spacing)]">
            <span className="block">Solicita</span>
            <span className="block">tu enlace.</span>
          </p>
          <p className="max-w-[420px] font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-size)] font-[number:var(--brand-v2-text-body-weight)] leading-[var(--brand-v2-text-body-line-height)] text-[var(--brand-v2-color-text-secondary)]">
            Introduce el email autorizado y te enviamos un enlace de acceso sin revelar si la cuenta
            existe o si tiene permisos.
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
              Backoffice · magic-link
            </span>
            <h1 className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-title-h1-size)] font-[number:var(--brand-v2-text-title-h1-weight)] leading-[var(--brand-v2-text-title-h1-line-height)] text-[var(--brand-v2-color-text-primary)]">
              Solicita el enlace
            </h1>
            <p className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-size)] leading-[var(--brand-v2-text-body-line-height)] text-[var(--brand-v2-color-text-secondary)]">
              El enlace se envía al email introducido y no diferencia entre usuario inexistente y
              usuario sin permisos.
            </p>
          </header>

          {state.kind === 'sent' ? (
            <div className="flex flex-col gap-[var(--brand-v2-space-form-stack)] rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-surface-muted)] px-[var(--brand-v2-space-input-px)] py-[var(--brand-v2-space-input-py)]">
              <div className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-size)] text-[var(--brand-v2-color-text-primary)]">
                Hemos enviado un enlace a <strong>{sentToEmail}</strong>.
              </div>
              <div className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-hint-size)] text-[var(--brand-v2-color-text-secondary)]">
                Revisa la bandeja de entrada y el spam. Si no llega, puedes volver a solicitarlo
                cuando el temporizador llegue a cero.
              </div>
              <button
                type="button"
                onClick={handleResend}
                disabled={cooldownSeconds > 0 || isSubmitting}
                className="inline-flex h-auto items-center justify-center rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-primary)] px-[var(--brand-v2-space-button-px)] py-[var(--brand-v2-space-button-py)] font-[family-name:var(--brand-v2-font-family-body)] font-[number:var(--brand-v2-text-button-label-weight)] text-[length:var(--brand-v2-text-button-label-size)] text-[var(--brand-v2-color-text-primary)] uppercase tracking-wide shadow-none transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {cooldownSeconds > 0
                  ? `Reenviar en ${formatCountdown(cooldownSeconds)}`
                  : 'Reenviar enlace'}
              </button>
              <Link
                href={ADMIN_ROUTES.login()}
                className="text-[length:var(--brand-v2-text-body-hint-size)] text-[var(--brand-v2-color-text-secondary)] underline-offset-4 hover:text-[var(--brand-v2-color-text-primary)] hover:underline"
              >
                Volver al login
              </Link>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void submitMagicLink();
              }}
              noValidate
              className="flex flex-col gap-[var(--brand-v2-space-form-stack)]"
              aria-busy={isSubmitting || undefined}
            >
              <label
                htmlFor="admin-magic-email"
                className="flex flex-col gap-[var(--brand-v2-space-input-stack)]"
              >
                <span className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-input-label-size)] font-[number:var(--brand-v2-text-input-label-weight)] uppercase tracking-wide text-[var(--brand-v2-color-text-primary)]">
                  Email
                </span>
                <input
                  id="admin-magic-email"
                  type="email"
                  required
                  autoComplete="email"
                  autoCapitalize="off"
                  autoCorrect="off"
                  spellCheck={false}
                  maxLength={254}
                  value={email}
                  disabled={isSubmitting}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-[var(--brand-v2-size-input-height)] rounded-[var(--brand-v2-radius-pill)] border-0 bg-[var(--brand-v2-color-surface-muted)] px-[var(--brand-v2-space-input-px)] py-[var(--brand-v2-space-input-py)] text-[var(--brand-v2-color-text-primary)] text-[length:var(--brand-v2-text-input-value-size)] font-[family-name:var(--brand-v2-font-family-body)] font-[number:var(--brand-v2-text-input-value-weight)] shadow-none outline-none transition-colors focus:ring-2 focus:ring-[var(--brand-v2-color-primary)] disabled:opacity-60"
                  aria-invalid={!!errorMessage}
                  aria-describedby={errorMessage ? errorId : undefined}
                />
              </label>

              {errorMessage && (
                <div
                  id={errorId}
                  role="alert"
                  aria-live="polite"
                  className="rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-danger-bg)] px-[var(--brand-v2-space-input-px)] py-[var(--brand-v2-space-input-py)] font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-input-helper-error-size)] text-[var(--brand-v2-color-danger-text)]"
                >
                  {errorMessage}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex h-auto items-center justify-center rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-primary)] px-[var(--brand-v2-space-button-px)] py-[var(--brand-v2-space-button-py)] font-[family-name:var(--brand-v2-font-family-body)] font-[number:var(--brand-v2-text-button-label-weight)] text-[length:var(--brand-v2-text-button-label-size)] text-[var(--brand-v2-color-text-primary)] uppercase tracking-wide shadow-none transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmitting ? 'Enviando…' : 'Enviar enlace'}
              </button>

              <div className="flex items-center justify-between font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-hint-size)]">
                <Link
                  href={ADMIN_ROUTES.login()}
                  className="text-[var(--brand-v2-color-text-secondary)] underline-offset-4 hover:text-[var(--brand-v2-color-text-primary)] hover:underline"
                >
                  Volver al login
                </Link>
                <span className="text-[var(--brand-v2-color-text-secondary)]">
                  {submitNonce > 0 ? 'Reintento preparado' : 'Acceso sin contraseña'}
                </span>
              </div>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}

function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m === 0) return `${s}s`;
  return `${m}m ${String(s).padStart(2, '0')}s`;
}
