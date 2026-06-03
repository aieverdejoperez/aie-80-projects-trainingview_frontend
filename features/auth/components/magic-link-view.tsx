// MIGRADO A BRANDING V2 — 2026-06-02. Responsive mobile-first.
// Consume var(--brand-v2-*). Mismo patron que login/register/recovery views.
//
// MagicLinkView — visual puro del flujo magic-link.
//
// Recibe valores + handlers desde `magic-link-container.tsx`. NO importa `api/`
// (regla B8). Headline "Enlace mágico".
//
// Layout responsive (un solo CSS): mobile stack vertical, lg split-hero 50/50.
// Dos estados: form (introducir email) y sent (confirmación + resend).
//
// Parte de TV-547 (split inicial) + branding v2 (2026-06-02).

'use client';

import { Link } from '@/lib/i18n/link';

import { AccentLine, Alert, BrandBadge, Button, Input, Label, Pill, Text } from '@/shared/ui';

export interface MagicLinkViewProps {
  email: string;
  emailError?: string;
  serverError?: string;
  loading: boolean;
  sent: boolean;
  cooldownSeconds: number;
  sentToEmail: string;
  onEmailChange: (value: string) => void;
  onSubmit: () => void;
  onResend: () => void;
}

const inputV2ClassName = [
  'h-[var(--brand-v2-size-input-height)]',
  'rounded-[var(--brand-v2-radius-pill)]',
  'border-0',
  'bg-[var(--brand-v2-color-surface-muted)]',
  'text-[var(--brand-v2-color-text-primary)]',
  'text-[length:var(--brand-v2-text-input-value-size)]',
  'font-[family-name:var(--brand-v2-font-family-body)]',
  'font-[number:var(--brand-v2-text-input-value-weight)]',
  'px-[var(--brand-v2-space-input-px)] py-[var(--brand-v2-space-input-py)]',
  'shadow-none',
  'focus-visible:border-[var(--brand-v2-color-primary)]',
  'focus-visible:ring-[var(--brand-v2-color-primary)]',
].join(' ');

const inputV2ErrorClassName = 'border border-[var(--brand-v2-color-danger)]';

const buttonV2PrimaryClassName = [
  'h-auto',
  'rounded-[var(--brand-v2-radius-pill)]',
  'bg-[var(--brand-v2-color-primary)]',
  'text-[var(--brand-v2-color-text-primary)]',
  'px-[var(--brand-v2-space-button-px)] py-[var(--brand-v2-space-button-py)]',
  'font-[family-name:var(--brand-v2-font-family-body)]',
  'font-[number:var(--brand-v2-text-button-label-weight)]',
  'text-[length:var(--brand-v2-text-button-label-size)]',
  'uppercase tracking-wide',
  'shadow-none',
  'hover:bg-[var(--brand-v2-color-primary)] hover:opacity-95',
  'data-[loading]:opacity-[var(--brand-v2-opacity-button-loading)]',
  'disabled:opacity-50 disabled:cursor-not-allowed',
].join(' ');

const buttonV2SecondaryClassName = [
  'h-auto',
  'rounded-[var(--brand-v2-radius-pill)]',
  'bg-[var(--brand-v2-color-surface-muted)]',
  'text-[var(--brand-v2-color-text-primary)]',
  'px-[var(--brand-v2-space-button-px)] py-[var(--brand-v2-space-button-py)]',
  'font-[family-name:var(--brand-v2-font-family-body)]',
  'font-[number:var(--brand-v2-text-button-label-weight)]',
  'text-[length:var(--brand-v2-text-button-label-size)]',
  'uppercase tracking-wide',
  'shadow-none',
  'border-0',
  'hover:bg-[var(--brand-v2-color-surface-muted)] hover:opacity-90',
  'disabled:opacity-50 disabled:cursor-not-allowed',
].join(' ');

const labelV2UppercaseClassName = [
  'font-[family-name:var(--brand-v2-font-family-display)]',
  'text-[length:var(--brand-v2-text-input-label-size)]',
  'font-[number:var(--brand-v2-text-input-label-weight)]',
  'uppercase tracking-wide',
  'text-[var(--brand-v2-color-text-primary)]',
].join(' ');

export function MagicLinkView(props: MagicLinkViewProps) {
  const {
    email,
    emailError,
    serverError,
    loading,
    sent,
    cooldownSeconds,
    sentToEmail,
    onEmailChange,
    onSubmit,
    onResend,
  } = props;

  return (
    <div
      data-brand="v2"
      data-page-id="PAGE-R01.C03-magic-link"
      className="flex min-h-screen flex-col lg:grid lg:grid-cols-2"
    >
      <aside
        className="relative flex flex-col gap-[var(--brand-v2-space-hero-stack)] bg-[var(--brand-v2-color-surface-hero-bg)] px-[var(--brand-v2-space-mobile-x)] py-[var(--brand-v2-space-mobile-y)] lg:justify-between lg:gap-0 lg:px-[var(--brand-v2-space-hero-x)] lg:py-[var(--brand-v2-space-hero-y)]"
        data-component-id="CMP-AUTH-v2-Hero"
      >
        <div className="flex flex-col gap-[var(--brand-v2-space-hero-stack)]">
          <BrandBadge tone="neutral" aria-label="TrainingView" />
          <Pill variant="solid" tone="primary">
            Acceso
          </Pill>
        </div>

        <div className="flex flex-col gap-[var(--brand-v2-space-hero-stack)]">
          <p className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-display-hero-size-mobile)] font-[number:var(--brand-v2-text-display-hero-weight)] italic leading-[var(--brand-v2-text-display-hero-line-height-mobile)] tracking-[var(--brand-v2-text-display-hero-letter-spacing-mobile)] text-[var(--brand-v2-color-text-primary)] lg:text-[length:var(--brand-v2-text-display-hero-size)] lg:leading-[var(--brand-v2-text-display-hero-line-height)] lg:tracking-[var(--brand-v2-text-display-hero-letter-spacing)]">
            <span className="block">Enlace</span>
            <span className="block">mágico.</span>
          </p>
          <AccentLine orientation="horizontal" size="md" />
          <p className="max-w-[420px] font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-size)] font-[number:var(--brand-v2-text-body-weight)] leading-[var(--brand-v2-text-body-line-height)] text-[var(--brand-v2-color-text-secondary)]">
            Te enviamos un enlace de un solo uso. Sin contraseñas que recordar.
          </p>
        </div>
      </aside>

      <section
        className="flex flex-1 items-start justify-center bg-[var(--brand-v2-color-surface-page)] px-[var(--brand-v2-space-mobile-x)] py-[var(--brand-v2-space-mobile-y)] lg:items-center lg:p-[var(--brand-v2-space-hero-right)]"
        data-component-id="CMP-AUTH-v2-FormPanel"
      >
        <div
          className="flex w-full flex-col gap-[var(--brand-v2-space-form-stack)] lg:max-w-[var(--brand-v2-space-form-column-width)]"
          data-component-id="CMP-R01.C03-AUTH-MagicLinkCard"
        >
          <header className="flex flex-col gap-[var(--brand-v2-space-title-gap)]">
            <h1 className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-title-h1-size)] font-[number:var(--brand-v2-text-title-h1-weight)] leading-[var(--brand-v2-text-title-h1-line-height)] text-[var(--brand-v2-color-text-primary)]">
              Acceso con enlace mágico
            </h1>
            <p className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-size)] leading-[var(--brand-v2-text-body-line-height)] text-[var(--brand-v2-color-text-secondary)]">
              Te enviaremos un enlace de un solo uso a tu email.
            </p>
          </header>

          {sent ? (
            <SentState
              sentToEmail={sentToEmail}
              cooldownSeconds={cooldownSeconds}
              loading={loading}
              onResend={onResend}
            />
          ) : (
            <FormState
              email={email}
              emailError={emailError}
              serverError={serverError}
              loading={loading}
              onEmailChange={onEmailChange}
              onSubmit={onSubmit}
            />
          )}
        </div>
      </section>
    </div>
  );
}

interface FormStateProps {
  email: string;
  emailError?: string;
  serverError?: string;
  loading: boolean;
  onEmailChange: (value: string) => void;
  onSubmit: () => void;
}

function FormState(props: FormStateProps) {
  const { email, emailError, serverError, loading, onEmailChange, onSubmit } = props;
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
      className="flex flex-col gap-[var(--brand-v2-space-form-stack)]"
      noValidate
      aria-busy={loading || undefined}
    >
      <div className="flex flex-col gap-[var(--brand-v2-space-input-stack)]">
        <Label htmlFor="magic-link-email" className={labelV2UppercaseClassName}>
          Email
        </Label>
        <Input
          id="magic-link-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => onEmailChange(event.target.value)}
          invalid={Boolean(emailError)}
          className={`${inputV2ClassName} ${emailError ? inputV2ErrorClassName : ''}`.trim()}
          aria-describedby={emailError ? 'magic-link-email-error' : 'magic-link-email-hint'}
        />
        {emailError ? (
          <span
            id="magic-link-email-error"
            role="alert"
            className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-input-helper-error-size)] text-[var(--brand-v2-color-danger-text)]"
          >
            {emailError}
          </span>
        ) : (
          <span
            id="magic-link-email-hint"
            className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-input-helper-error-size)] text-[var(--brand-v2-color-text-secondary)]"
          >
            Te enviaremos un enlace de acceso a este correo.
          </span>
        )}
      </div>

      {serverError && (
        <Text
          as="span"
          role="alert"
          className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-input-helper-error-size)] text-[var(--brand-v2-color-danger-text)]"
        >
          {serverError}
        </Text>
      )}

      <Button
        type="submit"
        variant="primary"
        size="lg"
        fullWidth
        eventId="auth.magic_link.send"
        loading={loading}
        className={buttonV2PrimaryClassName}
      >
        Enviar enlace
      </Button>

      <Text
        as="p"
        className="text-center font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-hint-size)]"
      >
        <Link
          href="/login"
          className="font-semibold text-[var(--brand-v2-color-text-primary)] underline-offset-4 hover:underline"
        >
          ← Volver a iniciar sesión
        </Link>
      </Text>
    </form>
  );
}

interface SentStateProps {
  sentToEmail: string;
  cooldownSeconds: number;
  loading: boolean;
  onResend: () => void;
}

function SentState(props: SentStateProps) {
  const { sentToEmail, cooldownSeconds, loading, onResend } = props;
  return (
    <div
      className="flex flex-col gap-[var(--brand-v2-space-form-stack)]"
      data-component-id="CMP-R01.C03-AUTH-MagicLinkSent"
    >
      <Alert tone="success" title="Enlace enviado">
        Si <span className="font-semibold">{sentToEmail}</span> está registrado, recibirás un enlace
        de acceso válido durante 15 minutos.
      </Alert>
      <Button
        variant="secondary"
        size="lg"
        fullWidth
        onClick={onResend}
        disabled={cooldownSeconds > 0 || loading}
        eventId="auth.magic_link.resend"
        className={buttonV2SecondaryClassName}
      >
        {cooldownSeconds > 0 ? `Reenviar en ${cooldownSeconds}s` : 'Reenviar enlace'}
      </Button>
      <Text
        as="p"
        className="text-center font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-hint-size)]"
      >
        <Link
          href="/login"
          className="font-semibold text-[var(--brand-v2-color-text-primary)] underline-offset-4 hover:underline"
        >
          ← Volver a iniciar sesión con contraseña
        </Link>
      </Text>
    </div>
  );
}
