// MIGRADO A BRANDING V2 — 2026-06-02. Panel derecho fiel a Figma R002 magic-link
// (StatusColumn, nodo 9690-692): columna centrada con badge de icono (llave),
// título, subtítulo, input, CTA, fila de confianza, botón secundario y enlaces.
// Hero izquierdo común (logo + pill + titular) como el resto de auth v2.
//
// MagicLinkView — presentación pura. NO importa `api/` (regla B8). Parte de TV-547.

'use client';

import { Inbox, KeyRound, Mail, ShieldCheck, Zap } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

import { AccentLine, BrandLogo, Button, Input, Label, Pill, Text } from '@/shared/ui';

import {
  buttonV2PrimaryClassName,
  buttonV2SecondaryClassName,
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
            <span className="block">Acceso</span>
            <span className="block">sin</span>
            <span className="block text-[var(--brand-v2-color-primary)]">claves.</span>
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

      {/* FORM PANEL — StatusColumn centrada (Figma 9690-692) */}
      <section
        className="relative z-10 flex flex-1 items-center justify-center bg-transparent px-[var(--brand-v2-space-mobile-x)] pt-[var(--brand-v2-space-hero-stack)] pb-[var(--brand-v2-space-hero-stack)] lg:bg-[var(--brand-v2-color-surface-page)] lg:p-[var(--brand-v2-space-hero-right)]"
        data-component-id="CMP-AUTH-v2-FormPanel"
      >
        <div className="flex w-full flex-col items-center gap-[var(--brand-v2-space-form-stack)] text-center lg:max-w-[var(--brand-v2-space-form-column-width)]">
          {/* Badge con icono */}
          <div className="flex h-[var(--brand-v2-size-brand-badge)] w-[var(--brand-v2-size-brand-badge)] items-center justify-center rounded-[var(--brand-v2-radius-badge)] bg-[var(--brand-v2-color-surface-hero-bg)]">
            {sent ? (
              <Mail
                aria-hidden="true"
                strokeWidth={2}
                className="h-[var(--brand-v2-size-brand-badge-icon)] w-[var(--brand-v2-size-brand-badge-icon)] text-[var(--brand-v2-color-text-primary)]"
              />
            ) : (
              <KeyRound
                aria-hidden="true"
                strokeWidth={2}
                className="h-[var(--brand-v2-size-brand-badge-icon)] w-[var(--brand-v2-size-brand-badge-icon)] text-[var(--brand-v2-color-text-primary)]"
              />
            )}
          </div>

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
    <>
      <div className="flex flex-col gap-[var(--brand-v2-space-title-gap)]">
        <h2 className="font-[family-name:var(--brand-v2-text-title-status-font)] text-[length:var(--brand-v2-text-title-status-size)] font-[number:var(--brand-v2-text-title-status-weight)] leading-[var(--brand-v2-text-title-status-line-height)] text-[var(--brand-v2-color-text-primary)]">
          Entra con un enlace mágico
        </h2>
        <p className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-size)] leading-[var(--brand-v2-text-body-line-height)] text-[var(--brand-v2-color-text-secondary)]">
          Escribe tu email y te enviaremos un enlace para acceder sin contraseña.
        </p>
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
        className="flex w-full flex-col gap-[var(--brand-v2-space-form-stack)]"
        noValidate
        aria-busy={loading || undefined}
      >
        <div className="flex flex-col gap-[var(--brand-v2-space-input-stack)] text-left">
          <Label htmlFor="magic-email" className={labelV2UppercaseClassName}>
            Email
          </Label>
          <Input
            id="magic-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="tu@email.com"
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
            className="rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-danger-bg)] px-[var(--brand-v2-space-input-px)] py-[var(--brand-v2-space-input-py)] text-left font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-input-helper-error-size)] text-[var(--brand-v2-color-danger-text)]"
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
          Enviar enlace mágico{loading ? '…' : ''}
        </Button>
      </form>

      {/* Fila de confianza */}
      <div className="flex items-center gap-[var(--brand-v2-space-checkbox-row)]">
        <ShieldCheck
          aria-hidden="true"
          strokeWidth={2}
          className="h-[var(--brand-v2-size-icon-md)] w-[var(--brand-v2-size-icon-md)] text-[var(--brand-v2-color-text-caption)]"
        />
        <Text
          as="span"
          className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-hint-size)] font-[number:var(--brand-v2-text-checkbox-label-weight)] text-[var(--brand-v2-color-text-caption)]"
        >
          Sin contraseñas. Sin riesgos de phishing.
        </Text>
      </div>

      {/* Botón secundario: prefiero contraseña */}
      <Link
        href="/login"
        className={`flex w-full items-center justify-center ${buttonV2SecondaryClassName}`}
      >
        Prefiero mi contraseña
      </Link>

      <Link
        href="/register"
        className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-checkbox-label-size)] font-[number:var(--brand-v2-text-button-label-weight)] text-[var(--brand-v2-color-text-primary)] underline-offset-4 hover:underline"
      >
        Crear cuenta nueva
      </Link>

      <p className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-input-helper-error-size)] text-[var(--brand-v2-color-text-caption)]">
        Al continuar aceptas los Términos y la Política de Privacidad
      </p>
    </>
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
      className="flex w-full flex-col items-center gap-[var(--brand-v2-space-form-stack)]"
      data-component-id="CMP-R01.C03-AUTH-MagicLinkSent"
    >
      <div className="flex flex-col gap-[var(--brand-v2-space-title-gap)]">
        <h2 className="font-[family-name:var(--brand-v2-text-title-status-font)] text-[length:var(--brand-v2-text-title-status-size)] font-[number:var(--brand-v2-text-title-status-weight)] leading-[var(--brand-v2-text-title-status-line-height)] text-[var(--brand-v2-color-text-primary)]">
          Revisa tu correo
        </h2>
        <p className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-size)] leading-[var(--brand-v2-text-body-line-height)] text-[var(--brand-v2-color-text-secondary)]">
          Te enviamos un enlace mágico a <span className="font-semibold">{sentToEmail}</span>.
          Ábrelo para entrar — sin contraseñas.
        </p>
      </div>

      {/* Hint de spam */}
      <div className="flex items-center gap-[var(--brand-v2-space-checkbox-row)]">
        <Inbox
          aria-hidden="true"
          strokeWidth={2}
          className="h-[var(--brand-v2-size-icon-sm)] w-[var(--brand-v2-size-icon-sm)] text-[var(--brand-v2-color-text-secondary)]"
        />
        <Text
          as="span"
          className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-hint-size)] text-[var(--brand-v2-color-text-secondary)]"
        >
          ¿No lo ves? Revisa tu carpeta de spam.
        </Text>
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
        className={`flex w-full items-center justify-center ${buttonV2SecondaryClassName}`}
      >
        Prefiero mi contraseña
      </Link>
    </div>
  );
}
