'use client';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { ME_PROFILE_QUERY_KEY, useMeProfileQuery } from '@/features/account/api/queries';
import { useAuthMeQuery } from '@/features/auth/api/queries';
import { updateProfileRequest } from '@/features/user-profile/api/contracts';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { AvatarUpload } from './avatar-upload';
import { SettingsCard, SettingsSectionHeader } from './settings-shell';

// CMP-R047-PROF-ProfileForm — formulario prototipo completo.
// Estados: clean (Save disabled) · dirty · loading · success · error.
// Regla: sólo se persiste lo que hoy soporta backend; el resto queda visible
// como pendiente de integración para no perder diseño ni intención funcional.

const FormSchema = z.object({
  first_name: z.string().trim().max(40),
  last_name: z.string().trim().max(40),
  birthdate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  phone: z.string().trim().max(24).optional().nullable(),
  handle: z
    .string()
    .regex(/^[a-z0-9_-]{3,30}$/)
    .or(z.literal(''))
    .optional()
    .nullable(),
  bio: z.string().max(500).or(z.literal('')).optional().nullable(),
  city: z.string().trim().max(80).or(z.literal('')).optional().nullable(),
  country: z.string().length(2).or(z.literal('')).optional().nullable(),
  timezone: z.string(),
  locale: z.string().min(2).max(8).or(z.literal('')).optional().nullable(),
  avatar_url: z.string().url().nullable().or(z.literal('')),
});
type FormValues = z.infer<typeof FormSchema>;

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

const UNSUPPORTED_FIELD_NOTE = 'Pendiente de integración con backend';

export function ProfileForm() {
  const queryClient = useQueryClient();
  const { data: authUser } = useAuthMeQuery();
  const { data: profile, isLoading, isError } = useMeProfileQuery();
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      first_name: '',
      last_name: '',
      birthdate: '',
      phone: '',
      handle: '',
      bio: '',
      city: '',
      country: '',
      timezone: 'Europe/Madrid',
      locale: 'es',
      avatar_url: null,
    },
  });

  useEffect(() => {
    if (!profile) return;
    reset({
      first_name: profile.first_name,
      last_name: profile.last_name,
      birthdate: profile.date_of_birth ?? '',
      phone: profile.phone ?? '',
      handle: profile.handle ?? '',
      bio: profile.bio ?? '',
      city: profile.city ?? '',
      country: profile.country ?? '',
      timezone: profile.timezone,
      locale: profile.locale ?? 'es',
      avatar_url: profile.avatar_url,
    });
  }, [profile, reset]);

  async function onSubmit(values: FormValues) {
    if (!profile) return;
    setSaving(true);
    setError(null);
    try {
      await updateProfileRequest({
        first_name: values.first_name,
        last_name: values.last_name,
        birthdate: values.birthdate,
        phone: values.phone?.trim() ? values.phone.trim() : null,
        avatar_url:
          typeof values.avatar_url === 'string' && values.avatar_url !== ''
            ? values.avatar_url
            : null,
        time_zone: values.timezone,
      });
      await queryClient.invalidateQueries({ queryKey: ME_PROFILE_QUERY_KEY });
      reset({
        first_name: values.first_name,
        last_name: values.last_name,
        birthdate: values.birthdate,
        phone: values.phone ?? '',
        handle: values.handle ?? '',
        bio: values.bio ?? '',
        city: values.city ?? '',
        country: values.country ?? '',
        timezone: values.timezone,
        locale: values.locale ?? 'es',
        avatar_url: values.avatar_url,
      });
      setSavedAt(Date.now());
      setTimeout(() => setSavedAt(null), 2500);
    } catch {
      setError('No hemos podido guardar los cambios. Inténtalo de nuevo.');
    } finally {
      setSaving(false);
    }
  }

  async function discardChanges() {
    if (!profile) return;
    reset({
      first_name: profile.first_name,
      last_name: profile.last_name,
      birthdate: profile.date_of_birth ?? '',
      phone: profile.phone ?? '',
      handle: profile.handle ?? '',
      bio: profile.bio ?? '',
      city: profile.city ?? '',
      country: profile.country ?? '',
      timezone: profile.timezone,
      locale: profile.locale ?? 'es',
      avatar_url: profile.avatar_url,
    });
  }

  if (isLoading) {
    return <p className="text-[13px] text-[color:var(--color-text-muted)]">Cargando perfil...</p>;
  }
  if (isError || !profile) {
    return (
      <Alert tone="danger" title="No hemos podido cargar tu perfil">
        Recarga la página para volver a intentarlo.
      </Alert>
    );
  }

  const initials =
    (profile.first_name?.[0] ?? '') + (profile.last_name?.[0] ?? '') ||
    (profile.email[0]?.toUpperCase() ?? '?');
  const accessUsername =
    authUser?.username?.trim() || authUser?.display_name?.trim() || profile.handle || 'Usuario';

  return (
    <div data-page-id="PAGE-R047-profile" data-figma-frame="R24.C01">
      <SettingsSectionHeader
        title="Perfil"
        description="Cómo te ven los demás en TrainingView. Datos básicos de tu cuenta."
        frameId="R24.C01"
        actions={
          <>
            {savedAt && (
              <span
                role="status"
                className="rounded-full bg-[rgb(220,252,231)] px-3 py-1 text-[12px] font-semibold text-[var(--color-success)]"
              >
                ✓ Guardado
              </span>
            )}
            <Button
              type="button"
              variant="ghost"
              disabled={!isDirty || saving}
              onClick={discardChanges}
            >
              Descartar
            </Button>
            <Button type="submit" form="profile-form" disabled={!isDirty || saving}>
              {saving ? 'Guardando...' : 'Guardar cambios'}
            </Button>
          </>
        }
      />

      {error && (
        <Alert tone="danger" title="Error" className="mb-5">
          {error}
        </Alert>
      )}

      <form
        id="profile-form"
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col"
        noValidate
      >
        <SettingsCard title="Foto e identidad">
          <AvatarUpload
            value={profile.avatar_url}
            fallbackInitials={initials.toUpperCase().slice(0, 2)}
            onChange={(url) => setValue('avatar_url', url, { shouldDirty: true })}
          />
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <FormField
              label="Nombre"
              htmlFor="first_name"
              required={false}
              error={errors.first_name?.message}
            >
              <Input id="first_name" autoComplete="given-name" {...register('first_name')} />
            </FormField>
            <FormField
              label="Apellidos"
              htmlFor="last_name"
              required={false}
              error={errors.last_name?.message}
            >
              <Input id="last_name" autoComplete="family-name" {...register('last_name')} />
            </FormField>
            <FormField
              label="Fecha de nacimiento"
              htmlFor="birthdate"
              error={errors.birthdate?.message}
            >
              <Input id="birthdate" type="date" autoComplete="bday" {...register('birthdate')} />
            </FormField>
            <FormField label="Teléfono" htmlFor="phone" error={errors.phone?.message}>
              <Input id="phone" type="tel" autoComplete="tel" {...register('phone')} />
            </FormField>
          </div>
        </SettingsCard>

        <SettingsCard
          title="Perfil público"
          description="Estos campos forman parte del prototipo y todavía no se persisten en backend."
        >
          <div className="grid gap-4 md:grid-cols-2">
            <FormField label="Handle público" htmlFor="handle" hint={UNSUPPORTED_FIELD_NOTE}>
              <Input id="handle" {...register('handle')} disabled className="opacity-90" />
            </FormField>

            <FormField label="Idioma" htmlFor="locale" hint={UNSUPPORTED_FIELD_NOTE}>
              <select
                id="locale"
                {...register('locale')}
                disabled
                className="h-11 w-full rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[14px] opacity-90 outline-none transition focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]"
              >
                {LOCALES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.name}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          <FormField label="Bio" htmlFor="bio" hint={UNSUPPORTED_FIELD_NOTE}>
            <textarea
              id="bio"
              rows={4}
              maxLength={500}
              {...register('bio')}
              disabled
              className="min-h-[96px] w-full resize-y rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3.5 py-2.5 text-[14px] opacity-90 outline-none transition focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]"
            />
          </FormField>

          <div className="grid gap-4 md:grid-cols-2">
            <FormField label="Ciudad" htmlFor="city" hint={UNSUPPORTED_FIELD_NOTE}>
              <Input id="city" {...register('city')} disabled className="opacity-90" />
            </FormField>
            <FormField label="País" htmlFor="country" hint={UNSUPPORTED_FIELD_NOTE}>
              <select
                id="country"
                {...register('country')}
                disabled
                className="h-11 w-full rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[14px] opacity-90 outline-none transition focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]"
              >
                {COUNTRIES.map((c) => (
                  <option key={c.code || 'none'} value={c.code}>
                    {c.name}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
        </SettingsCard>

        <SettingsCard title="Cuenta">
          <FormField
            label="Email de acceso"
            htmlFor="email"
            hint="No se puede modificar desde aquí."
          >
            <Input
              id="email"
              type="email"
              value={authUser?.email?.trim() || profile.email}
              readOnly
              disabled
              className="opacity-90"
            />
          </FormField>
          <FormField
            label="Nombre de usuario"
            htmlFor="username"
            hint="Identificador de acceso. No editable."
          >
            <Input
              id="username"
              type="text"
              value={accessUsername}
              readOnly
              disabled
              className="opacity-90"
            />
          </FormField>
        </SettingsCard>

        <SettingsCard
          title="Localización"
          description="Ajuste de hora local para el entrenamiento y la app."
        >
          <FormField label="Zona horaria" htmlFor="timezone" error={errors.timezone?.message}>
            <select
              id="timezone"
              {...register('timezone')}
              className="h-11 w-full rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[14px] outline-none transition focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]"
            >
              {TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
          </FormField>
        </SettingsCard>
      </form>
    </div>
  );
}
