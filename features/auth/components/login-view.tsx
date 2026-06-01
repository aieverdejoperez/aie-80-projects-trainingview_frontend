// MIGRADO A BRANDING V2 — 2026-05-31. Responsive 2026-06-01.
// Consume var(--brand-v2-*). No mezclar con tokens legacy.
//
// LoginView — presentación pura del flujo de login en branding v2.
//
// Recibe valores de formulario, errores y handlers desde `login-container.tsx`.
// NO importa de `api/` (regla B8 en `scripts/audit-boundaries.mjs`, TV-530).
// Este archivo es el único que el re-export desde Figma puede tocar cuando se
// rediseña la pantalla de login.
//
// Layout 100 % responsive con un solo CSS (Tailwind responsive prefix `lg:`,
// breakpoint 1024px). Spec branding v2 (`docs/BRANDING_V2_GUIDE.md` §11):
//   - Mobile (< 1024px, nodos Figma 9405:59 etc.): stack vertical. Hero compacto
//     arriba (bg-hero + BrandBadge + Pill + headline 26/32/-0.5px). Form abajo
//     con padding mobile 28x32. Form column ocupa todo el ancho disponible.
//   - Desktop (≥ 1024px, nodos Figma desktop): split-hero 50/50. HeroLeft px-72
//     py-60 + BrandBadge + AccentLine + Pill. HeroRight bg-page + columna fija
//     420px + form-stack 24 + OAuth row.
//
// Tipografía dual: Montserrat ExtraBold Italic (display) + Hanken Grotesk (body).
// Sistema plano: cero shadows. Radius pill universal (inputs + buttons + socials).
//
// Parte del piloto TV-531 del refactor TV-526 (split view/container).

'use client';

import Link from 'next/link';

import {
  AccentLine,
  BrandBadge,
  Button,
  Checkbox,
  Input,
  Label,
  Pill,
  SocialButton,
  Text,
} from '@/shared/ui';

export type SsoProvider = 'google' | 'apple' | 'microsoft';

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

const SSO_PROVIDERS = ['google', 'apple', 'microsoft'] as const satisfies readonly SsoProvider[];

// Estilos v2 reutilizables sin variant Button/Input v2 todavía. Override className
// con tokens v2 puros. Cuando button.tsx/input.tsx incorporen variant `v2`, se
// retiran estas constantes y se pasa `variant="v2-primary"` etc.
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
].join(' ');

const socialButtonV2ClassName = [
  'h-[var(--brand-v2-size-social)] w-[var(--brand-v2-size-social)]',
  'rounded-[var(--brand-v2-radius-pill)]',
  'bg-[var(--brand-v2-color-surface-muted)]',
  'border-0',
  'shadow-none',
  'p-0',
  '[&>span:last-child]:hidden', // SocialButton renderiza un <span> con label; en v2 solo icono.
  'hover:bg-[var(--brand-v2-color-surface-muted)] hover:translate-y-0 hover:shadow-none',
].join(' ');

const labelV2UppercaseClassName = [
  'font-[family-name:var(--brand-v2-font-family-display)]',
  'text-[length:var(--brand-v2-text-input-label-size)]',
  'font-[number:var(--brand-v2-text-input-label-weight)]',
  'uppercase tracking-wide',
  'text-[var(--brand-v2-color-text-primary)]',
].join(' ');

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

  return (
    <div
      data-brand="v2"
      data-page-id="PAGE-R002.C001-login-default"
      className="flex min-h-screen flex-col lg:grid lg:grid-cols-2"
    >
      {/* HERO — banner compacto en mobile, panel izquierdo 50% en desktop */}
      <aside
        className="relative flex flex-col gap-[var(--brand-v2-space-hero-stack)] bg-[var(--brand-v2-color-surface-hero-bg)] px-[var(--brand-v2-space-mobile-x)] py-[var(--brand-v2-space-mobile-y)] lg:justify-between lg:gap-0 lg:px-[var(--brand-v2-space-hero-x)] lg:py-[var(--brand-v2-space-hero-y)]"
        data-component-id="CMP-AUTH-v2-Hero"
      >
        <div className="flex flex-col gap-[var(--brand-v2-space-hero-stack)]">
          <BrandBadge tone="neutral" aria-label="TrainingView" />
          <Pill variant="solid" tone="primary">
            Performance
          </Pill>
        </div>

        <div className="flex flex-col gap-[var(--brand-v2-space-hero-stack)]">
          <h1 className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-display-hero-size-mobile)] font-[number:var(--brand-v2-text-display-hero-weight)] italic leading-[var(--brand-v2-text-display-hero-line-height-mobile)] tracking-[var(--brand-v2-text-display-hero-letter-spacing-mobile)] text-[var(--brand-v2-color-text-primary)] lg:text-[length:var(--brand-v2-text-display-hero-size)] lg:leading-[var(--brand-v2-text-display-hero-line-height)] lg:tracking-[var(--brand-v2-text-display-hero-letter-spacing)]">
            <span className="block">Accede</span>
            <span className="block">a tu</span>
            <span className="block">entrenamiento.</span>
          </h1>
          <AccentLine orientation="horizontal" size="md" />
          <p className="max-w-[420px] font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-size)] font-[number:var(--brand-v2-text-body-weight)] leading-[var(--brand-v2-text-body-line-height)] text-[var(--brand-v2-color-text-secondary)]">
            Tu plan, tus sesiones y tus datos: todo conectado en TrainingView.
          </p>
        </div>
      </aside>

      {/* FORM — abajo en mobile (stack), panel derecho 50% en desktop */}
      <section
        className="flex flex-1 items-start justify-center bg-[var(--brand-v2-color-surface-page)] px-[var(--brand-v2-space-mobile-x)] py-[var(--brand-v2-space-mobile-y)] lg:items-center lg:p-[var(--brand-v2-space-hero-right)]"
        data-component-id="CMP-AUTH-v2-FormPanel"
      >
        <div
          className="flex w-full flex-col gap-[var(--brand-v2-space-form-stack)] lg:max-w-[var(--brand-v2-space-form-column-width)]"
          data-component-id="CMP-AUTH-v2-LoginColumn"
        >
          <header className="flex flex-col gap-[var(--brand-v2-space-title-gap)]">
            <h2 className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-title-h1-size)] font-[number:var(--brand-v2-text-title-h1-weight)] leading-[var(--brand-v2-text-title-h1-line-height)] text-[var(--brand-v2-color-text-primary)]">
              Iniciar sesión
            </h2>
            <p className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-size)] leading-[var(--brand-v2-text-body-line-height)] text-[var(--brand-v2-color-text-secondary)]">
              Accede a tu cuenta de TrainingView.
            </p>
          </header>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              onSubmit();
            }}
            className="flex flex-col gap-[var(--brand-v2-space-form-stack)]"
            noValidate
            aria-busy={loading || undefined}
          >
            {/* EMAIL */}
            <div className="flex flex-col gap-[var(--brand-v2-space-input-stack)]">
              <Label htmlFor="login-email" className={labelV2UppercaseClassName}>
                Email
              </Label>
              <Input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                required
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

            {/* PASSWORD */}
            <div className="flex flex-col gap-[var(--brand-v2-space-input-stack)]">
              <Label htmlFor="login-password" className={labelV2UppercaseClassName}>
                Contraseña
              </Label>
              <Input
                id="login-password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => onPasswordChange(event.target.value)}
                invalid={Boolean(passwordError)}
                className={`${inputV2ClassName} ${passwordError ? inputV2ErrorClassName : ''}`.trim()}
                aria-describedby={passwordError ? 'login-password-error' : undefined}
              />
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

            {/* REMEMBER */}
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
                Recordarme durante 90 días
              </Label>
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
              Acceder{loading ? '…' : ''}
            </Button>

            {/* LINKS */}
            <div className="flex items-center justify-between">
              <Link
                href="/recovery"
                className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-hint-size)] text-[var(--brand-v2-color-text-primary)] underline-offset-4 hover:underline"
              >
                ¿Olvidaste tu contraseña?
              </Link>
              <Link
                href="/register"
                className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-hint-size)] text-[var(--brand-v2-color-text-secondary)] hover:text-[var(--brand-v2-color-text-primary)]"
              >
                Crear cuenta
              </Link>
            </div>
          </form>

          {/* DIVIDER + SSO ROW */}
          <SsoBlock onSsoClick={onSsoClick} />
        </div>
      </section>
    </div>
  );
}

function SsoBlock({ onSsoClick }: { onSsoClick: (provider: SsoProvider) => void }) {
  return (
    <div className="flex flex-col gap-[var(--brand-v2-space-form-stack)]">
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
