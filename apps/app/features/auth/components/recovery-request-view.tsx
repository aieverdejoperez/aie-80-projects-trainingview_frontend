'use client';

import { ROUTES } from '@/lib/routes/gen';
// MIGRADO A BRANDING V2 — 2026-06-01. Responsive mobile-first.
// Consume var(--*). Mismo patron que login-view + register-view.
//
// RecoveryRequestView — visual puro de /recovery (paso 1: pedir email).
// Mantiene contrato de props original (TV-548).
//
// Layout responsive (un solo CSS): mobile stack vertical, lg split-hero 50/50.
// Hero headline "Recupera tu acceso" (Figma 9405:172).

import { RECOVERY_DICTIONARIES } from '@/lib/i18n/dictionaries/recovery';
import { Link } from '@/lib/i18n/link';
import { useDict } from '@/lib/i18n/provider';

import { Alert, BrandLockup, Button, Icon, Input, Label, Text } from '@/shared/ui';

export interface RecoveryRequestViewProps {
  email: string;
  emailError?: string;
  serverError?: string;
  loading: boolean;
  /** Si true, la solicitud ya se envió: se muestra la confirmación anti-enum. */
  sent: boolean;
  onEmailChange: (value: string) => void;
  onSubmit: () => void;
}

const inputClassName = [
  'h-[var(--size-input-height)]',
  'rounded-[var(--radius-pill)]',
  'border-0',
  'bg-[var(--color-surface-muted)]',
  'text-[var(--color-text-strong)]',
  'text-[length:var(--text-input-value-size)]',
  'font-[family-name:var(--font-body)]',
  'font-[number:var(--text-input-value-weight)]',
  // pr-only: el hueco izquierdo lo aporta la variante hasIconLeft del Input (icono de sobre).
  'pr-[var(--space-input-px)] py-[var(--space-input-py)]',
  'shadow-none',
  'focus-visible:border-[var(--color-primary)]',
  'focus-visible:ring-[var(--color-primary)]',
].join(' ');

const inputErrorClassName = 'border border-[var(--color-danger)]';

const buttonPrimaryClassName = [
  'h-auto',
  'rounded-[var(--radius-pill)]',
  'bg-[var(--color-primary)]',
  'text-[var(--color-text-strong)]',
  'px-[var(--space-button-px)] py-[var(--space-button-py)]',
  'font-[family-name:var(--font-body)]',
  'font-[number:var(--text-button-label-weight)]',
  'text-[length:var(--text-button-label-size)]',
  'uppercase tracking-wide',
  'shadow-none',
  'hover:bg-[var(--color-primary)] hover:opacity-95',
  'data-[loading]:opacity-[var(--opacity-button-loading)]',
].join(' ');

const labelUppercaseClassName = [
  'font-[family-name:var(--font-display)]',
  'text-[length:var(--text-input-label-size)]',
  'font-[number:var(--text-input-label-weight)]',
  'uppercase tracking-wide',
  'text-[var(--color-text-strong)]',
].join(' ');

export function RecoveryRequestView(props: RecoveryRequestViewProps) {
  const { email, emailError, serverError, loading, sent, onEmailChange, onSubmit } = props;
  const t = useDict(RECOVERY_DICTIONARIES);

  return (
    <div
      data-page-id="PAGE-R01.C16-recovery-request"
      className="flex min-h-screen flex-col lg:grid lg:grid-cols-2"
    >
      {/* Panel izquierdo = Figma Component/Auth/HeroVisual (14642:6585): caja con icono escudo
          centrada + titular "RECUPERA / TU ACCESO." (uppercase italic). El verde de marca va en
          --color-primary-deep (legible), NO lima crudo sobre fondo claro (DESIGN.md §14). */}
      <aside
        className="relative flex flex-col gap-[var(--space-hero-stack)] bg-[var(--color-surface-inset)] px-[var(--space-mobile-x)] py-[var(--space-mobile-y)] lg:px-[var(--space-hero-x)] lg:py-[var(--space-hero-y)]"
        data-component-id="CMP-AUTH-v2-Hero"
        data-figma-node="14642:6585"
      >
        {/* Logo TrainingView arriba — presente SIEMPRE en toda pantalla de auth. */}
        <Link
          href="/"
          aria-label={t.hero.brand_aria}
          className="inline-flex w-fit rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 focus-visible:ring-offset-2"
        >
          <BrandLockup />
        </Link>

        {/* Contenido central: caja escudo + titular "RECUPERA / TU ACCESO." */}
        <div className="flex flex-1 flex-col items-center justify-center gap-[var(--space-hero-stack)]">
          <span
            className="flex size-32 items-center justify-center rounded-[24px] bg-[var(--color-surface-muted)]"
            aria-hidden="true"
          >
            <Icon name="shield" size={48} className="text-[color:var(--color-text-strong)]" />
          </span>
          <p className="text-center font-[family-name:var(--font-display)] text-[length:var(--text-display-hero-size-mobile)] font-[number:var(--text-display-hero-weight)] uppercase italic leading-[1.05] tracking-[var(--text-display-hero-letter-spacing-mobile)] lg:text-[length:var(--text-display-hero-size)] lg:tracking-[var(--text-display-hero-letter-spacing)]">
            <span className="block text-[color:var(--color-primary-deep)]">
              {t.request.hero_headline_a}
            </span>
            <span className="block text-[color:var(--color-text-strong)]">
              {t.request.hero_headline_b}
            </span>
          </p>
        </div>

        {/* Texto secundario inferior (Figma badge "ACCESO SEGURO") en token secundario. */}
        <div className="flex items-center gap-2">
          <Icon
            name="zap"
            size={16}
            className="text-[var(--color-text-faint)]"
            aria-hidden="true"
          />
          <span className="font-[family-name:var(--font-display)] text-2xs font-medium uppercase tracking-wide text-[var(--color-text-faint)]">
            {t.request.secure_access}
          </span>
        </div>
      </aside>

      <section
        className="flex flex-1 items-start justify-center bg-[var(--color-surface)] px-[var(--space-mobile-x)] py-[var(--space-mobile-y)] lg:items-center lg:p-[var(--space-hero-right)]"
        data-component-id="CMP-AUTH-v2-FormPanel"
      >
        <div
          className="flex w-full flex-col gap-[var(--space-form-stack)] lg:max-w-[var(--space-form-column-width)]"
          data-component-id="CMP-R01.C16-AUTH-RecoveryRequestCard"
        >
          {sent ? (
            <div
              className="flex flex-col gap-[var(--space-form-stack)]"
              data-component-id="CMP-R01.C16-AUTH-RecoveryRequestSent"
            >
              <header className="flex flex-col gap-[var(--space-title-gap)]">
                <h1 className="font-[family-name:var(--font-display)] text-[length:var(--text-title-h1-size)] font-[number:var(--text-title-h1-weight)] leading-[var(--text-title-h1-line-height)] text-[var(--color-text-strong)]">
                  {t.request.sent_title}
                </h1>
                <p className="font-[family-name:var(--font-body)] text-[length:var(--text-body-size)] leading-[var(--text-body-line-height)] text-[var(--color-text-muted)]">
                  {t.request.sent_body}
                </p>
              </header>

              <Text
                as="p"
                className="text-center font-[family-name:var(--font-body)] text-[length:var(--text-body-hint-size)] text-[var(--color-text-muted)]"
              >
                <Link
                  href={ROUTES.auth.login()}
                  className="font-semibold text-[var(--color-text-strong)] underline-offset-4 hover:underline"
                >
                  {t.request.back_to_login}
                </Link>
              </Text>
            </div>
          ) : (
            <>
              <header className="flex flex-col gap-[var(--space-title-gap)]">
                <h1 className="font-[family-name:var(--font-display)] text-[length:var(--text-title-h1-size)] font-[number:var(--text-title-h1-weight)] leading-[var(--text-title-h1-line-height)] text-[var(--color-text-strong)]">
                  {t.request.title}
                </h1>
                <p className="font-[family-name:var(--font-body)] text-[length:var(--text-body-size)] leading-[var(--text-body-line-height)] text-[var(--color-text-muted)]">
                  {t.request.subtitle}
                </p>
              </header>

              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  onSubmit();
                }}
                className="flex flex-col gap-[var(--space-form-stack)]"
                noValidate
                aria-busy={loading || undefined}
              >
                {serverError && (
                  <Alert tone="danger" title={t.request.server_error_title}>
                    {serverError}
                  </Alert>
                )}

                <div className="flex flex-col gap-[var(--space-input-stack)]">
                  <Label htmlFor="recovery-email" className={labelUppercaseClassName}>
                    {t.request.email_label}
                  </Label>
                  <Input
                    id="recovery-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    iconLeft={<Icon name="mail" size={17} />}
                    value={email}
                    onChange={(event) => onEmailChange(event.target.value)}
                    invalid={Boolean(emailError)}
                    className={`${inputClassName} ${emailError ? inputErrorClassName : ''}`.trim()}
                    aria-describedby={emailError ? 'recovery-email-error' : 'recovery-email-hint'}
                  />
                  {emailError ? (
                    <span
                      id="recovery-email-error"
                      role="alert"
                      className="font-[family-name:var(--font-body)] text-[length:var(--text-input-helper-error-size)] text-[var(--color-danger-strong)]"
                    >
                      {emailError}
                    </span>
                  ) : (
                    <span
                      id="recovery-email-hint"
                      className="font-[family-name:var(--font-body)] text-[length:var(--text-input-helper-error-size)] text-[var(--color-text-muted)]"
                    >
                      {t.request.email_hint}
                    </span>
                  )}
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  fullWidth
                  eventId="auth.password.recovery"
                  loading={loading}
                  className={buttonPrimaryClassName}
                >
                  {t.request.submit}
                </Button>

                {/* Caja anti-enum (Figma C001, 14020:6231): escudo + aviso de seguridad sobre
                    fondo lima-soft. Icono en onyx por doctrina (DESIGN.md §13: icono sobre
                    primary-soft = --color-text-strong, no verde). */}
                <div className="flex items-start gap-3 rounded-[var(--radius-lg)] border-[1.5px] border-[var(--color-primary)] bg-[var(--color-primary-soft)] px-4 py-3.5">
                  <Icon
                    name="shield"
                    size={18}
                    className="mt-px shrink-0 text-[color:var(--color-text-strong)]"
                  />
                  <div className="flex flex-col gap-px">
                    <p className="font-[family-name:var(--font-body)] text-[length:var(--text-body-hint-size)] font-semibold text-[var(--color-text-strong)]">
                      {t.request.security_title}
                    </p>
                    <p className="font-[family-name:var(--font-body)] text-[length:var(--text-body-hint-size)] text-[var(--color-text-muted)]">
                      {t.request.security_body}
                    </p>
                  </div>
                </div>

                <Text
                  as="p"
                  className="text-center font-[family-name:var(--font-body)] text-[length:var(--text-body-hint-size)] text-[var(--color-text-muted)]"
                >
                  <Link
                    href={ROUTES.auth.login()}
                    className="font-semibold text-[var(--color-text-strong)] underline-offset-4 hover:underline"
                  >
                    {t.request.back_to_login}
                  </Link>
                </Text>
              </form>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
