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
import { Alert, Input, Label, Text } from '@/shared/ui';
import { Button } from '@/shared/ui';
import { AvatarUpload } from './avatar-upload';
import type { ProfileViewProps } from './profile-view-props';

const UNSUPPORTED_FIELD_NOTE = 'Pendiente de integración con backend';

const SELECT_CLASS =
  'h-11 w-full rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-base outline-none transition focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]';

const COUNTRIES: ReadonlyArray<{ code: string; name: string }> = [
  { code: '', name: 'Sin especificar' },
  { code: 'ES', name: 'España' },
  { code: 'PT', name: 'Portugal' },
  { code: 'FR', name: 'Francia' },
  { code: 'IT', name: 'Italia' },
  { code: 'DE', name: 'Alemania' },
  { code: 'GB', name: 'Reino Unido' },
  { code: 'US', name: 'Estados Unidos' },
  { code: 'CH', name: 'Suiza' },
];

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

const LOCALES = [
  { code: 'es', name: 'Español' },
  { code: 'en', name: 'English' },
  { code: 'pt', name: 'Português' },
  { code: 'fr', name: 'Français' },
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
  if (loading) {
    return (
      <Text size="sm" tone="muted">
        Cargando perfil...
      </Text>
    );
  }
  if (error) {
    return (
      <Alert tone="danger" title="No hemos podido cargar tu perfil">
        Recarga la página para volver a intentarlo.
      </Alert>
    );
  }

  return (
    <div data-page-id="PAGE-R047-profile" data-figma-frame="R24.C01">
      <SettingsSectionHeader
        title="Perfil"
        description="Cómo te ven los demás en TrainingView. Datos básicos de tu cuenta."
        frameId="R24.C01"
        actions={
          <>
            {saved && (
              <span
                role="status"
                className="rounded-full bg-[color-mix(in_oklch,var(--color-success)_15%,transparent)] px-3 py-1 text-xs font-semibold text-[color:var(--color-success)]"
              >
                ✓ Guardado
              </span>
            )}
            <Button
              type="button"
              variant="ghost"
              eventId="settings.profile.discard"
              disabled={!dirty || saving}
              onClick={onDiscard}
            >
              Descartar
            </Button>
            <Button
              type="submit"
              form="profile-form"
              eventId="settings.profile.save"
              loading={saving}
              disabled={!dirty || saving}
            >
              Guardar cambios
            </Button>
          </>
        }
      />

      {saveError && (
        <Alert tone="danger" title="Error" className="mb-5">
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
        <SettingsCard title="Foto e identidad">
          <AvatarUpload
            value={values.avatar_url}
            fallbackInitials={avatarInitials}
            onChange={(url) => onChange('avatar_url', url)}
          />
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <Field label="Nombre" htmlFor="first_name" error={errors.first_name}>
              <Input
                id="first_name"
                name="first_name"
                autoComplete="given-name"
                value={values.first_name}
                invalid={!!errors.first_name}
                onChange={(e) => onChange('first_name', e.target.value)}
              />
            </Field>
            <Field label="Apellidos" htmlFor="last_name" error={errors.last_name}>
              <Input
                id="last_name"
                name="last_name"
                autoComplete="family-name"
                value={values.last_name}
                invalid={!!errors.last_name}
                onChange={(e) => onChange('last_name', e.target.value)}
              />
            </Field>
            <Field label="Fecha de nacimiento" htmlFor="birthdate" error={errors.birthdate}>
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
            <Field label="Teléfono" htmlFor="phone" error={errors.phone}>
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

        <SettingsCard
          title="Perfil público"
          description="Estos campos forman parte del prototipo y todavía no se persisten en backend."
        >
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Handle público" htmlFor="handle" hint={UNSUPPORTED_FIELD_NOTE}>
              <Input
                id="handle"
                name="handle"
                value={values.handle}
                disabled
                className="opacity-90"
                onChange={(e) => onChange('handle', e.target.value)}
              />
            </Field>

            <Field label="Idioma" htmlFor="locale" hint={UNSUPPORTED_FIELD_NOTE}>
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

          <Field label="Bio" htmlFor="bio" hint={UNSUPPORTED_FIELD_NOTE}>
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
            <Field label="Ciudad" htmlFor="city" hint={UNSUPPORTED_FIELD_NOTE}>
              <Input
                id="city"
                name="city"
                value={values.city}
                disabled
                className="opacity-90"
                onChange={(e) => onChange('city', e.target.value)}
              />
            </Field>
            <Field label="País" htmlFor="country" hint={UNSUPPORTED_FIELD_NOTE}>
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

        <SettingsCard title="Cuenta">
          <Field label="Email de acceso" htmlFor="email" hint="No se puede modificar desde aquí.">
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
            <Field
              label="Nombre de usuario"
              htmlFor="username"
              hint="Identificador de acceso. No editable."
            >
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
          title="Localización"
          description="Ajuste de hora local para el entrenamiento y la app."
        >
          <Field label="Zona horaria" htmlFor="timezone" error={errors.timezone}>
            <select
              id="timezone"
              className={SELECT_CLASS}
              value={values.timezone}
              onChange={(e) => onChange('timezone', e.target.value)}
            >
              {TIMEZONES.map((tz) => (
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
