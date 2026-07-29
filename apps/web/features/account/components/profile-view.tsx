'use client';

// figma-frame: /settings/profile
// profile-view.tsx — visual PURO de settings/profile (R047 / R24.C01). Recibe
// ProfileViewProps; NO importa runtime de api/ (B8, solo type-only). Migrado 1:1 de
// components/settings/profile-form.tsx al split view/container.
//
// Estados preservados del legacy: clean (Guardar disabled) · dirty · saving ·
// success (pill "Guardado") · error (banner). Campos del prototipo aún no
// persistidos en backend van visibles + disabled con hint "Pendiente de integración".
//
// Selects + textarea usan elementos nativos estilados con tokens (B4/B5 solo
// bloquean button/input raw, no select/textarea). Inputs vía Input primitive.

import { SettingsCard, SettingsSectionHeader } from '@/components/settings/settings-shell';
import { ACCOUNT_DICTIONARIES } from '@/lib/i18n/dictionaries/account';
import { useDict } from '@/lib/i18n/provider';
import { Alert, Input, Label, Text } from '@/shared/ui';
import { Button } from '@/shared/ui';
import { AvatarUpload } from './avatar-upload';
import type { ProfileViewProps } from './profile-view-props';

const SELECT_CLASS =
  'h-11 w-full rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-base outline-none transition focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]';

const TIMEZONES = [
  'Europe/Madrid',
  'Europe/Lisbon',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Europe/Zurich',
  'America/New_York',
  'America/Los_Angeles',
];

// Row genérica label + control (para selects/textarea/inputs read-only) con hint/error.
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
      <Label htmlFor={htmlFor}>{label}</Label>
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

export function ProfileView({
  values,
  errors,
  missingFields,
  avatarInitials,
  accountEmail,
  accountUsername,
  loading,
  error,
  saving,
  dirty,
  saveError,
  saved,
  onChange,
  onSubmit,
  onDiscard,
}: ProfileViewProps) {
  const t = useDict(ACCOUNT_DICTIONARIES).profile;

  const COUNTRIES: ReadonlyArray<{ code: string; name: string }> = [
    { code: '', name: t.country_none },
    { code: 'ES', name: t.country_es },
    { code: 'PT', name: t.country_pt },
    { code: 'FR', name: t.country_fr },
    { code: 'IT', name: t.country_it },
    { code: 'DE', name: t.country_de },
    { code: 'GB', name: t.country_gb },
    { code: 'US', name: t.country_us },
    { code: 'CH', name: t.country_ch },
  ];

  const LOCALES = [
    { code: 'es', name: t.locale_es },
    { code: 'en', name: t.locale_en },
    { code: 'pt', name: t.locale_pt },
    { code: 'fr', name: t.locale_fr },
  ];

  const MISSING_FIELD_LABEL: Record<(typeof missingFields)[number], string> = {
    first_name: t.field_first_name,
    last_name: t.field_last_name,
    birthdate: t.field_birthdate,
    timezone: t.field_timezone,
  };

  // El select nativo cae en su primera opción cuando el valor no está en la lista, y
  // el usuario acabaría guardando una zona que nunca eligió. Si el perfil trae una
  // zona fuera del catálogo, se añade tal cual.
  const timezoneOptions =
    values.timezone && !TIMEZONES.includes(values.timezone)
      ? [values.timezone, ...TIMEZONES]
      : TIMEZONES;

  if (loading) {
    return (
      <Text size="sm" tone="muted">
        {t.loading}
      </Text>
    );
  }
  if (error) {
    return (
      <Alert tone="danger" title={t.load_error_title}>
        {t.load_error_body}
      </Alert>
    );
  }

  return (
    <div data-page-id="PAGE-R047-profile" data-figma-frame="R24.C01">
      <SettingsSectionHeader
        title={t.section_title}
        description={t.section_description}
        frameId="R24.C01"
        actions={
          <>
            {saved && (
              <span
                role="status"
                className="rounded-full bg-[color-mix(in_oklch,var(--color-success)_15%,transparent)] px-3 py-1 text-xs font-semibold text-[color:var(--color-success)]"
              >
                {t.saved}
              </span>
            )}
            <Button
              type="button"
              variant="ghost"
              eventId="settings.profile.discard"
              disabled={!dirty || saving}
              onClick={onDiscard}
            >
              {t.discard}
            </Button>
            <Button
              type="submit"
              form="profile-form"
              eventId="settings.profile.save"
              loading={saving}
              disabled={!dirty || saving}
            >
              {t.save}
            </Button>
          </>
        }
      />

      {missingFields.length > 0 && (
        <Alert tone="warn" title={t.incomplete_title} className="mb-5">
          {t.incomplete_body}{' '}
          <strong>{missingFields.map((field) => MISSING_FIELD_LABEL[field]).join(', ')}</strong>.
        </Alert>
      )}

      {saveError && (
        <Alert tone="danger" title={t.save_error_title} className="mb-5">
          {saveError}
        </Alert>
      )}

      <form
        id="profile-form"
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
        className="flex flex-col"
        noValidate
      >
        <SettingsCard title={t.card_identity_title}>
          <AvatarUpload
            value={values.avatar_url}
            fallbackInitials={avatarInitials}
            onChange={(url) => onChange('avatar_url', url)}
          />
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <Field label={t.field_first_name} htmlFor="first_name" error={errors.first_name}>
              <Input
                id="first_name"
                name="first_name"
                autoComplete="given-name"
                value={values.first_name}
                invalid={!!errors.first_name}
                onChange={(e) => onChange('first_name', e.target.value)}
              />
            </Field>
            <Field label={t.field_last_name} htmlFor="last_name" error={errors.last_name}>
              <Input
                id="last_name"
                name="last_name"
                autoComplete="family-name"
                value={values.last_name}
                invalid={!!errors.last_name}
                onChange={(e) => onChange('last_name', e.target.value)}
              />
            </Field>
            <Field label={t.field_birthdate} htmlFor="birthdate" error={errors.birthdate}>
              <Input
                id="birthdate"
                name="birthdate"
                type="date"
                autoComplete="bday"
                value={values.birthdate}
                invalid={!!errors.birthdate}
                onChange={(e) => onChange('birthdate', e.target.value)}
              />
            </Field>
            <Field label={t.field_phone} htmlFor="phone" error={errors.phone}>
              <Input
                id="phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                value={values.phone}
                invalid={!!errors.phone}
                onChange={(e) => onChange('phone', e.target.value)}
              />
            </Field>
          </div>
        </SettingsCard>

        <SettingsCard title={t.card_public_title} description={t.card_public_description}>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label={t.field_handle} htmlFor="handle" hint={t.unsupported_field_note}>
              <Input
                id="handle"
                name="handle"
                value={values.handle}
                disabled
                className="opacity-90"
                onChange={(e) => onChange('handle', e.target.value)}
              />
            </Field>

            <Field label={t.field_locale} htmlFor="locale" hint={t.unsupported_field_note}>
              <select
                id="locale"
                className={`${SELECT_CLASS} opacity-90`}
                value={values.locale}
                disabled
                onChange={(e) => onChange('locale', e.target.value)}
              >
                {LOCALES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <Field label={t.field_bio} htmlFor="bio" hint={t.unsupported_field_note}>
            <textarea
              id="bio"
              rows={4}
              maxLength={500}
              value={values.bio}
              disabled
              className="min-h-[96px] w-full resize-y rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3.5 py-2.5 text-base opacity-90 outline-none transition focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]"
              onChange={(e) => onChange('bio', e.target.value)}
            />
          </Field>

          <div className="grid gap-4 md:grid-cols-2">
            <Field label={t.field_city} htmlFor="city" hint={t.unsupported_field_note}>
              <Input
                id="city"
                name="city"
                value={values.city}
                disabled
                className="opacity-90"
                onChange={(e) => onChange('city', e.target.value)}
              />
            </Field>
            <Field label={t.field_country} htmlFor="country" hint={t.unsupported_field_note}>
              <select
                id="country"
                className={`${SELECT_CLASS} opacity-90`}
                value={values.country}
                disabled
                onChange={(e) => onChange('country', e.target.value)}
              >
                {COUNTRIES.map((c) => (
                  <option key={c.code || 'none'} value={c.code}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </SettingsCard>

        <SettingsCard title={t.card_account_title}>
          <Field label={t.field_email} htmlFor="email" hint={t.field_email_hint}>
            <Input
              id="email"
              name="email"
              type="email"
              value={accountEmail}
              readOnly
              disabled
              className="opacity-90"
            />
          </Field>
          <div className="mt-4">
            <Field label={t.field_username} htmlFor="username" hint={t.field_username_hint}>
              <Input
                id="username"
                name="username"
                type="text"
                value={accountUsername}
                readOnly
                disabled
                className="opacity-90"
              />
            </Field>
          </div>
        </SettingsCard>

        <SettingsCard
          title={t.card_localization_title}
          description={t.card_localization_description}
        >
          <Field label={t.field_timezone} htmlFor="timezone" error={errors.timezone}>
            <select
              id="timezone"
              className={SELECT_CLASS}
              value={values.timezone}
              onChange={(e) => onChange('timezone', e.target.value)}
            >
              {timezoneOptions.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
          </Field>
        </SettingsCard>
      </form>
    </div>
  );
}
