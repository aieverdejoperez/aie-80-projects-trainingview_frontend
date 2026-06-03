'use client';

import { ROUTES } from '@/lib/routes/gen';
// MIGRADO A BRANDING V2 — 2026-06-02. Hero fiel a Figma 9011-163 (panel izquierdo
// light gray + badge SECURE ACCESS + display "ACCESO RÁPIDO. SIN CONTRASEÑAS."
// + brand footer). Panel derecho: StatusColumn (9690-692) sin cambios.
//
// MagicLinkView — presentación pura. NO importa `api/` (regla B8). Parte de TV-547.

import { Link } from '@/lib/i18n/link';
import { Inbox, KeyRound, Mail, ShieldCheck, Zap } from 'lucide-react';

import { BrandLogo, Button, Input, Label, Text } from '@/shared/ui';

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
      {/* HERO — fiel a Figma 9011-163. Solo desktop. */}
      <aside
        className="relative hidden overflow-hidden bg-[var(--brand-v2-color-surface-muted)] px-[var(--brand-v2-space-hero-x)] py-[var(--brand-v2-space-hero-y)] lg:flex lg:flex-col lg:justify-between"
        data-component-id="CMP-AUTH-v2-Hero"
      >
        {/* Rayo de fondo — watermark 4% opacidad */}
        <Zap
          aria-hidden="true"
          fill="currentColor"
          className="pointer-events-none absolute left-[11%] top-[20%] h-[500px] w-[400px] select-none text-[var(--brand-v2-color-text-primary)] opacity-[0.04]"
        />

        {/* Badge "SECURE ACCESS" */}
        <div className="relative z-10">
          <span className="inline-flex items-center rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-text-primary)] px-4 py-1.5 font-[family-name:var(--brand-v2-font-family-display)] text-[10px] font-bold uppercase tracking-[2px] text-[var(--brand-v2-color-surface-page)]">
            SECURE ACCESS
          </span>
        </div>

        {/* Display text */}
        <div className="relative z-10 flex flex-col gap-2">
          <div
            aria-label="ACCESO RÁPIDO."
            className="font-[family-name:var(--brand-v2-font-family-display)] text-[80px] font-black italic uppercase leading-[72px] tracking-[-4px] text-[var(--brand-v2-color-text-primary)]"
          >
            <span className="block">ACCESO</span>
            <span className="block text-[var(--brand-v2-color-primary)]">RÁPIDO.</span>
          </div>
          <div
            aria-label="SIN CONTRASEÑAS."
            className="font-[family-name:var(--brand-v2-font-family-display)] text-[64px] font-black italic uppercase leading-[64px] tracking-[-3.2px] text-[var(--brand-v2-color-text-primary)] opacity-80"
          >
            <span className="block">SIN</span>
            <span className="block">CONTRASEÑAS.</span>
          </div>
        </div>

        {/* Brand footer */}
        <div className="relative z-10 flex items-center gap-4">
          <div className="h-[2px] w-12 shrink-0 bg-[var(--brand-v2-color-text-primary)]" />
          <span className="font-[family-name:var(--brand-v2-font-family-display)] text-[16px] uppercase tracking-[3.2px] text-[var(--brand-v2-color-text-caption)]">
            TRAININGVIEW PERFORMANCE SYSTEMS
          </span>
        </div>
      </aside>

      {/* FORM PANEL — StatusColumn centrada (Figma 9690-692) */}
      <section
        className="relative z-10 flex flex-1 flex-col items-center justify-center bg-transparent px-[var(--brand-v2-space-mobile-x)] pt-[var(--brand-v2-space-hero-stack)] pb-[var(--brand-v2-space-hero-stack)] lg:bg-[var(--brand-v2-color-surface-page)] lg:p-[var(--brand-v2-space-hero-right)]"
        data-component-id="CMP-AUTH-v2-FormPanel"
      >
        {/* Logo — solo móvil (el hero está oculto en móvil) */}
        <div className="mb-6 flex items-center gap-2 self-start lg:hidden">
          <BrandLogo aria-label="" className="h-7 w-auto" />
          <p className="font-[family-name:var(--brand-v2-text-wordmark-font)] text-[length:var(--brand-v2-text-wordmark-size)] font-[number:var(--brand-v2-text-wordmark-weight)] italic leading-[var(--brand-v2-text-wordmark-line-height)] tracking-[var(--brand-v2-text-wordmark-letter-spacing)] text-[var(--brand-v2-color-text-primary)]">
            TRAININGVIEW
          </p>
        </div>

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
        href={ROUTES.auth.login()}
        className={`flex w-full items-center justify-center ${buttonV2SecondaryClassName}`}
      >
        Prefiero mi contraseña
      </Link>

      <Link
        href={ROUTES.auth.signUp()}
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
        href={ROUTES.auth.login()}
        className={`flex w-full items-center justify-center ${buttonV2SecondaryClassName}`}
      >
        Prefiero mi contraseña
      </Link>
    </div>
  );
}
