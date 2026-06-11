'use client';

// figma-frame: /settings/security
// security-view.tsx — visual PURO de settings/security · cambio de contraseña
// (R24.C02 §1). Recibe SecurityViewProps; NO importa runtime de api/ (B8, solo
// type-only). Migrado 1:1 de components/settings/password-change-form.tsx al split
// view/container.
//
// Estados preservados: success (banner ShieldCheck + nº de sesiones revocadas) ·
// error (Alert con title/body por tipo) · submitting · dirty/canSubmit en el CTA ·
// medidor de fuerza bajo la nueva contraseña.
//
// PasswordField (composite) + PasswordMeter (primitive) de @/shared/ui — sin
// input/button crudos (B4/B5).

import { SettingsCard } from '@/components/settings/settings-shell';
import { ACCOUNT_DICTIONARIES } from '@/lib/i18n/dictionaries/account';
import { useDict } from '@/lib/i18n/provider';
import { Alert, Button, Label, PasswordMeter, Text } from '@/shared/ui';
import { PasswordField } from '@/shared/ui';
import { Lock, ShieldCheck } from 'lucide-react';
import type { SecurityViewProps } from './security-view-props';

// Row label + control con hint/error (PasswordField no es FormField → wrapper local).
function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={htmlFor} required>
        {label}
      </Label>
      {children}
      {hint && !error && (
        <Text as="span" size="xs" tone="muted">
          {hint}
        </Text>
      )}
      {error && (
        <Text as="span" role="alert" size="xs" weight="medium" tone="danger">
          {error}
        </Text>
      )}
    </div>
  );
}

export function SecurityView({
  values,
  errors,
  passwordStrength,
  showStrength,
  submitting,
  dirty,
  canSubmit,
  errorBanner,
  successRevoked,
  onChange,
  onSubmit,
  onDiscard,
}: SecurityViewProps) {
  const t = useDict(ACCOUNT_DICTIONARIES).security;

  return (
    <SettingsCard title={t.card_title} description={t.card_description}>
      {successRevoked != null && (
        <div
          role="status"
          aria-live="polite"
          className="mb-5 flex items-start gap-3 rounded-lg border border-[color:var(--color-success)] bg-[color-mix(in_oklch,var(--color-success)_12%,transparent)] px-4 py-3"
          data-component-id="CMP-R24.C02-PASSWORD-Success"
        >
          <ShieldCheck size={18} className="mt-0.5 text-[color:var(--color-success)]" />
          <div className="flex-1">
            <Text as="p" size="sm" weight="semibold" tone="success">
              {t.success_title}
            </Text>
            <Text as="p" size="xs" tone="muted" className="mt-0.5 leading-normal">
              {successRevoked > 0
                ? `${t.success_revoked_prefix} ${successRevoked} ${successRevoked === 1 ? t.success_revoked_one : t.success_revoked_many} ${t.success_revoked_suffix}`
                : t.success_only_session}
            </Text>
          </div>
        </div>
      )}

      {errorBanner && (
        <Alert tone="danger" title={errorBanner.title} className="mb-5">
          {errorBanner.body}
        </Alert>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
        className="flex flex-col gap-5"
        data-component-id="CMP-R24.C02-PASSWORD-ChangeForm"
        noValidate
      >
        <Field
          label={t.field_current_password}
          htmlFor="current_password"
          error={errors.current_password}
        >
          <PasswordField
            id="current_password"
            name="current_password"
            autoComplete="current-password"
            leadingIcon={<Lock size={16} />}
            invalid={!!errors.current_password}
            value={values.current_password}
            onChange={(e) => onChange('current_password', e.target.value)}
          />
        </Field>

        <Field
          label={t.field_new_password}
          htmlFor="new_password"
          hint={t.field_new_password_hint}
          error={errors.new_password}
        >
          <PasswordField
            id="new_password"
            name="new_password"
            autoComplete="new-password"
            leadingIcon={<Lock size={16} />}
            invalid={!!errors.new_password}
            value={values.new_password}
            onChange={(e) => onChange('new_password', e.target.value)}
          />
          {showStrength && (
            <div className="mt-2">
              <PasswordMeter strength={passwordStrength} />
            </div>
          )}
        </Field>

        <Field
          label={t.field_new_password_confirm}
          htmlFor="new_password_confirm"
          error={errors.new_password_confirm}
        >
          <PasswordField
            id="new_password_confirm"
            name="new_password_confirm"
            autoComplete="new-password"
            leadingIcon={<Lock size={16} />}
            invalid={!!errors.new_password_confirm}
            value={values.new_password_confirm}
            onChange={(e) => onChange('new_password_confirm', e.target.value)}
          />
        </Field>

        <div className="-mt-1 flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            eventId="settings.security.password.discard"
            disabled={!dirty || submitting}
            onClick={onDiscard}
          >
            {t.discard}
          </Button>
          <Button
            type="submit"
            eventId="settings.security.password.change"
            loading={submitting}
            disabled={!canSubmit || submitting}
          >
            {t.submit}
          </Button>
        </div>
      </form>
    </SettingsCard>
  );
}
