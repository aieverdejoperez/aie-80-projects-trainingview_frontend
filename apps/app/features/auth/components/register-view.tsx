'use client';

import { ROUTES } from '@/lib/routes/gen';
// WIZARD POR FASES — Paso 1 "Crea tu cuenta" (R002.C006). Fiel a Figma 16023:17904.
// 2026-06-10.
//
// RegisterView — presentación pura del Paso 1 del wizard. Recoge SOLO identidad
// básica (nombre completo + email + contraseña). La elección de perfil
// (Deportista/Profesional/Empresa) se traslada al Paso 2 ("¿Cuál es tu enfoque?").
// Los T&C pasan a aceptación implícita (nota bajo el botón).
//
// Copy ES hardcodeada (exemplar two-fa-view/login-view). NO importa api/ (B8).
//
// Layout responsive (un solo CSS): mobile stack vertical, lg split-hero 50/50.
// Hero izquierdo = foto performance "Únete al equipo" (sin cambios).

import { Link } from '@/lib/i18n/link';
import { Camera, Eye, EyeOff, Zap } from 'lucide-react';
import Image from 'next/image';
import { useId, useMemo, useRef, useState } from 'react';
import type { UseFormReturn } from 'react-hook-form';

import {
  AccentLine,
  Alert,
  BrandLockup,
  Button,
  Input,
  Label,
  Pill,
  SocialButton,
  Text,
} from '@/shared/ui';
import { cn } from '@/shared/utils/cn';

import type { AuthSsoProvider } from '../api/contracts';
// type-only import permitido por B8.
import {
  buttonPrimaryClassName,
  inputClassName,
  inputErrorClassName,
  labelUppercaseClassName,
  socialButtonClassName,
} from './auth-styles';
import type { RegisterFormValues } from './register-schema';

export type RegisterFormApi = UseFormReturn<RegisterFormValues>;

export type RegisterEmailStatusState =
  | null
  | { status: 'available' | 'pending_verification' | 'registered'; checking: false }
  | { status: null; checking: true };

export type RegisterErrorKind = 'email_exists' | 'generic' | null;

const SSO_PROVIDERS: ReadonlyArray<{ value: AuthSsoProvider; label: string }> = [
  { value: 'google', label: 'Regístrate con Google' },
  { value: 'apple', label: 'Regístrate con Apple' },
  { value: 'microsoft', label: 'Regístrate con Microsoft' },
  { value: 'facebook', label: 'Regístrate con Facebook' },
];

const inlineErrorClassName =
  'font-[family-name:var(--font-body)] text-[length:var(--text-input-helper-error-size)] text-[var(--color-danger-strong)]';

const inlineHintClassName =
  'font-[family-name:var(--font-body)] text-[length:var(--text-input-helper-error-size)] text-[var(--color-text-muted)]';

export interface RegisterViewProps {
  formApi: RegisterFormApi;
  emailStatus: RegisterEmailStatusState;
  ssoLoading: AuthSsoProvider | null;
  submitting: boolean;
  errorKind: RegisterErrorKind;
  errorMessage?: string;
  onEmailBlur: (value: string) => void;
  onEmailChangeReset: () => void;
  onEmailPendingContinue: (email: string) => void;
  onSsoClick: (provider: AuthSsoProvider) => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
}

/** Fuerza de la contraseña en 3 niveles (0..3) — fiel al meter de 3 barras del frame. */
function passwordStrength(password: string): number {
  if (!password) return 0;
  let score = 0;
  if (password.length >= 8) score++;
  if (/[0-9]/.test(password) || /[^A-Za-z0-9]/.test(password)) score++;
  if (password.length >= 12 && /[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  return score;
}

export function RegisterView(props: RegisterViewProps) {
  const {
    formApi,
    emailStatus,
    ssoLoading,
    submitting,
    errorKind,
    errorMessage,
    onEmailBlur,
    onEmailChangeReset,
    onEmailPendingContinue,
    onSsoClick,
    onSubmit,
  } = props;

  const {
    register,
    watch,
    formState: { errors },
  } = formApi;

  const passwordId = useId();
  const [showPassword, setShowPassword] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const passwordValue = watch('password') ?? '';
  const nameValue = watch('full_name') ?? '';
  const strength = passwordStrength(passwordValue);

  const avatarInitial = useMemo(() => {
    const trimmed = nameValue.trim();
    return trimmed ? trimmed.charAt(0).toUpperCase() : 'TV';
  }, [nameValue]);

  function handleAvatarChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () =>
      setAvatarPreview(typeof reader.result === 'string' ? reader.result : null);
    reader.readAsDataURL(file);
  }

  return (
    <div
      data-page-id="PAGE-R002.C006-register-account"
      className="relative flex min-h-screen flex-col overflow-hidden bg-[var(--color-surface)] lg:grid lg:h-screen lg:grid-cols-2 lg:bg-transparent"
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

      {/* HERO izquierdo — foto + logo + pill + caption (idéntico a login). */}
      <aside
        className="relative z-10 flex flex-col gap-[var(--space-hero-stack)] overflow-hidden bg-transparent px-[var(--space-mobile-x)] pt-[var(--space-mobile-y)] pb-[var(--space-hero-stack)] lg:justify-between lg:gap-0 lg:bg-[var(--color-surface-inset)] lg:px-[var(--space-hero-x)] lg:py-[var(--space-hero-y)]"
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

        <Link
          href="/"
          aria-label="TrainingView, ir a inicio"
          className="relative z-10 inline-flex w-fit rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 focus-visible:ring-offset-2"
        >
          <BrandLockup />
        </Link>

        <div className="relative z-10 hidden flex-col gap-[var(--space-hero-stack)] lg:flex">
          <Pill variant="solid" tone="primary" className="self-start">
            Performance
          </Pill>
          <h1 className="font-[family-name:var(--font-display)] text-[length:var(--text-display-hero-size-mobile)] font-[number:var(--text-display-hero-weight)] italic leading-[var(--text-display-hero-line-height-mobile)] tracking-[var(--text-display-hero-letter-spacing-mobile)] text-[var(--color-text-strong)] lg:text-[length:var(--text-display-hero-size)] lg:leading-[var(--text-display-hero-line-height)] lg:tracking-[var(--text-display-hero-letter-spacing)]">
            <span className="block">Únete</span>
            <span className="block">al</span>
            <span className="block text-[color:var(--color-text-strong)]">equipo.</span>
          </h1>
          <AccentLine orientation="horizontal" size="md" />
        </div>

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

      {/* FORM derecho — Paso 1 del wizard. */}
      <section
        className="relative z-10 flex flex-1 items-start justify-center bg-transparent px-[var(--space-mobile-x)] pt-[var(--space-hero-stack)] pb-[var(--space-mobile-y)] lg:h-screen lg:items-center lg:overflow-y-auto lg:bg-[var(--color-surface)] lg:px-[var(--space-hero-right)] lg:py-[var(--space-hero-y)]"
        data-component-id="CMP-AUTH-v2-FormPanel"
      >
        <div
          className="flex w-full flex-col gap-[var(--space-form-stack)] lg:my-auto lg:max-w-[var(--space-form-column-width)] lg:gap-4"
          data-component-id="CMP-R002.C006-AUTH-RegisterCard"
        >
          {/* PROGRESS HEADER — 2 barras + "PASO 1 DE 2". */}
          <div className="flex flex-col gap-[var(--space-progress-hint)]">
            <div className="flex items-center gap-[var(--space-checkbox-row)]" aria-hidden="true">
              <span className="h-1 w-12 rounded-[var(--radius-pill)] bg-[var(--color-primary-deep)]" />
              <span className="h-1 w-12 rounded-[var(--radius-pill)] bg-[var(--color-border-soft)]" />
            </div>
            <Text
              as="span"
              className="font-[family-name:var(--font-display)] text-[length:var(--text-caption-wide-size)] font-[number:var(--text-caption-wide-weight)] uppercase tracking-[var(--text-caption-wide-letter-spacing)] text-[var(--color-text-muted)]"
            >
              Paso 1 de 2
            </Text>
          </div>

          <header className="flex flex-col gap-[var(--space-title-gap)]">
            <h1 className="font-[family-name:var(--font-display)] text-[length:var(--text-title-h1-size)] font-[number:var(--text-title-h1-weight)] leading-[var(--text-title-h1-line-height)] text-[var(--color-text-strong)]">
              Crea tu cuenta
            </h1>
            <p className="font-[family-name:var(--font-body)] text-[length:var(--text-body-size)] leading-[var(--text-body-line-height)] text-[var(--color-text-muted)]">
              Únete y empieza a entrenar como un profesional.
            </p>
          </header>

          {/* AVATAR UPLOADER — círculo + badge cámara lima. */}
          <div className="flex">
            <div className="relative">
              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                className="flex size-24 items-center justify-center overflow-hidden rounded-[var(--radius-pill)] border border-[var(--color-text-strong)] bg-[var(--color-surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
                aria-label="Subir foto de perfil"
                data-component-id="CMP-R002.C006-AUTH-AvatarUploader"
              >
                {avatarPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={avatarPreview} alt="" className="size-full object-cover" />
                ) : (
                  <span className="font-[family-name:var(--font-display)] text-[length:var(--text-body-size)] font-[number:var(--text-title-h1-weight)] text-[var(--color-text-strong)]">
                    {avatarInitial}
                  </span>
                )}
              </button>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-1 -right-1 flex size-9 items-center justify-center rounded-[var(--radius-pill)] border-4 border-[var(--color-surface)] bg-[var(--color-primary)]"
              >
                <Camera
                  className="h-[var(--size-icon-sm)] w-[var(--size-icon-sm)] text-[var(--color-text-strong)]"
                  aria-hidden="true"
                />
              </span>
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleAvatarChange}
                tabIndex={-1}
              />
            </div>
          </div>

          {errorKind === 'email_exists' && (
            <Alert tone="warn" title="Ya existe una cuenta con este email.">
              <Link href={ROUTES.auth.login()} className="font-semibold underline">
                Inicia sesión
              </Link>
            </Alert>
          )}
          {errorKind === 'generic' && (
            <Alert tone="danger" title="No hemos podido completar el registro">
              {errorMessage ?? 'Algo ha fallado. Inténtalo de nuevo en unos segundos.'}
            </Alert>
          )}

          <form
            onSubmit={onSubmit}
            noValidate
            className="flex flex-col gap-[var(--space-form-stack)] lg:gap-4"
            data-component-id="CMP-R002.C006-AUTH-RegisterForm"
            aria-busy={submitting || undefined}
          >
            {/* NOMBRE COMPLETO */}
            <div className="flex flex-col gap-[var(--space-input-stack)]">
              <Label htmlFor="reg-name" className={labelUppercaseClassName}>
                Nombre completo
              </Label>
              <Input
                id="reg-name"
                type="text"
                autoComplete="name"
                placeholder="Nombre completo"
                invalid={Boolean(errors.full_name)}
                className={`${inputClassName} ${errors.full_name ? inputErrorClassName : ''}`.trim()}
                aria-describedby={errors.full_name ? 'reg-name-error' : undefined}
                data-component-id="CMP-R002.C006-AUTH-NameField"
                {...register('full_name')}
              />
              {errors.full_name && (
                <span id="reg-name-error" role="alert" className={inlineErrorClassName}>
                  Introduce tu nombre (mínimo 2 caracteres).
                </span>
              )}
            </div>

            {/* EMAIL — onBlur 3 estados */}
            <div className="flex flex-col gap-[var(--space-input-stack)]">
              <Label htmlFor="reg-email" className={labelUppercaseClassName}>
                Email
              </Label>
              <Input
                id="reg-email"
                type="email"
                autoComplete="email"
                placeholder="tu@email.com"
                invalid={Boolean(errors.email) || emailStatus?.status === 'registered'}
                className={cn(
                  inputClassName,
                  (errors.email || emailStatus?.status === 'registered') && inputErrorClassName,
                )}
                aria-describedby={
                  errors.email ? 'reg-email-error' : emailStatus ? 'reg-email-status' : undefined
                }
                data-component-id="CMP-R002.C006-AUTH-EmailField"
                data-email-status={emailStatus?.status ?? undefined}
                {...register('email', {
                  onBlur: (e) => onEmailBlur(e.target.value),
                  onChange: onEmailChangeReset,
                })}
              />
              {errors.email && (
                <span id="reg-email-error" role="alert" className={inlineErrorClassName}>
                  Introduce un email válido.
                </span>
              )}
              {!errors.email && emailStatus?.status === 'available' && (
                <span id="reg-email-status" className={inlineHintClassName}>
                  Email disponible · puedes continuar.
                </span>
              )}
              {!errors.email && emailStatus?.status === 'pending_verification' && (
                <div
                  id="reg-email-status"
                  className={`${inlineHintClassName} flex items-center gap-2`}
                >
                  <span>Ya empezaste el registro pero falta validar el email.</span>
                  <button
                    type="button"
                    onClick={() => {
                      const v = (document.getElementById('reg-email') as HTMLInputElement | null)
                        ?.value;
                      if (v) onEmailPendingContinue(v);
                    }}
                    className="font-semibold text-[var(--color-text-strong)] underline-offset-4 hover:underline"
                  >
                    Completar validación →
                  </button>
                </div>
              )}
              {!errors.email && emailStatus?.status === 'registered' && (
                <span id="reg-email-status" className={inlineErrorClassName}>
                  Este email ya tiene cuenta.{' '}
                  <Link
                    href={ROUTES.auth.login()}
                    className="font-semibold underline-offset-4 hover:underline"
                  >
                    Inicia sesión →
                  </Link>
                </span>
              )}
              {emailStatus?.checking && (
                <span id="reg-email-status" className={inlineHintClassName}>
                  Comprobando…
                </span>
              )}
            </div>

            {/* CONTRASEÑA con toggle ojo */}
            <div className="flex flex-col gap-[var(--space-input-stack)]">
              <Label htmlFor={passwordId} className={labelUppercaseClassName}>
                Contraseña
              </Label>
              <div className="relative">
                <Input
                  id={passwordId}
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="••••••••"
                  invalid={Boolean(errors.password)}
                  className={cn(
                    inputClassName,
                    'pr-[calc(var(--space-input-px)+var(--size-icon-md)+var(--space-progress-hint))]',
                    errors.password && inputErrorClassName,
                  )}
                  aria-describedby={errors.password ? 'reg-password-error' : 'reg-password-hint'}
                  data-component-id="CMP-R002.C006-AUTH-PasswordField"
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-[var(--space-input-px)] top-1/2 flex -translate-y-1/2 items-center justify-center text-[var(--color-text-muted)] hover:text-[var(--color-text-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  aria-pressed={showPassword}
                >
                  {showPassword ? (
                    <EyeOff
                      className="h-[var(--size-icon-md)] w-[var(--size-icon-md)]"
                      aria-hidden="true"
                    />
                  ) : (
                    <Eye
                      className="h-[var(--size-icon-md)] w-[var(--size-icon-md)]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              </div>
              {errors.password && (
                <span id="reg-password-error" role="alert" className={inlineErrorClassName}>
                  Mínimo 8 caracteres.
                </span>
              )}

              {/* Meter 3 barras + hint estático. */}
              <div className="flex flex-col gap-[var(--space-input-stack)]" aria-hidden="true">
                <div className="flex items-start gap-[var(--space-progress-hint)]">
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className={cn(
                        'h-[5px] flex-1 rounded-[var(--radius-pill)]',
                        i < strength
                          ? 'bg-[var(--color-primary)]'
                          : 'bg-[var(--color-border-soft)]',
                      )}
                    />
                  ))}
                </div>
              </div>
              <span id="reg-password-hint" className={inlineHintClassName}>
                Usa 8+ caracteres con números y símbolos.
              </span>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              eventId="auth.register.submit"
              loading={submitting}
              className={buttonPrimaryClassName}
              data-component-id="CMP-R002.C006-AUTH-SubmitButton"
            >
              Siguiente
            </Button>

            {/* T&C implícito. */}
            <Text
              as="p"
              className="text-center font-[family-name:var(--font-body)] text-[length:var(--text-input-helper-error-size)] leading-normal text-[var(--color-text-muted)]"
            >
              Al continuar aceptas los{' '}
              <Link
                href={ROUTES.landing.legal.terms()}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[var(--color-text-strong)] underline-offset-4 hover:underline"
              >
                Términos
              </Link>{' '}
              y la{' '}
              <Link
                href={ROUTES.landing.legal.privacy()}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[var(--color-text-strong)] underline-offset-4 hover:underline"
              >
                Política de Privacidad
              </Link>
              .
            </Text>
          </form>

          {/* DIVIDER + SSO ROW */}
          <div className="flex flex-col gap-[var(--space-form-stack)]">
            <div
              className="flex items-center gap-[var(--space-divider-gap)]"
              role="separator"
              aria-label="O regístrate con"
            >
              <span aria-hidden="true" className="h-px flex-1 bg-[var(--color-border-soft)]" />
              <Text
                as="span"
                className="font-[family-name:var(--font-display)] text-[length:var(--text-caption-wide-size)] font-[number:var(--text-caption-wide-weight)] uppercase leading-[var(--text-caption-wide-line-height)] tracking-[var(--text-caption-wide-letter-spacing)] text-[var(--color-text-faint)]"
              >
                O regístrate con
              </Text>
              <span aria-hidden="true" className="h-px flex-1 bg-[var(--color-border-soft)]" />
            </div>

            <div
              className="flex items-center justify-center gap-[var(--space-oauth-row)]"
              data-component-id="CMP-R002.C006-AUTH-OAuthRow"
            >
              {SSO_PROVIDERS.map(({ value, label }) => (
                <SocialButton
                  key={value}
                  provider={value}
                  aria-label={label}
                  onClick={() => onSsoClick(value)}
                  disabled={ssoLoading !== null || submitting}
                  className={socialButtonClassName}
                  data-component-id={`CMP-R002.C006-AUTH-Sso${value.charAt(0).toUpperCase()}${value.slice(1)}`}
                >
                  {label}
                </SocialButton>
              ))}
            </div>
          </div>

          <Text
            as="p"
            className="text-center font-[family-name:var(--font-display)] text-[length:var(--text-caption-wide-size)] font-[number:var(--text-caption-wide-weight)] uppercase tracking-[var(--text-caption-wide-letter-spacing)] text-[var(--color-text-muted)]"
          >
            ¿Ya tienes cuenta?{' '}
            <Link
              href={ROUTES.auth.login()}
              className="font-[number:var(--text-title-h1-weight)] text-[var(--color-text-strong)] underline-offset-4 hover:underline"
              data-component-id="CMP-R002.C006-AUTH-LoginLink-bottom"
            >
              Inicia sesión
            </Link>
          </Text>
        </div>
      </section>
    </div>
  );
}
