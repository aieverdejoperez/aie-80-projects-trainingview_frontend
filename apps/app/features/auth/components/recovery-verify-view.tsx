'use client';

// RecoveryVerifyView — visual puro del flujo de recuperación vía token en la URL
// (magic-link). Tres fases: validating (spinner), invalid (link caducado/inválido
// + CTA para pedir otro), valid (form de nueva contraseña).
//
// View = presentación pura (props in / eventos out). NO importa de api/ (guard B8).
// Mismo lenguaje visual que recovery-confirm-view (split-hero responsive, solo tokens).

import { RECOVERY_DICTIONARIES } from '@/lib/i18n/dictionaries/recovery';
import { Link } from '@/lib/i18n/link';
import { useDict } from '@/lib/i18n/provider';

import { Alert, BrandLockup, Button, Icon, Input, Label, Spinner, Text } from '@/shared/ui';

import { PasswordStrengthMeter } from './password-strength';
import type { RecoveryVerifyViewProps } from './recovery-verify-view-props';

const inputClassName = [
  'h-[var(--size-input-height)]',
  'rounded-[var(--radius-pill)]',
  'border-0',
  'bg-[var(--color-surface-muted)]',
  'text-[var(--color-text-strong)]',
  'text-[length:var(--text-input-value-size)]',
  'font-[family-name:var(--font-body)]',
  'font-[number:var(--text-input-value-weight)]',
  'px-[var(--space-input-px)] py-[var(--space-input-py)]',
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

const inlineErrorClassName =
  'font-[family-name:var(--font-body)] text-[length:var(--text-input-helper-error-size)] text-[var(--color-danger-strong)]';

const inlineHintClassName =
  'font-[family-name:var(--font-body)] text-[length:var(--text-input-helper-error-size)] text-[var(--color-text-muted)]';

export function RecoveryVerifyView(props: RecoveryVerifyViewProps) {
  const {
    phase,
    newPassword,
    newPasswordConfirm,
    newPasswordError,
    newPasswordConfirmError,
    serverError,
    loading,
    requestNewLinkHref,
    onNewPasswordChange,
    onNewPasswordConfirmChange,
    onSubmit,
  } = props;
  const t = useDict(RECOVERY_DICTIONARIES);

  return (
    <div
      data-page-id="PAGE-R01.C18-recovery-verify"
      className="flex min-h-screen flex-col lg:grid lg:h-screen lg:grid-cols-2"
    >
      <aside
        className="relative flex flex-col gap-[var(--space-hero-stack)] bg-[var(--color-surface-inset)] px-[var(--space-mobile-x)] py-[var(--space-mobile-y)] lg:px-[var(--space-hero-x)] lg:py-[var(--space-hero-y)]"
        data-component-id="CMP-AUTH-v2-Hero"
        data-figma-node="14642:6585"
      >
        {/* Logo TrainingView arriba — presente SIEMPRE en toda pantalla de auth
            (también en móvil, igual que login). */}
        <Link
          href="/"
          aria-label={t.hero.brand_aria}
          className="relative z-10 inline-flex w-fit rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 focus-visible:ring-offset-2"
        >
          <BrandLockup />
        </Link>

        {/* Contenido central: caja escudo + titular "NUEVA / CONTRASEÑA." — SOLO desktop.
            En móvil se deja únicamente el logo (el hero recarga demasiado), igual que login. */}
        <div className="relative z-10 hidden flex-1 flex-col items-center justify-center gap-[var(--space-hero-stack)] lg:flex">
          <span
            className="flex size-32 items-center justify-center rounded-[24px] bg-[var(--color-surface-muted)]"
            aria-hidden="true"
          >
            <Icon name="shield" size={48} className="text-[color:var(--color-text-strong)]" />
          </span>
          <p className="text-center font-[family-name:var(--font-display)] text-[length:var(--text-display-hero-size-mobile)] font-[number:var(--text-display-hero-weight)] uppercase italic leading-[1.05] tracking-[var(--text-display-hero-letter-spacing-mobile)] lg:text-[length:var(--text-display-hero-size)] lg:tracking-[var(--text-display-hero-letter-spacing)]">
            <span className="block text-[color:var(--color-primary-deep)]">
              {t.verify.hero_headline_a}
            </span>
            <span className="block text-[color:var(--color-text-strong)]">
              {t.verify.hero_headline_b}
            </span>
          </p>
        </div>

        {/* Texto secundario inferior "ACCESO SEGURO" en token secundario — SOLO desktop. */}
        <div className="relative z-10 hidden items-center gap-2 lg:flex">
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
        className="flex flex-1 items-start justify-center bg-[var(--color-surface)] px-[var(--space-mobile-x)] py-[var(--space-mobile-y)] lg:items-center lg:h-screen lg:overflow-y-auto lg:px-[var(--space-hero-right)] lg:py-[var(--space-hero-y)]"
        data-component-id="CMP-AUTH-v2-FormPanel"
      >
        <div
          className="flex w-full flex-col gap-[var(--space-form-stack)] lg:max-w-[var(--space-form-column-width)]"
          data-component-id="CMP-R01.C18-AUTH-RecoveryVerifyCard"
        >
          {phase === 'validating' && (
            <div
              aria-live="polite"
              className="flex flex-col items-center gap-[var(--space-title-gap)] py-[var(--space-hero-stack)] text-center"
            >
              <Spinner />
              <Text
                as="p"
                className="font-[family-name:var(--font-body)] text-[length:var(--text-body-size)] text-[var(--color-text-muted)]"
              >
                {t.verify.validating}
              </Text>
            </div>
          )}

          {phase === 'invalid' && (
            <div className="flex flex-col gap-[var(--space-form-stack)]">
              <header className="flex flex-col gap-[var(--space-title-gap)]">
                <h1 className="font-[family-name:var(--font-display)] text-[length:var(--text-title-h1-size)] font-[number:var(--text-title-h1-weight)] leading-[var(--text-title-h1-line-height)] text-[var(--color-text-strong)]">
                  {t.verify.invalid_title}
                </h1>
              </header>
              <Alert tone="danger" title={t.verify.invalid_title}>
                {t.verify.invalid_body}
              </Alert>
              <Link
                href={requestNewLinkHref}
                data-component-id="CMP-R01.C18-AUTH-RequestNewLink"
                className={`inline-flex items-center justify-center text-center ${buttonPrimaryClassName}`}
              >
                {t.verify.invalid_cta}
              </Link>
            </div>
          )}

          {phase === 'valid' && (
            <>
              <header className="flex flex-col gap-[var(--space-title-gap)]">
                <h1 className="font-[family-name:var(--font-display)] text-[length:var(--text-title-h1-size)] font-[number:var(--text-title-h1-weight)] leading-[var(--text-title-h1-line-height)] text-[var(--color-text-strong)]">
                  {t.verify.title}
                </h1>
                <p className="font-[family-name:var(--font-body)] text-[length:var(--text-body-size)] leading-[var(--text-body-line-height)] text-[var(--color-text-muted)]">
                  {t.verify.subtitle}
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
                  <Alert tone="danger" title={serverError.title}>
                    {serverError.body}
                  </Alert>
                )}

                {/* NEW PASSWORD */}
                <div className="flex flex-col gap-[var(--space-input-stack)]">
                  <Label htmlFor="recovery-verify-new" className={labelUppercaseClassName}>
                    {t.verify.new_label}
                  </Label>
                  <Input
                    id="recovery-verify-new"
                    name="new_password"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={newPassword}
                    onChange={(event) => onNewPasswordChange(event.target.value)}
                    invalid={Boolean(newPasswordError)}
                    className={`${inputClassName} ${newPasswordError ? inputErrorClassName : ''}`.trim()}
                    aria-describedby={
                      newPasswordError ? 'recovery-verify-new-error' : 'recovery-verify-new-hint'
                    }
                  />
                  <PasswordStrengthMeter password={newPassword} labels={t.verify.strength} />
                  {newPasswordError ? (
                    <span
                      id="recovery-verify-new-error"
                      role="alert"
                      className={inlineErrorClassName}
                    >
                      {newPasswordError}
                    </span>
                  ) : (
                    <span id="recovery-verify-new-hint" className={inlineHintClassName}>
                      {t.verify.criteria}
                    </span>
                  )}
                </div>

                {/* NEW PASSWORD CONFIRM */}
                <div className="flex flex-col gap-[var(--space-input-stack)]">
                  <Label htmlFor="recovery-verify-confirm" className={labelUppercaseClassName}>
                    {t.verify.confirm_label}
                  </Label>
                  <Input
                    id="recovery-verify-confirm"
                    name="new_password_confirm"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={newPasswordConfirm}
                    onChange={(event) => onNewPasswordConfirmChange(event.target.value)}
                    invalid={Boolean(newPasswordConfirmError)}
                    className={`${inputClassName} ${newPasswordConfirmError ? inputErrorClassName : ''}`.trim()}
                    aria-describedby={
                      newPasswordConfirmError ? 'recovery-verify-confirm-error' : undefined
                    }
                  />
                  {newPasswordConfirmError && (
                    <span
                      id="recovery-verify-confirm-error"
                      role="alert"
                      className={inlineErrorClassName}
                    >
                      {newPasswordConfirmError}
                    </span>
                  )}
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  fullWidth
                  eventId="auth.password.reset_token"
                  loading={loading}
                  className={buttonPrimaryClassName}
                >
                  {t.verify.submit}
                </Button>

                <Text
                  as="p"
                  className="text-center font-[family-name:var(--font-body)] text-[length:var(--text-body-hint-size)] text-[var(--color-text-muted)]"
                >
                  <Link
                    href={requestNewLinkHref}
                    className="font-semibold text-[var(--color-text-strong)] underline-offset-4 hover:underline"
                  >
                    {t.verify.back}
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
