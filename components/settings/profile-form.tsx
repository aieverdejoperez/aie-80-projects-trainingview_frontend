'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Check, Mail, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import {
  checkHandleAvailability,
  getUserProfile,
  updateUserProfile,
  type UserProfile,
} from '@/lib/api/contracts/account.contract';
import { resendVerificationRequest as resendVerify } from '@/lib/api/contracts/auth.contract';
import { cn } from '@/lib/utils/cn';
import { AvatarUpload } from './avatar-upload';
import { SettingsCard, SettingsSectionHeader } from './settings-shell';

// CMP-R047-PROF-ProfileForm — R24.C01 spec UIUX completo.
// Estados: clean (Save disabled) · dirty · loading · success · error · email-not-verified (banner).
// Reglas: handle valida onBlur (debounced) · email read-only si oauth_provider !== null.
// Compromiso Pedro+Martí Daily 2026-05-05 (§2.23) → entregable 2026-05-06.

const FormSchema = z.object({
  first_name: z.string().trim().max(40),
  last_name: z.string().trim().max(40),
  handle: z.string().regex(/^[a-z0-9_-]{3,30}$/, 'invalid_handle'),
  bio: z.string().max(500),
  city: z.string().trim().max(80),
  country: z.string().length(2).or(z.literal('')),
  timezone: z.string(),
  locale: z.string().min(2).max(8),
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

export function ProfileForm() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [verificationSent, setVerificationSent] = useState(false);

  const [handleStatus, setHandleStatus] = useState<
    | null
    | { state: 'checking' }
    | { state: 'available' }
    | { state: 'taken'; suggestions: string[] }
    | { state: 'invalid' }
  >(null);
  const handleSeq = useRef(0);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      first_name: '',
      last_name: '',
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
    let cancelled = false;
    getUserProfile()
      .then((p) => {
        if (cancelled) return;
        setProfile(p);
        reset({
          first_name: p.first_name,
          last_name: p.last_name,
          handle: p.handle,
          bio: p.bio,
          city: p.city,
          country: p.country ?? '',
          timezone: p.timezone,
          locale: p.locale,
          avatar_url: p.avatar_url,
        });
      })
      .catch(() => setError('No hemos podido cargar tu perfil. Recarga la página.'))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [reset]);

  const handleValue = watch('handle');
  const bioValue = watch('bio') ?? '';
  const avatarUrl = watch('avatar_url');

  async function checkHandle(value: string) {
    const trimmed = value.trim().toLowerCase();
    if (!trimmed || trimmed === profile?.handle) {
      setHandleStatus(null);
      return;
    }
    if (!/^[a-z0-9_-]{3,30}$/.test(trimmed)) {
      setHandleStatus({ state: 'invalid' });
      return;
    }
    const seq = ++handleSeq.current;
    setHandleStatus({ state: 'checking' });
    try {
      const res = await checkHandleAvailability(trimmed);
      if (seq !== handleSeq.current) return;
      setHandleStatus(
        res.available
          ? { state: 'available' }
          : { state: 'taken', suggestions: res.suggestions },
      );
    } catch {
      if (seq !== handleSeq.current) return;
      setHandleStatus(null);
    }
  }

  async function onSubmit(values: FormValues) {
    if (!profile) return;
    setSaving(true);
    setError(null);
    try {
      const updated = await updateUserProfile({
        first_name: values.first_name,
        last_name: values.last_name,
        handle: values.handle,
        bio: values.bio,
        city: values.city,
        country: values.country === '' ? null : values.country,
        timezone: values.timezone,
        locale: values.locale,
        avatar_url: typeof values.avatar_url === 'string' && values.avatar_url !== '' ? values.avatar_url : null,
      });
      setProfile(updated);
      reset({
        first_name: updated.first_name,
        last_name: updated.last_name,
        handle: updated.handle,
        bio: updated.bio,
        city: updated.city,
        country: updated.country ?? '',
        timezone: updated.timezone,
        locale: updated.locale,
        avatar_url: updated.avatar_url,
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
      handle: profile.handle,
      bio: profile.bio,
      city: profile.city,
      country: profile.country ?? '',
      timezone: profile.timezone,
      locale: profile.locale,
      avatar_url: profile.avatar_url,
    });
    setHandleStatus(null);
  }

  async function resendVerification() {
    if (!profile) return;
    try {
      await resendVerify({ email: profile.email });
      setVerificationSent(true);
      setTimeout(() => setVerificationSent(false), 4000);
    } catch {
      /* anti-enum: silencioso */
    }
  }

  if (loading) {
    return <p className="text-[13px] text-[color:var(--color-text-muted)]">Cargando perfil…</p>;
  }
  if (!profile) {
    return (
      <Alert tone="danger" title="No hemos podido cargar tu perfil">
        Recarga la página para volver a intentarlo.
      </Alert>
    );
  }

  const initials =
    (profile.first_name?.[0] ?? '') + (profile.last_name?.[0] ?? '') || profile.email[0].toUpperCase();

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
                className="rounded-full bg-[rgb(220,252,231)] px-3 py-1 text-[12px] font-semibold text-[#16a34a]"
              >
                ✓ Guardado
              </span>
            )}
            <Button type="button" variant="ghost" disabled={!isDirty || saving} onClick={discardChanges}>
              Descartar
            </Button>
            <Button type="submit" form="profile-form" disabled={!isDirty || saving}>
              {saving ? 'Guardando…' : 'Guardar cambios'}
            </Button>
          </>
        }
      />

      {error && (
        <Alert tone="danger" title="Error" className="mb-5">
          {error}
        </Alert>
      )}

      <form id="profile-form" onSubmit={handleSubmit(onSubmit)} className="flex flex-col" noValidate>
        <SettingsCard title="Foto e identidad">
          <AvatarUpload
            value={typeof avatarUrl === 'string' && avatarUrl !== '' ? avatarUrl : null}
            fallbackInitials={initials.toUpperCase().slice(0, 2)}
            onChange={(url) => setValue('avatar_url', url, { shouldDirty: true })}
          />
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <FormField label="Nombre" htmlFor="first_name" required={false} error={errors.first_name?.message}>
              <Input id="first_name" autoComplete="given-name" {...register('first_name')} />
            </FormField>
            <FormField label="Apellidos" htmlFor="last_name" required={false} error={errors.last_name?.message}>
              <Input id="last_name" autoComplete="family-name" {...register('last_name')} />
            </FormField>
          </div>
        </SettingsCard>

        <SettingsCard title="Cuenta y contacto">
          {/* Email + verified badge */}
          <FormField
            label="Email"
            htmlFor="email"
            hint={
              profile.oauth_provider
                ? `Email gestionado por ${profile.oauth_provider}. No puede modificarse desde aquí.`
                : 'Para cambiar el email, contacta con soporte.'
            }
          >
            <div className="flex items-center gap-2">
              <Input
                id="email"
                type="email"
                value={profile.email}
                readOnly
                disabled
                className="opacity-90"
              />
              {profile.email_verified ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[rgb(220,252,231)] px-2.5 py-1 text-[11px] font-semibold text-[#16a34a]">
                  <Check size={12} /> Verificado
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-[rgb(254,243,199)] px-2.5 py-1 text-[11px] font-semibold text-[#92400e]">
                  <X size={12} /> Sin verificar
                </span>
              )}
            </div>
            {!profile.email_verified && (
              <div className="mt-2 flex items-center gap-3 rounded-md bg-[rgb(254,243,199)] px-3 py-2">
                <Mail size={14} className="text-[#92400e]" />
                <p className="flex-1 text-[12.5px] text-[#92400e]">
                  Tu email aún no está verificado. Sin verificar no podrás recibir notificaciones críticas.
                </p>
                <button
                  type="button"
                  onClick={resendVerification}
                  className="text-[12px] font-semibold text-[#92400e] underline-offset-4 hover:underline"
                >
                  {verificationSent ? '✓ Email enviado' : 'Reenviar email'}
                </button>
              </div>
            )}
          </FormField>

          {/* Handle */}
          <FormField
            label="Nombre de usuario (handle)"
            htmlFor="handle"
            required
            hint="Aparece en tu URL pública: trainingview.com/perfil/<handle>. 3-30 caracteres a-z0-9_-."
            error={errors.handle && 'Solo a-z, 0-9, _ y -. Entre 3 y 30 caracteres.'}
          >
            <div className="relative">
              <Input
                id="handle"
                {...register('handle', {
                  onBlur: (e) => checkHandle(e.target.value),
                  onChange: () => handleStatus && setHandleStatus(null),
                })}
                invalid={
                  !!errors.handle ||
                  handleStatus?.state === 'taken' ||
                  handleStatus?.state === 'invalid'
                }
                aria-invalid={
                  !!errors.handle ||
                  handleStatus?.state === 'taken' ||
                  handleStatus?.state === 'invalid'
                }
              />
            </div>
            {handleStatus?.state === 'checking' && (
              <p className="mt-1 text-[11.5px] text-[color:var(--color-text-muted)]">Comprobando…</p>
            )}
            {handleStatus?.state === 'available' && (
              <p className="mt-1 text-[11.5px] font-medium text-[#16a34a]">
                ✓ Disponible: trainingview.com/perfil/{handleValue}
              </p>
            )}
            {handleStatus?.state === 'invalid' && (
              <p className="mt-1 text-[11.5px] font-medium text-[color:var(--color-danger)]">
                Solo a-z, 0-9, _ y -. Entre 3 y 30 caracteres.
              </p>
            )}
            {handleStatus?.state === 'taken' && (
              <div className="mt-2 flex flex-wrap items-center gap-2 text-[11.5px]">
                <span className="font-medium text-[color:var(--color-danger)]">Ya está en uso. Sugerencias:</span>
                {handleStatus.suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      setValue('handle', s, { shouldDirty: true });
                      setHandleStatus({ state: 'available' });
                    }}
                    className="rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-0.5 font-mono text-[11px] text-[color:var(--color-primary)] hover:bg-[color:var(--color-primary-soft)]"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
          </FormField>

          {/* Bio */}
          <FormField
            label="Bio"
            htmlFor="bio"
            hint={`${bioValue.length}/500 caracteres.`}
            error={errors.bio && 'Máximo 500 caracteres.'}
          >
            <textarea
              id="bio"
              rows={4}
              maxLength={500}
              {...register('bio')}
              className={cn(
                'min-h-[96px] w-full resize-y rounded-lg border bg-[color:var(--color-surface)] px-3.5 py-2.5 text-[14px] outline-none transition',
                'border-[color:var(--color-border)] focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]',
                errors.bio && 'border-[color:var(--color-danger)]',
              )}
            />
          </FormField>

          {/* Date of birth (read-only · gestionado en onboarding §2.7 SÍNTESIS) */}
          <FormField
            label="Fecha de nacimiento"
            htmlFor="dob"
            hint={
              profile.is_minor
                ? 'Cuenta de menor de edad. La fecha solo puede modificarla un tutor.'
                : 'Configurada en el onboarding. Para cambiarla contacta con soporte.'
            }
          >
            <Input
              id="dob"
              type="text"
              value={profile.date_of_birth ?? '—'}
              readOnly
              disabled
              className="opacity-90"
            />
          </FormField>
        </SettingsCard>

        <SettingsCard title="Localización" description="Determina hora local, idioma y formato de unidades.">
          <div className="grid gap-4 md:grid-cols-2">
            <FormField label="Ciudad" htmlFor="city" error={errors.city?.message}>
              <Input id="city" {...register('city')} />
            </FormField>
            <FormField label="País" htmlFor="country">
              <select
                id="country"
                {...register('country')}
                className="h-11 w-full rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[14px] outline-none transition focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]"
              >
                {COUNTRIES.map((c) => (
                  <option key={c.code || 'none'} value={c.code}>
                    {c.name}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Zona horaria" htmlFor="timezone">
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
            <FormField label="Idioma" htmlFor="locale">
              <select
                id="locale"
                {...register('locale')}
                className="h-11 w-full rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[14px] outline-none transition focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]"
              >
                {LOCALES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.name}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
        </SettingsCard>

        <SettingsCard
          title="Perfil público"
          description="Tu URL pública para compartir tus actividades y logros."
        >
          <div className="flex items-center gap-3">
            <code className="rounded-md bg-[color:var(--color-surface-muted)] px-2.5 py-1.5 font-mono text-[12.5px]">
              trainingview.com/perfil/{profile.handle}
            </code>
            <Link
              href={`/perfil/${profile.handle}`}
              className="text-[12.5px] font-semibold text-[color:var(--color-primary)] underline-offset-4 hover:underline"
            >
              Ver mi perfil público →
            </Link>
          </div>
        </SettingsCard>
      </form>
    </div>
  );
}
