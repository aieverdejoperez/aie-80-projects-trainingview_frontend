'use client';
// figma-frame: /auth/login

import { ROUTES } from '@/lib/routes/gen';
// MIGRADO A BRANDING V2 — 2026-05-31. Responsive 2026-06-01.
// Rediseño fiel a Figma R002.C001 (Login-Default-Empty) — 2026-06-02.
// Consume var(--*). No mezclar con tokens legacy.
//
// LoginView — presentación pura del flujo de login en branding v2.
//
// Recibe valores de formulario, errores y handlers desde `login-container.tsx`.
// NO importa de `api/` (regla B8 en `scripts/audit-boundaries.mjs`, TV-530).
// Este archivo es el único que el re-export desde Figma puede tocar cuando se
// rediseña la pantalla de login.
//
// Estado de UI puramente local permitido en el view: visibilidad de la
// contraseña (showPassword). No es estado de datos — no toca container ni red.
//
// Layout 100 % responsive con un solo CSS (Tailwind responsive prefix `lg:`,
// breakpoint 1024px):
//   - Mobile (< 1024px): stack vertical. Hero compacto arriba, form abajo.
//   - Desktop (≥ 1024px): split-hero 50/50 fiel a Figma. HeroLeft con foto de
//     fondo (atleta, opacity 10%), wordmark arriba, titular + accent en medio,
//     caption con icono rayo abajo. HeroRight con columna 420px centrada.
//
// Tipografía dual: Montserrat ExtraBold Italic (display) + Hanken Grotesk (body).
// Sistema plano: cero shadows. Radius pill universal (inputs + buttons + socials).
//
// Parte del piloto TV-531 del refactor TV-526 (split view/container).

import { AUTH_DICTIONARIES } from '@/lib/i18n/dictionaries/auth';
import { Link } from '@/lib/i18n/link';
import { useDict } from '@/lib/i18n/provider';
import { Eye, EyeOff, Lock, Zap } from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';

import {
  AccentLine,
  BrandLockup,
  Button,
  Checkbox,
  Input,
  Label,
  Pill,
  SocialButton,
  Text,
} from '@/shared/ui';

import {
  buttonPrimaryClassName,
  inputClassName,
  inputErrorClassName,
  labelUppercaseClassName,
  socialButtonClassName,
} from './auth-styles';
import type { LoginViewProps, SsoProvider } from './login-view-props';

export type { LoginViewProps, SsoProvider } from './login-view-props';

const SSO_PROVIDERS = [
  'google',
  'apple',
  'microsoft',
  'facebook',
] as const satisfies readonly SsoProvider[];

export function LoginView(props: LoginViewProps) {
  const {
    email,
    password,
    remember,
    emailError,
    passwordError,
    serverError,
    loading,
    onEmailChange,
    onPasswordChange,
    onRememberChange,
    onSubmit,
    onSsoClick,
  } = props;

  const [showPassword, setShowPassword] = useState(false);
  const t = useDict(AUTH_DICTIONARIES).login_view;

  return (
    <div
      data-page-id="PAGE-R002.C001-login-default"
      className="relative flex min-h-screen flex-col overflow-hidden bg-[var(--color-surface)] lg:grid lg:h-screen lg:grid-cols-2 lg:bg-transparent"
    >
      {/* Foto de fondo — solo MÓVIL: backdrop superior anclado arriba (Figma 9405),
          sobre superficie blanca continua. En desktop la foto vive en el hero. */}
      <Image
        src="/auth-hero-performance.jpg"
        alt=""
        aria-hidden
        width={480}
        height={460}
        priority
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[460px] w-full select-none object-cover object-top opacity-10 grayscale lg:hidden"
      />

      {/* HERO — cabecera compacta en mobile (sobre el backdrop), panel izq 50% en desktop */}
      <aside
        className="relative z-10 flex flex-col gap-[var(--space-hero-stack)] overflow-hidden bg-transparent px-[var(--space-mobile-x)] pt-[var(--space-hero-stack)] pb-[var(--space-hero-stack)] lg:justify-between lg:gap-0 lg:bg-[var(--color-surface-inset)] lg:px-[var(--space-hero-x)] lg:py-[var(--space-hero-y)]"
        data-component-id="CMP-AUTH-v2-Hero"
      >
        {/* Foto del hero — solo DESKTOP (en móvil usa el backdrop superior) */}
        <Image
          src="/auth-hero-performance.jpg"
          alt=""
          fill
          priority
          sizes="50vw"
          className="pointer-events-none hidden select-none object-cover opacity-10 grayscale lg:block"
        />

        {/* Lockup canónico: isotipo + wordmark (BrandLockup) → enlaza a inicio */}
        <Link
          href="/"
          aria-label={t.nav_aria_home}
          className="relative z-10 inline-flex w-fit rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 focus-visible:ring-offset-2"
        >
          <BrandLockup />
        </Link>

        {/* Bloque central: pill + titular + accent line — solo desktop (en móvil
            recarga demasiado; se deja únicamente el logo + 'Bienvenido'). */}
        <div className="relative z-10 hidden flex-col gap-[var(--space-hero-stack)] lg:flex">
          <Pill variant="solid" tone="primary" className="self-start">
            Performance
          </Pill>
          <h1 className="font-[family-name:var(--font-display)] text-[length:var(--text-display-hero-size-mobile)] font-[number:var(--text-display-hero-weight)] italic leading-[var(--text-display-hero-line-height-mobile)] tracking-[var(--text-display-hero-letter-spacing-mobile)] text-[var(--color-text-strong)] lg:text-[length:var(--text-display-hero-size)] lg:leading-[var(--text-display-hero-line-height)] lg:tracking-[var(--text-display-hero-letter-spacing)]">
            <span className="block text-[color:var(--color-text-strong)]">{t.hero_a}</span>
            <span className="block">{t.hero_b}</span>
            {/* El punto en verde lima (--color-primary), como el botón/logo. */}
            <span className="block">
              {t.hero_c}
              <span className="text-[color:var(--color-primary)]">.</span>
            </span>
          </h1>
          <AccentLine orientation="horizontal" size="md" />
        </div>

        {/* Caption inferior con icono rayo — solo desktop (en móvil va la fila de cifrado) */}
        <div className="relative z-10 hidden items-center gap-[var(--space-checkbox-row)] lg:flex">
          <Zap
            aria-hidden="true"
            className="h-[var(--size-icon-md)] w-[var(--size-icon-md)] text-[var(--color-text-faint)]"
            fill="currentColor"
          />
          <Text
            as="span"
            className="font-[family-name:var(--text-caption-wide-font)] text-[length:var(--text-caption-wide-size)] font-[number:var(--text-caption-wide-weight)] uppercase leading-[var(--text-caption-wide-line-height)] tracking-[var(--text-caption-wide-letter-spacing)] text-[var(--color-text-faint)]"
          >
            Optimización de alto rendimiento
          </Text>
        </div>
      </aside>

      {/* FORM — abajo en mobile (stack), panel derecho 50% en desktop */}
      <section
        className="relative z-10 flex flex-1 items-end justify-center bg-transparent px-[var(--space-mobile-x)] pt-[var(--space-hero-stack)] pb-[var(--space-hero-stack)] lg:items-center lg:bg-[var(--color-surface)] lg:h-screen lg:overflow-y-auto lg:px-[var(--space-hero-right)] lg:py-[var(--space-hero-y)]"
        data-component-id="CMP-AUTH-v2-FormPanel"
      >
        <div
          className="flex w-full flex-col gap-[var(--space-title-gap)] lg:gap-[var(--space-form-stack)] lg:max-w-[var(--space-form-column-width)]"
          data-component-id="CMP-AUTH-v2-LoginColumn"
        >
          <header className="flex flex-col gap-[var(--space-title-gap)]">
            <h2 className="font-[family-name:var(--font-display)] text-[length:var(--text-title-h1-size)] font-[number:var(--text-title-h1-weight)] leading-[var(--text-title-h1-line-height)] text-[var(--color-text-strong)]">
              Bienvenido
            </h2>
          </header>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              onSubmit();
            }}
            className="flex flex-col gap-[var(--space-title-gap)] lg:gap-[var(--space-form-stack)]"
            noValidate
            aria-busy={loading || undefined}
          >
            {/* USUARIO (email) */}
            <div className="flex flex-col gap-[var(--space-input-stack)]">
              <Label htmlFor="login-email" className={labelUppercaseClassName}>
                Usuario
              </Label>
              <Input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                placeholder={t.email_placeholder}
                value={email}
                onChange={(event) => onEmailChange(event.target.value)}
                invalid={Boolean(emailError)}
                className={`${inputClassName} ${emailError ? inputErrorClassName : ''}`.trim()}
                aria-describedby={emailError ? 'login-email-error' : undefined}
              />
              {emailError && (
                <span
                  id="login-email-error"
                  role="alert"
                  className="font-[family-name:var(--font-body)] text-[length:var(--text-input-helper-error-size)] text-[var(--color-danger-strong)]"
                >
                  {emailError}
                </span>
              )}
            </div>

            {/* CONTRASEÑA con toggle mostrar/ocultar */}
            <div className="flex flex-col gap-[var(--space-input-stack)]">
              <Label htmlFor="login-password" className={labelUppercaseClassName}>
                Contraseña
              </Label>
              <div className="relative">
                <Input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(event) => onPasswordChange(event.target.value)}
                  invalid={Boolean(passwordError)}
                  className={`${inputClassName} pr-[var(--space-button-px)] ${passwordError ? inputErrorClassName : ''}`.trim()}
                  aria-describedby={passwordError ? 'login-password-error' : undefined}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  eventId="auth.login.toggle_password"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  aria-pressed={showPassword}
                  className="absolute right-1 top-1/2 h-auto -translate-y-1/2 bg-transparent p-2 text-[var(--color-text-muted)] shadow-none hover:bg-transparent"
                >
                  {showPassword ? (
                    <EyeOff
                      aria-hidden="true"
                      className="h-[var(--size-icon-md)] w-[var(--size-icon-md)]"
                    />
                  ) : (
                    <Eye
                      aria-hidden="true"
                      className="h-[var(--size-icon-md)] w-[var(--size-icon-md)]"
                    />
                  )}
                </Button>
              </div>
              {passwordError && (
                <span
                  id="login-password-error"
                  role="alert"
                  className="font-[family-name:var(--font-body)] text-[length:var(--text-input-helper-error-size)] text-[var(--color-danger-strong)]"
                >
                  {passwordError}
                </span>
              )}
            </div>

            {/* REMEMBER + recuperar contraseña */}
            <div className="flex items-center justify-between gap-[var(--space-checkbox-row)]">
              <div className="flex items-center gap-[var(--space-checkbox-row)]">
                <Checkbox
                  id="login-remember"
                  checked={remember}
                  onChange={(event) => onRememberChange(event.target.checked)}
                  className="rounded-[var(--radius-checkbox)] border-[1.5px] border-[var(--color-border-checkbox)]"
                />
                <Label
                  htmlFor="login-remember"
                  className="cursor-pointer font-[family-name:var(--font-body)] text-[length:var(--text-checkbox-label-size)] font-[number:var(--text-checkbox-label-weight)] text-[var(--color-text-strong)]"
                >
                  Mantener sesión activa por 24h
                </Label>
              </div>
              <Link
                href={ROUTES.auth.recovery()}
                className="shrink-0 font-[family-name:var(--font-body)] text-[length:var(--text-body-hint-size)] text-[var(--color-text-strong)] underline-offset-4 hover:underline"
              >
                ¿Olvidaste tu contraseña?
              </Link>
            </div>

            {/* SERVER ERROR (alert banner v2) */}
            {serverError && (
              <div
                role="alert"
                className="rounded-[var(--radius-pill)] bg-[var(--color-danger-soft)] px-[var(--space-input-px)] py-[var(--space-input-py)] font-[family-name:var(--font-body)] text-[length:var(--text-input-helper-error-size)] text-[var(--color-danger-strong)]"
              >
                {serverError}
              </div>
            )}

            {/* SUBMIT */}
            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              eventId="auth.login.submit"
              eventProps={{ method: 'password' }}
              loading={loading}
              className={buttonPrimaryClassName}
            >
              Entrar ahora{loading ? '…' : ''}
            </Button>

            {/* Enlace mágico — solo móvil (Figma 9405): alternativa sin contraseña */}
            <Link
              href={ROUTES.auth.login.magicLink()}
              className="self-center font-[family-name:var(--font-body)] text-[length:var(--text-body-hint-size)] font-[number:var(--text-button-label-weight)] text-[var(--color-text-strong)] underline-offset-4 hover:underline lg:hidden"
            >
              Entrar con enlace mágico
            </Link>
          </form>

          {/* DIVIDER + SSO ROW */}
          <SsoBlock onSsoClick={onSsoClick} dividerAria={t.divider_aria} />

          {/* LINK REGISTRO */}
          <p className="text-center font-[family-name:var(--font-display)] text-[length:var(--text-caption-wide-size)] font-[number:var(--text-caption-wide-weight)] uppercase tracking-[var(--text-caption-wide-letter-spacing)] text-[var(--color-text-muted)]">
            ¿No tienes cuenta?{' '}
            <Link
              href={ROUTES.auth.signUp()}
              className="font-[number:var(--text-wordmark-weight)] text-[var(--color-text-strong)] hover:underline"
            >
              Regístrate
            </Link>
          </p>

          {/* Fila de confianza + copyright — solo móvil (Figma 9405) */}
          <div className="flex flex-col items-center gap-[var(--space-progress-hint)] lg:hidden">
            <div className="flex items-center gap-[var(--space-checkbox-row)]">
              <Lock
                aria-hidden="true"
                className="h-[var(--size-icon-sm)] w-[var(--size-icon-sm)] text-[var(--color-text-faint)]"
              />
              <Text
                as="span"
                className="font-[family-name:var(--font-body)] text-[length:var(--text-input-helper-error-size)] font-[number:var(--text-checkbox-label-weight)] text-[var(--color-text-faint)]"
              >
                Cifrado de extremo a extremo
              </Text>
            </div>
            <Text
              as="span"
              className="text-center font-[family-name:var(--font-body)] text-[length:var(--text-caption-wide-size)] text-[var(--color-text-faint)]"
            >
              © 2026 TrainingView · Privacidad · Términos
            </Text>
          </div>
        </div>
      </section>
    </div>
  );
}

function SsoBlock({
  onSsoClick,
  dividerAria,
}: {
  onSsoClick: (provider: SsoProvider) => void;
  dividerAria: string;
}) {
  return (
    <div className="flex flex-col gap-[var(--space-title-gap)] lg:gap-[var(--space-form-stack)]">
      {/* Divider con caption centrada */}
      <div
        className="flex items-center gap-[var(--space-divider-gap)]"
        role="separator"
        aria-label={dividerAria}
      >
        <span aria-hidden="true" className="h-px flex-1 bg-[var(--color-border-soft)]" />
        <Text
          as="span"
          className="font-[family-name:var(--font-display)] text-[length:var(--text-caption-wide-size)] font-[number:var(--text-caption-wide-weight)] uppercase leading-[var(--text-caption-wide-line-height)] tracking-[var(--text-caption-wide-letter-spacing)] text-[var(--color-text-faint)]"
        >
          o continúa con
        </Text>
        <span aria-hidden="true" className="h-px flex-1 bg-[var(--color-border-soft)]" />
      </div>

      {/* OAuth row 48px circular */}
      <div
        className="flex items-center justify-center gap-[var(--space-oauth-row)]"
        data-component-id="CMP-AUTH-v2-OAuthRow"
      >
        {SSO_PROVIDERS.map((provider) => (
          <SocialButton
            key={provider}
            provider={provider}
            aria-label={`Continuar con ${provider}`}
            onClick={() => onSsoClick(provider)}
            className={socialButtonClassName}
          >
            {provider}
          </SocialButton>
        ))}
      </div>
    </div>
  );
}
