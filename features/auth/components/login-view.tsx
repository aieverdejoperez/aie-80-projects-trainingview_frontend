'use client';

import { ROUTES } from '@/lib/routes/gen';
// MIGRADO A BRANDING V2 — 2026-05-31. Responsive 2026-06-01.
// Rediseño fiel a Figma R002.C001 (Login-Default-Empty) — 2026-06-02.
// Consume var(--brand-v2-*). No mezclar con tokens legacy.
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

import { Link } from '@/lib/i18n/link';
import { Eye, EyeOff, Lock, Zap } from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';

import {
  AccentLine,
  BrandLogo,
  Button,
  Checkbox,
  Input,
  Label,
  Pill,
  SocialButton,
  Text,
} from '@/shared/ui';

import {
  buttonV2PrimaryClassName,
  inputV2ClassName,
  inputV2ErrorClassName,
  labelV2UppercaseClassName,
  socialButtonV2ClassName,
} from './auth-v2-styles';

export type SsoProvider = 'google' | 'apple' | 'microsoft' | 'facebook';

export interface LoginViewProps {
  email: string;
  password: string;
  remember: boolean;
  emailError?: string;
  passwordError?: string;
  serverError?: string;
  loading: boolean;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onRememberChange: (value: boolean) => void;
  onSubmit: () => void;
  onSsoClick: (provider: SsoProvider) => void;
}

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

  return (
    <div
      data-brand="v2"
      data-page-id="PAGE-R002.C001-login-default"
      className="relative flex min-h-screen flex-col overflow-hidden bg-[var(--brand-v2-color-surface-page)] lg:grid lg:grid-cols-2 lg:bg-transparent"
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
        className="relative z-10 flex flex-col gap-[var(--brand-v2-space-hero-stack)] overflow-hidden bg-transparent px-[var(--brand-v2-space-mobile-x)] pt-[var(--brand-v2-space-hero-stack)] pb-[var(--brand-v2-space-hero-stack)] lg:justify-between lg:gap-0 lg:bg-[var(--brand-v2-color-surface-hero-bg)] lg:px-[var(--brand-v2-space-hero-x)] lg:py-[var(--brand-v2-space-hero-y)]"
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

        {/* Lockup: isotipo + wordmark */}
        <div className="relative z-10 flex items-center gap-2">
          <BrandLogo aria-label="" className="h-7 w-auto" />
          <p className="font-[family-name:var(--brand-v2-text-wordmark-font)] text-[length:var(--brand-v2-text-wordmark-size)] font-[number:var(--brand-v2-text-wordmark-weight)] italic leading-[var(--brand-v2-text-wordmark-line-height)] tracking-[var(--brand-v2-text-wordmark-letter-spacing)] text-[var(--brand-v2-color-text-primary)]">
            TRAININGVIEW
          </p>
        </div>

        {/* Bloque central: pill + titular + accent line — solo desktop (en móvil
            recarga demasiado; se deja únicamente el logo + 'Bienvenido'). */}
        <div className="relative z-10 hidden flex-col gap-[var(--brand-v2-space-hero-stack)] lg:flex">
          <Pill variant="solid" tone="primary" className="self-start">
            Performance
          </Pill>
          <h1 className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-display-hero-size-mobile)] font-[number:var(--brand-v2-text-display-hero-weight)] italic leading-[var(--brand-v2-text-display-hero-line-height-mobile)] tracking-[var(--brand-v2-text-display-hero-letter-spacing-mobile)] text-[var(--brand-v2-color-text-primary)] lg:text-[length:var(--brand-v2-text-display-hero-size)] lg:leading-[var(--brand-v2-text-display-hero-line-height)] lg:tracking-[var(--brand-v2-text-display-hero-letter-spacing)]">
            <span className="block text-[var(--brand-v2-color-primary)]">Supera</span>
            <span className="block">tus</span>
            <span className="block">límites.</span>
          </h1>
          <AccentLine orientation="horizontal" size="md" />
        </div>

        {/* Caption inferior con icono rayo — solo desktop (en móvil va la fila de cifrado) */}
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

      {/* FORM — abajo en mobile (stack), panel derecho 50% en desktop */}
      <section
        className="relative z-10 flex flex-1 items-end justify-center bg-transparent px-[var(--brand-v2-space-mobile-x)] pt-[var(--brand-v2-space-hero-stack)] pb-[var(--brand-v2-space-hero-stack)] lg:items-center lg:bg-[var(--brand-v2-color-surface-page)] lg:p-[var(--brand-v2-space-hero-right)]"
        data-component-id="CMP-AUTH-v2-FormPanel"
      >
        <div
          className="flex w-full flex-col gap-[var(--brand-v2-space-title-gap)] lg:gap-[var(--brand-v2-space-form-stack)] lg:max-w-[var(--brand-v2-space-form-column-width)]"
          data-component-id="CMP-AUTH-v2-LoginColumn"
        >
          <header className="flex flex-col gap-[var(--brand-v2-space-title-gap)]">
            <h2 className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-title-h1-size)] font-[number:var(--brand-v2-text-title-h1-weight)] leading-[var(--brand-v2-text-title-h1-line-height)] text-[var(--brand-v2-color-text-primary)]">
              Bienvenido
            </h2>
          </header>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              onSubmit();
            }}
            className="flex flex-col gap-[var(--brand-v2-space-title-gap)] lg:gap-[var(--brand-v2-space-form-stack)]"
            noValidate
            aria-busy={loading || undefined}
          >
            {/* USUARIO (email) */}
            <div className="flex flex-col gap-[var(--brand-v2-space-input-stack)]">
              <Label htmlFor="login-email" className={labelV2UppercaseClassName}>
                Usuario
              </Label>
              <Input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                placeholder="usuario@trainingview.com"
                value={email}
                onChange={(event) => onEmailChange(event.target.value)}
                invalid={Boolean(emailError)}
                className={`${inputV2ClassName} ${emailError ? inputV2ErrorClassName : ''}`.trim()}
                aria-describedby={emailError ? 'login-email-error' : undefined}
              />
              {emailError && (
                <span
                  id="login-email-error"
                  role="alert"
                  className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-input-helper-error-size)] text-[var(--brand-v2-color-danger-text)]"
                >
                  {emailError}
                </span>
              )}
            </div>

            {/* CONTRASEÑA con toggle mostrar/ocultar */}
            <div className="flex flex-col gap-[var(--brand-v2-space-input-stack)]">
              <Label htmlFor="login-password" className={labelV2UppercaseClassName}>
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
                  className={`${inputV2ClassName} pr-[var(--brand-v2-space-button-px)] ${passwordError ? inputV2ErrorClassName : ''}`.trim()}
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
                  className="absolute right-1 top-1/2 h-auto -translate-y-1/2 bg-transparent p-2 text-[var(--brand-v2-color-text-secondary)] shadow-none hover:bg-transparent"
                >
                  {showPassword ? (
                    <EyeOff
                      aria-hidden="true"
                      className="h-[var(--brand-v2-size-icon-md)] w-[var(--brand-v2-size-icon-md)]"
                    />
                  ) : (
                    <Eye
                      aria-hidden="true"
                      className="h-[var(--brand-v2-size-icon-md)] w-[var(--brand-v2-size-icon-md)]"
                    />
                  )}
                </Button>
              </div>
              {passwordError && (
                <span
                  id="login-password-error"
                  role="alert"
                  className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-input-helper-error-size)] text-[var(--brand-v2-color-danger-text)]"
                >
                  {passwordError}
                </span>
              )}
            </div>

            {/* REMEMBER + recuperar contraseña */}
            <div className="flex items-center justify-between gap-[var(--brand-v2-space-checkbox-row)]">
              <div className="flex items-center gap-[var(--brand-v2-space-checkbox-row)]">
                <Checkbox
                  id="login-remember"
                  checked={remember}
                  onChange={(event) => onRememberChange(event.target.checked)}
                  className="rounded-[var(--brand-v2-radius-checkbox)] border-[1.5px] border-[var(--brand-v2-color-border-checkbox)]"
                />
                <Label
                  htmlFor="login-remember"
                  className="cursor-pointer font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-checkbox-label-size)] font-[number:var(--brand-v2-text-checkbox-label-weight)] text-[var(--brand-v2-color-text-primary)]"
                >
                  Mantener sesión activa por 24h
                </Label>
              </div>
              <Link
                href={ROUTES.auth.recovery()}
                className="shrink-0 font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-hint-size)] text-[var(--brand-v2-color-text-primary)] underline-offset-4 hover:underline"
              >
                ¿Olvidaste tu contraseña?
              </Link>
            </div>

            {/* SERVER ERROR (alert banner v2) */}
            {serverError && (
              <div
                role="alert"
                className="rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-danger-bg)] px-[var(--brand-v2-space-input-px)] py-[var(--brand-v2-space-input-py)] font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-input-helper-error-size)] text-[var(--brand-v2-color-danger-text)]"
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
              className={buttonV2PrimaryClassName}
            >
              Entrar ahora{loading ? '…' : ''}
            </Button>

            {/* Enlace mágico — solo móvil (Figma 9405): alternativa sin contraseña */}
            <Link
              href={ROUTES.auth.login.magicLink()}
              className="self-center font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-hint-size)] font-[number:var(--brand-v2-text-button-label-weight)] text-[var(--brand-v2-color-text-primary)] underline-offset-4 hover:underline lg:hidden"
            >
              Entrar con enlace mágico
            </Link>
          </form>

          {/* DIVIDER + SSO ROW */}
          <SsoBlock onSsoClick={onSsoClick} />

          {/* LINK REGISTRO */}
          <p className="text-center font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-caption-wide-size)] font-[number:var(--brand-v2-text-caption-wide-weight)] uppercase tracking-[var(--brand-v2-text-caption-wide-letter-spacing)] text-[var(--brand-v2-color-text-secondary)]">
            ¿No tienes cuenta?{' '}
            <Link
              href={ROUTES.auth.signUp()}
              className="font-[number:var(--brand-v2-text-wordmark-weight)] text-[var(--brand-v2-color-text-primary)] hover:underline"
            >
              Regístrate
            </Link>
          </p>

          {/* Fila de confianza + copyright — solo móvil (Figma 9405) */}
          <div className="flex flex-col items-center gap-[var(--brand-v2-space-progress-hint)] lg:hidden">
            <div className="flex items-center gap-[var(--brand-v2-space-checkbox-row)]">
              <Lock
                aria-hidden="true"
                className="h-[var(--brand-v2-size-icon-sm)] w-[var(--brand-v2-size-icon-sm)] text-[var(--brand-v2-color-text-caption)]"
              />
              <Text
                as="span"
                className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-input-helper-error-size)] font-[number:var(--brand-v2-text-checkbox-label-weight)] text-[var(--brand-v2-color-text-caption)]"
              >
                Cifrado de extremo a extremo
              </Text>
            </div>
            <Text
              as="span"
              className="text-center font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-caption-wide-size)] text-[var(--brand-v2-color-text-caption)]"
            >
              © 2026 TrainingView · Privacidad · Términos
            </Text>
          </div>
        </div>
      </section>
    </div>
  );
}

function SsoBlock({ onSsoClick }: { onSsoClick: (provider: SsoProvider) => void }) {
  return (
    <div className="flex flex-col gap-[var(--brand-v2-space-title-gap)] lg:gap-[var(--brand-v2-space-form-stack)]">
      {/* Divider con caption centrada */}
      <div
        className="flex items-center gap-[var(--brand-v2-space-divider-gap)]"
        role="separator"
        aria-label="o continúa con"
      >
        <span
          aria-hidden="true"
          className="h-px flex-1 bg-[var(--brand-v2-color-border-divider)]"
        />
        <Text
          as="span"
          className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-caption-wide-size)] font-[number:var(--brand-v2-text-caption-wide-weight)] uppercase leading-[var(--brand-v2-text-caption-wide-line-height)] tracking-[var(--brand-v2-text-caption-wide-letter-spacing)] text-[var(--brand-v2-color-text-caption)]"
        >
          o continúa con
        </Text>
        <span
          aria-hidden="true"
          className="h-px flex-1 bg-[var(--brand-v2-color-border-divider)]"
        />
      </div>

      {/* OAuth row 48px circular */}
      <div
        className="flex items-center justify-center gap-[var(--brand-v2-space-oauth-row)]"
        data-component-id="CMP-AUTH-v2-OAuthRow"
      >
        {SSO_PROVIDERS.map((provider) => (
          <SocialButton
            key={provider}
            provider={provider}
            aria-label={`Continuar con ${provider}`}
            onClick={() => onSsoClick(provider)}
            className={socialButtonV2ClassName}
          >
            {provider}
          </SocialButton>
        ))}
      </div>
    </div>
  );
}
