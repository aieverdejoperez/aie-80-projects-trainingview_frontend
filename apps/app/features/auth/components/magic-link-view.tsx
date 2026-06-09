'use client';

import { ROUTES } from '@/lib/routes/gen';
// MIGRADO A BRANDING V2 — 2026-06-02. Hero fiel a Figma 9011-163 (panel izquierdo
// light gray + badge SECURE ACCESS + display "ACCESO RÁPIDO. SIN CONTRASEÑAS."
// + brand footer). Panel derecho: StatusColumn (9690-692) sin cambios.
//
// MagicLinkView — presentación pura. NO importa `api/` (regla B8). Parte de TV-547.

import { MAGIC_LINK_DICTIONARIES, type MagicLinkDict } from '@/lib/i18n/dictionaries/magic-link';
import { Link } from '@/lib/i18n/link';
import { useDict } from '@/lib/i18n/provider';
import { Inbox, KeyRound, Mail, ShieldCheck, Zap } from 'lucide-react';

import { BrandLockup, Button, Input, Label, Pill, Text } from '@/shared/ui';

import {
  buttonPrimaryClassName,
  buttonSecondaryClassName,
  inputClassName,
  inputErrorClassName,
  labelUppercaseClassName,
} from './auth-styles';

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

  const t = useDict(MAGIC_LINK_DICTIONARIES);

  return (
    <div
      data-page-id="PAGE-R002-magic-link"
      className="relative flex min-h-screen flex-col overflow-hidden bg-[var(--color-surface)] lg:grid lg:grid-cols-2 lg:bg-transparent"
    >
      {/* HERO — fiel a Figma 9011-163. Solo desktop. */}
      <aside
        className="relative hidden overflow-hidden bg-[var(--color-surface-muted)] px-[var(--space-hero-x)] py-[var(--space-hero-y)] lg:flex lg:flex-col lg:justify-between"
        data-component-id="CMP-AUTH-v2-Hero"
      >
        {/* Rayo de fondo — watermark 4% opacidad */}
        <Zap
          aria-hidden="true"
          fill="currentColor"
          className="pointer-events-none absolute left-[11%] top-[20%] h-[500px] w-[400px] select-none text-[var(--color-text-strong)] opacity-[0.04]"
        />

        {/* Logo TrainingView arriba — markup IDÉNTICO al de login: hijo directo del panel
            (mismo lugar y tamaño). El badge baja al bloque del titular, como el "PERFORMANCE". */}
        <Link
          href="/"
          aria-label={t.brand_aria}
          className="relative z-10 inline-flex w-fit rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 focus-visible:ring-offset-2"
        >
          <BrandLockup />
        </Link>

        {/* Bloque central: badge (mismo estilo que login) + display text */}
        <div className="relative z-10 flex flex-col gap-6">
          <Pill variant="solid" tone="primary" className="w-fit">
            {t.hero.badge}
          </Pill>
          {/* Titular al MISMO tamaño que el resto de pantallas de auth: token
              --text-display-hero-size (no text-7xl/6xl sueltos). Mismas clases en ambas líneas. */}
          <div className="flex flex-col gap-2">
            <div
              aria-label={t.hero.headline_top_aria}
              className="font-[family-name:var(--font-display)] text-[length:var(--text-display-hero-size-mobile)] font-[number:var(--text-display-hero-weight)] uppercase italic leading-[var(--text-display-hero-line-height-mobile)] tracking-[var(--text-display-hero-letter-spacing-mobile)] text-[var(--color-text-strong)] lg:text-[length:var(--text-display-hero-size)] lg:leading-[var(--text-display-hero-line-height)] lg:tracking-[var(--text-display-hero-letter-spacing)]"
            >
              <span className="block">{t.hero.headline_top_a}</span>
              <span className="block">{t.hero.headline_top_b}</span>
            </div>
            <div
              aria-label={t.hero.headline_bottom_aria}
              className="font-[family-name:var(--font-display)] text-[length:var(--text-display-hero-size-mobile)] font-[number:var(--text-display-hero-weight)] uppercase italic leading-[var(--text-display-hero-line-height-mobile)] tracking-[var(--text-display-hero-letter-spacing-mobile)] text-[var(--color-text-strong)] lg:text-[length:var(--text-display-hero-size)] lg:leading-[var(--text-display-hero-line-height)] lg:tracking-[var(--text-display-hero-letter-spacing)]"
            >
              <span className="block">{t.hero.headline_bottom_a}</span>
              <span className="block">{t.hero.headline_bottom_b}</span>
            </div>
          </div>
        </div>

        {/* Brand footer */}
        <div className="relative z-10 flex items-center gap-4">
          <div className="h-[2px] w-12 shrink-0 bg-[var(--color-text-strong)]" />
          <span className="font-[family-name:var(--font-display)] text-md uppercase tracking-[3.2px] text-[var(--color-text-faint)]">
            {t.hero.brand_footer}
          </span>
        </div>
      </aside>

      {/* FORM PANEL — StatusColumn centrada (Figma 9690-692) */}
      <section
        className="relative z-10 flex flex-1 flex-col items-center justify-center bg-transparent px-[var(--space-mobile-x)] pt-[var(--space-hero-stack)] pb-[var(--space-hero-stack)] lg:bg-[var(--color-surface)] lg:p-[var(--space-hero-right)]"
        data-component-id="CMP-AUTH-v2-FormPanel"
      >
        {/* Logo — solo móvil (el hero está oculto en móvil) → enlaza a inicio */}
        <Link
          href="/"
          aria-label={t.brand_aria}
          className="mb-6 inline-flex w-fit self-start rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 focus-visible:ring-offset-2 lg:hidden"
        >
          <BrandLockup />
        </Link>

        <div className="flex w-full flex-col items-center gap-[var(--space-form-stack)] text-center lg:max-w-[var(--space-form-column-width)]">
          {/* Badge con icono */}
          <div className="flex h-[var(--size-brand-badge)] w-[var(--size-brand-badge)] items-center justify-center rounded-[var(--radius-badge)] bg-[var(--color-surface-inset)]">
            {sent ? (
              <Mail
                aria-hidden="true"
                strokeWidth={2}
                className="h-[var(--size-brand-badge-icon)] w-[var(--size-brand-badge-icon)] text-[var(--color-text-strong)]"
              />
            ) : (
              <KeyRound
                aria-hidden="true"
                strokeWidth={2}
                className="h-[var(--size-brand-badge-icon)] w-[var(--size-brand-badge-icon)] text-[var(--color-text-strong)]"
              />
            )}
          </div>

          {sent ? (
            <SentState
              t={t}
              sentToEmail={sentToEmail}
              cooldownSeconds={cooldownSeconds}
              loading={loading}
              onResend={onResend}
            />
          ) : (
            <FormState
              t={t}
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
  t: MagicLinkDict;
  email: string;
  emailError?: string;
  serverError?: string;
  loading: boolean;
  onEmailChange: (value: string) => void;
  onSubmit: () => void;
}

function FormState(props: FormStateProps) {
  const { t, email, emailError, serverError, loading, onEmailChange, onSubmit } = props;

  return (
    <>
      <div className="flex flex-col gap-[var(--space-title-gap)]">
        <h2 className="font-[family-name:var(--text-title-status-font)] text-[length:var(--text-title-status-size)] font-[number:var(--text-title-status-weight)] leading-[var(--text-title-status-line-height)] text-[var(--color-text-strong)]">
          {t.form.title}
        </h2>
        <p className="font-[family-name:var(--font-body)] text-[length:var(--text-body-size)] leading-[var(--text-body-line-height)] text-[var(--color-text-muted)]">
          {t.form.subtitle}
        </p>
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
        className="flex w-full flex-col gap-[var(--space-form-stack)]"
        noValidate
        aria-busy={loading || undefined}
      >
        <div className="flex flex-col gap-[var(--space-input-stack)] text-left">
          <Label htmlFor="magic-email" className={labelUppercaseClassName}>
            {t.form.email_label}
          </Label>
          <Input
            id="magic-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder={t.form.email_placeholder}
            value={email}
            onChange={(event) => onEmailChange(event.target.value)}
            invalid={Boolean(emailError)}
            className={`${inputClassName} ${emailError ? inputErrorClassName : ''}`.trim()}
            aria-describedby={emailError ? 'magic-email-error' : undefined}
          />
          {emailError && (
            <span
              id="magic-email-error"
              role="alert"
              className="font-[family-name:var(--font-body)] text-[length:var(--text-input-helper-error-size)] text-[var(--color-danger-strong)]"
            >
              {emailError}
            </span>
          )}
        </div>

        {serverError && (
          <div
            role="alert"
            className="rounded-[var(--radius-pill)] bg-[var(--color-danger-soft)] px-[var(--space-input-px)] py-[var(--space-input-py)] text-left font-[family-name:var(--font-body)] text-[length:var(--text-input-helper-error-size)] text-[var(--color-danger-strong)]"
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
          className={buttonPrimaryClassName}
        >
          {loading ? t.form.submit_loading : t.form.submit}
        </Button>
      </form>

      {/* Fila de confianza */}
      <div className="flex items-center gap-[var(--space-checkbox-row)]">
        <ShieldCheck
          aria-hidden="true"
          strokeWidth={2}
          className="h-[var(--size-icon-md)] w-[var(--size-icon-md)] text-[var(--color-text-faint)]"
        />
        <Text
          as="span"
          className="font-[family-name:var(--font-body)] text-[length:var(--text-body-hint-size)] font-[number:var(--text-checkbox-label-weight)] text-[var(--color-text-faint)]"
        >
          {t.form.trust}
        </Text>
      </div>

      {/* Botón secundario: prefiero contraseña */}
      <Link
        href={ROUTES.auth.login()}
        className={`flex w-full items-center justify-center ${buttonSecondaryClassName}`}
      >
        {t.form.prefer_password}
      </Link>

      <Link
        href={ROUTES.auth.signUp()}
        className="font-[family-name:var(--font-body)] text-[length:var(--text-checkbox-label-size)] font-[number:var(--text-button-label-weight)] text-[var(--color-text-strong)] underline-offset-4 hover:underline"
      >
        {t.form.create_account}
      </Link>

      <p className="font-[family-name:var(--font-body)] text-[length:var(--text-input-helper-error-size)] text-[var(--color-text-faint)]">
        {t.form.terms_notice}
      </p>
    </>
  );
}

interface SentStateProps {
  t: MagicLinkDict;
  sentToEmail: string;
  cooldownSeconds: number;
  loading: boolean;
  onResend: () => void;
}

function SentState(props: SentStateProps) {
  const { t, sentToEmail, cooldownSeconds, loading, onResend } = props;

  return (
    <div
      className="flex w-full flex-col items-center gap-[var(--space-form-stack)]"
      data-component-id="CMP-R01.C03-AUTH-MagicLinkSent"
    >
      <div className="flex flex-col gap-[var(--space-title-gap)]">
        <h2 className="font-[family-name:var(--text-title-status-font)] text-[length:var(--text-title-status-size)] font-[number:var(--text-title-status-weight)] leading-[var(--text-title-status-line-height)] text-[var(--color-text-strong)]">
          {t.sent.title}
        </h2>
        <p className="font-[family-name:var(--font-body)] text-[length:var(--text-body-size)] leading-[var(--text-body-line-height)] text-[var(--color-text-muted)]">
          {t.sent.body_a} <span className="font-semibold">{sentToEmail}</span>
          {t.sent.body_b}
        </p>
      </div>

      {/* Hint de spam */}
      <div className="flex items-center gap-[var(--space-checkbox-row)]">
        <Inbox
          aria-hidden="true"
          strokeWidth={2}
          className="h-[var(--size-icon-sm)] w-[var(--size-icon-sm)] text-[var(--color-text-muted)]"
        />
        <Text
          as="span"
          className="font-[family-name:var(--font-body)] text-[length:var(--text-body-hint-size)] text-[var(--color-text-muted)]"
        >
          {t.sent.spam_hint}
        </Text>
      </div>

      <Button
        variant="primary"
        size="lg"
        fullWidth
        onClick={onResend}
        disabled={cooldownSeconds > 0 || loading}
        eventId="auth.magic_link.resend"
        className={buttonPrimaryClassName}
      >
        {cooldownSeconds > 0
          ? t.sent.resend_cooldown.replace('{seconds}', String(cooldownSeconds))
          : t.sent.resend}
      </Button>

      <Link
        href={ROUTES.auth.login()}
        className={`flex w-full items-center justify-center ${buttonSecondaryClassName}`}
      >
        {t.sent.prefer_password}
      </Link>
    </div>
  );
}
