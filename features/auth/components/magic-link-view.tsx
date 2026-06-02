// MIGRADO A BRANDING V2 — 2026-06-02. Mismo patrón que login-view (hero split +
// tokens v2 + estilos compartidos + tratamiento móvil).
//
// MagicLinkView — presentación pura del flujo magic-link. Dos estados: formulario
// (pedir email) y enviado (confirmación + reenvío). Recibe valores + handlers
// desde `magic-link-container.tsx`. NO importa `api/` (regla B8).
//
// Parte de TV-547.

'use client';

import { Zap } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

import { AccentLine, BrandLogo, Button, Input, Label, Pill, Text } from '@/shared/ui';

import {
  buttonV2PrimaryClassName,
  inputV2ClassName,
  inputV2ErrorClassName,
  labelV2UppercaseClassName,
} from './auth-v2-styles';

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
      data-page-id="PAGE-R002-magic-link"
      className="relative flex min-h-screen flex-col overflow-hidden bg-[var(--brand-v2-color-surface-page)] lg:grid lg:grid-cols-2 lg:bg-transparent"
    >
      {/* Foto de fondo — solo MÓVIL: backdrop superior anclado arriba. */}
      <Image
        src="/auth-hero-performance.jpg"
        alt=""
        aria-hidden
        width={480}
        height={460}
        priority
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[460px] w-full select-none object-cover object-top opacity-10 grayscale lg:hidden"
      />

      {/* HERO — logo siempre; pill+titular+caption solo desktop. */}
      <aside
        className="relative z-10 flex flex-col gap-[var(--brand-v2-space-hero-stack)] overflow-hidden bg-transparent px-[var(--brand-v2-space-mobile-x)] pt-[var(--brand-v2-space-hero-stack)] pb-[var(--brand-v2-space-hero-stack)] lg:justify-between lg:gap-0 lg:bg-[var(--brand-v2-color-surface-hero-bg)] lg:px-[var(--brand-v2-space-hero-x)] lg:py-[var(--brand-v2-space-hero-y)]"
        data-component-id="CMP-AUTH-v2-Hero"
      >
        <Image
          src="/auth-hero-performance.jpg"
          alt=""
          fill
          priority
          sizes="50vw"
          className="pointer-events-none hidden select-none object-cover opacity-10 grayscale lg:block"
        />

        <div className="relative z-10 flex items-center gap-2">
          <BrandLogo aria-label="" className="h-7 w-auto" />
          <p className="font-[family-name:var(--brand-v2-text-wordmark-font)] text-[length:var(--brand-v2-text-wordmark-size)] font-[number:var(--brand-v2-text-wordmark-weight)] italic leading-[var(--brand-v2-text-wordmark-line-height)] tracking-[var(--brand-v2-text-wordmark-letter-spacing)] text-[var(--brand-v2-color-text-primary)]">
            TRAININGVIEW
          </p>
        </div>

        <div className="relative z-10 hidden flex-col gap-[var(--brand-v2-space-hero-stack)] lg:flex">
          <Pill variant="solid" tone="primary" className="self-start">
            Performance
          </Pill>
          <h1 className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-display-hero-size)] font-[number:var(--brand-v2-text-display-hero-weight)] italic leading-[var(--brand-v2-text-display-hero-line-height)] tracking-[var(--brand-v2-text-display-hero-letter-spacing)] text-[var(--brand-v2-color-text-primary)]">
            <span className="block text-[var(--brand-v2-color-primary)]">Sin</span>
            <span className="block">contraseñas.</span>
          </h1>
          <AccentLine orientation="horizontal" size="md" />
        </div>

        <div className="relative z-10 hidden items-center gap-[var(--brand-v2-space-checkbox-row)] lg:flex">
          <Zap
            aria-hidden="true"
            className="h-[var(--brand-v2-size-icon-md)] w-[var(--brand-v2-size-icon-md)] text-[var(--brand-v2-color-text-caption)]"
            fill="currentColor"
          />
          <Text
            as="span"
            className="font-[family-name:var(--brand-v2-text-caption-wide-font)] text-[length:var(--brand-v2-text-caption-wide-size)] font-[number:var(--brand-v2-text-caption-wide-weight)] uppercase leading-[var(--brand-v2-text-caption-wide-line-height)] tracking-[var(--brand-v2-text-caption-wide-letter-spacing)] text-[var(--brand-v2-color-text-caption)]"
          >
            Optimización de alto rendimiento
          </Text>
        </div>
      </aside>

      {/* FORM */}
      <section
        className="relative z-10 flex flex-1 items-center justify-center bg-transparent px-[var(--brand-v2-space-mobile-x)] pt-[var(--brand-v2-space-hero-stack)] pb-[var(--brand-v2-space-hero-stack)] lg:bg-[var(--brand-v2-color-surface-page)] lg:p-[var(--brand-v2-space-hero-right)]"
        data-component-id="CMP-AUTH-v2-FormPanel"
      >
        <div className="flex w-full flex-col gap-[var(--brand-v2-space-title-gap)] lg:max-w-[var(--brand-v2-space-form-column-width)] lg:gap-[var(--brand-v2-space-form-stack)]">
          <header className="flex flex-col gap-[var(--brand-v2-space-title-gap)]">
            <h2 className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-title-h1-size)] font-[number:var(--brand-v2-text-title-h1-weight)] leading-[var(--brand-v2-text-title-h1-line-height)] text-[var(--brand-v2-color-text-primary)]">
              Enlace mágico
            </h2>
            <p className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-size)] leading-[var(--brand-v2-text-body-line-height)] text-[var(--brand-v2-color-text-secondary)]">
              Te enviamos un enlace de un solo uso a tu email.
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
      className="flex flex-col gap-[var(--brand-v2-space-title-gap)] lg:gap-[var(--brand-v2-space-form-stack)]"
      noValidate
      aria-busy={loading || undefined}
    >
      <div className="flex flex-col gap-[var(--brand-v2-space-input-stack)]">
        <Label htmlFor="magic-email" className={labelV2UppercaseClassName}>
          Email
        </Label>
        <Input
          id="magic-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="usuario@trainingview.com"
          value={email}
          onChange={(event) => onEmailChange(event.target.value)}
          invalid={Boolean(emailError)}
          className={`${inputV2ClassName} ${emailError ? inputV2ErrorClassName : ''}`.trim()}
          aria-describedby={emailError ? 'magic-email-error' : undefined}
        />
        {emailError && (
          <span
            id="magic-email-error"
            role="alert"
            className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-input-helper-error-size)] text-[var(--brand-v2-color-danger-text)]"
          >
            {emailError}
          </span>
        )}
      </div>

      {serverError && (
        <div
          role="alert"
          className="rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-danger-bg)] px-[var(--brand-v2-space-input-px)] py-[var(--brand-v2-space-input-py)] font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-input-helper-error-size)] text-[var(--brand-v2-color-danger-text)]"
        >
          {serverError}
        </div>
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
        Enviar enlace{loading ? '…' : ''}
      </Button>

      <Link
        href="/login"
        className="self-center font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-hint-size)] text-[var(--brand-v2-color-text-primary)] underline-offset-4 hover:underline"
      >
        Volver a iniciar sesión
      </Link>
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
      className="flex flex-col gap-[var(--brand-v2-space-title-gap)] lg:gap-[var(--brand-v2-space-form-stack)]"
      data-component-id="CMP-R01.C03-AUTH-MagicLinkSent"
    >
      <div className="flex flex-col gap-[var(--brand-v2-space-input-stack)] rounded-[var(--brand-v2-radius-badge)] bg-[var(--brand-v2-color-surface-muted)] px-[var(--brand-v2-space-input-px)] py-[var(--brand-v2-space-button-py)]">
        <p className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-body-size)] font-[number:var(--brand-v2-text-button-label-weight)] text-[var(--brand-v2-color-text-primary)]">
          Enlace enviado
        </p>
        <p className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-size)] leading-[var(--brand-v2-text-body-line-height)] text-[var(--brand-v2-color-text-secondary)]">
          Si <span className="font-semibold">{sentToEmail}</span> está registrado, recibirás un
          enlace de acceso válido durante 15 minutos.
        </p>
      </div>
      <Button
        variant="primary"
        size="lg"
        fullWidth
        onClick={onResend}
        disabled={cooldownSeconds > 0 || loading}
        eventId="auth.magic_link.resend"
        className={buttonV2PrimaryClassName}
      >
        {cooldownSeconds > 0 ? `Reenviar en ${cooldownSeconds}s` : 'Reenviar enlace'}
      </Button>
      <Link
        href="/login"
        className="self-center font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-hint-size)] text-[var(--brand-v2-color-text-primary)] underline-offset-4 hover:underline"
      >
        Volver a iniciar sesión con contraseña
      </Link>
    </div>
  );
}
