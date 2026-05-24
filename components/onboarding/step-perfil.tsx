'use client';

import { Alert } from '@/components/ui/alert';
import {
  type PerfilStep,
  PerfilStepSchema,
  saveOnboardingStep,
} from '@/features/onboarding/api/contracts';
import { updateProfileRequest } from '@/features/user-profile/api/contracts';
import { normalizeApiError } from '@/lib/api/api-error';
import { ONBOARDING_DICTIONARIES } from '@/lib/i18n/dictionaries/onboarding';
import { useDict } from '@/lib/i18n/provider';
import { useOnboardingStore } from '@/lib/onboarding/onboarding-store';
import { cn } from '@/lib/utils/cn';
import { CalendarDays, Loader2, Phone } from 'lucide-react';
import { useMemo, useState } from 'react';
import { AvatarUpload } from './avatar-upload';
import { WizardShell } from './wizard-shell';

// CMP-R004.C010-OBR-PerfilForm — Step 2 Perfil. PASO OBLIGATORIO (mandatory).
// Captura: first_name, last_name, birthdate, gender, country (req) + bio + phone + avatar (opt).
// Validación inline async (R004.C011 estado validating) y skip-warning bloqueante (R004.C012).
//
// Skills: /ui-ux-pro-max + /frontend-design + /ui-a11y + /impeccable + /brand-guidelines.

const COUNTRIES_TOP: ReadonlyArray<{ code: string; name: string }> = [
  { code: 'ES', name: 'España' },
  { code: 'PT', name: 'Portugal' },
  { code: 'FR', name: 'Francia' },
  { code: 'IT', name: 'Italia' },
  { code: 'DE', name: 'Alemania' },
  { code: 'GB', name: 'Reino Unido' },
  { code: 'US', name: 'Estados Unidos' },
  { code: 'MX', name: 'México' },
  { code: 'AR', name: 'Argentina' },
  { code: 'CO', name: 'Colombia' },
  { code: 'CL', name: 'Chile' },
];

function calcAge(birthdate: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthdate)) return null;
  const b = new Date(birthdate);
  const now = new Date('2026-04-26');
  let age = now.getFullYear() - b.getFullYear();
  const m = now.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < b.getDate())) age -= 1;
  return age;
}

export function StepPerfil() {
  const t = useDict(ONBOARDING_DICTIONARIES);
  const draft = useOnboardingStore((s) => s.responses.perfil);
  const patchStep = useOnboardingStore((s) => s.patchStep);
  const saveStep = useOnboardingStore((s) => s.saveStep);

  const [form, setForm] = useState<Partial<PerfilStep>>({
    first_name: draft?.first_name ?? '',
    last_name: draft?.last_name ?? '',
    birthdate: draft?.birthdate ?? '',
    gender: draft?.gender ?? undefined,
    country: draft?.country ?? 'ES',
    bio: draft?.bio ?? '',
    phone: draft?.phone ?? '',
    avatar_url: draft?.avatar_url ?? null,
  });
  const [validating, setValidating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [touched, setTouched] = useState<Partial<Record<keyof PerfilStep, boolean>>>({});
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Madrid';

  function update<K extends keyof PerfilStep>(key: K, value: PerfilStep[K] | null | undefined) {
    setForm((f) => ({ ...f, [key]: value }));
    patchStep('perfil', { [key]: value } as Partial<PerfilStep>);
  }

  function markTouched(key: keyof PerfilStep) {
    setTouched((t) => ({ ...t, [key]: true }));
  }

  const age = useMemo(() => (form.birthdate ? calcAge(form.birthdate) : null), [form.birthdate]);

  const errors = useMemo(() => {
    const e: Partial<Record<keyof PerfilStep, string>> = {};
    if (!form.first_name || form.first_name.trim().length < 2)
      e.first_name = t.perfil.error_required;
    if (!form.last_name || form.last_name.trim().length < 2) e.last_name = t.perfil.error_required;
    if (!form.birthdate || !/^\d{4}-\d{2}-\d{2}$/.test(form.birthdate))
      e.birthdate = t.perfil.error_required;
    else if (age !== null && age < 14) e.birthdate = t.perfil.error_min_age;
    if (!form.gender) e.gender = t.perfil.error_required;
    if (!form.country || form.country.length !== 2) e.country = t.perfil.error_required;
    return e;
  }, [form, age, t.perfil]);

  const canProceed = Object.keys(errors).length === 0;

  async function handleSave(): Promise<boolean> {
    const parsed = PerfilStepSchema.safeParse({
      first_name: form.first_name?.trim(),
      last_name: form.last_name?.trim(),
      birthdate: form.birthdate,
      gender: form.gender,
      country: form.country,
      bio: form.bio?.trim() || null,
      phone: form.phone?.trim() || null,
      avatar_url: form.avatar_url ?? null,
    });
    if (!parsed.success) {
      setTouched({
        first_name: true,
        last_name: true,
        birthdate: true,
        gender: true,
        country: true,
      });
      return false;
    }
    setValidating(true);
    setErrorMessage(null);
    try {
      await saveOnboardingStep({ step: 'perfil', data: parsed.data });
      await updateProfileRequest({
        first_name: parsed.data.first_name,
        last_name: parsed.data.last_name,
        birthdate: parsed.data.birthdate,
        phone: parsed.data.phone ?? null,
        avatar_url: parsed.data.avatar_url ?? null,
        time_zone: timeZone,
      });
      saveStep('perfil', parsed.data);
      return true;
    } catch (error) {
      const apiError = await normalizeApiError(error);
      setErrorMessage(apiError.message || 'No hemos podido guardar tu perfil. Inténtalo de nuevo.');
      return false;
    } finally {
      setValidating(false);
    }
  }

  return (
    <WizardShell
      pageId="PAGE-R004.C010-onboarding-perfil"
      figmaFrame="R004.C010"
      step="perfil"
      canProceed={canProceed}
      saving={validating}
      onNext={handleSave}
    >
      {errorMessage && (
        <Alert tone="danger" className="mb-4">
          {errorMessage}
        </Alert>
      )}

      <header className="mb-6 flex flex-col gap-2">
        <h1 className="font-[family-name:var(--font-display)] text-[26px] font-bold leading-[1.1] tracking-[-0.02em] text-[color:var(--color-text-strong)]">
          {t.perfil.title}
        </h1>
        <p className="text-[14px] leading-[1.5] text-[color:var(--color-text-muted)]">
          {t.perfil.subtitle}
        </p>
        <p
          className="mt-1 flex items-start gap-2 rounded-[var(--radius-md)] border border-[color:var(--color-primary)]/20 bg-[color:var(--color-primary-soft)] px-3 py-2 text-[12.5px] leading-[1.45] text-[color:var(--color-primary-deep)]"
          data-component-id="CMP-R004.C010-OBR-MandatoryNote"
        >
          <span className="font-mono text-[10px] uppercase tracking-[0.14em]">●</span>
          {t.perfil.mandatory_note}
        </p>
      </header>

      <div className="flex flex-col gap-5">
        <AvatarUpload
          value={form.avatar_url ?? null}
          onChange={(next) => update('avatar_url', next)}
          label={t.perfil.avatar_upload_label}
          hint={t.perfil.avatar_upload_hint}
          changeLabel={t.perfil.avatar_change}
        />

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field
            label={t.perfil.field_first_name_label}
            error={touched.first_name ? errors.first_name : undefined}
            required
          >
            <input
              type="text"
              value={form.first_name ?? ''}
              onChange={(e) => update('first_name', e.target.value)}
              onBlur={() => markTouched('first_name')}
              placeholder={t.perfil.field_first_name_placeholder}
              aria-invalid={!!(touched.first_name && errors.first_name)}
              className={inputClass(!!(touched.first_name && errors.first_name))}
              autoComplete="given-name"
            />
          </Field>

          <Field
            label={t.perfil.field_last_name_label}
            error={touched.last_name ? errors.last_name : undefined}
            required
          >
            <input
              type="text"
              value={form.last_name ?? ''}
              onChange={(e) => update('last_name', e.target.value)}
              onBlur={() => markTouched('last_name')}
              placeholder={t.perfil.field_last_name_placeholder}
              aria-invalid={!!(touched.last_name && errors.last_name)}
              className={inputClass(!!(touched.last_name && errors.last_name))}
              autoComplete="family-name"
            />
          </Field>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field
            label={t.perfil.field_birthdate_label}
            error={touched.birthdate ? errors.birthdate : undefined}
            required
            helper={age != null && age >= 14 ? `${age} años` : t.perfil.field_birthdate_help}
          >
            <div className="relative">
              <input
                type="date"
                value={form.birthdate ?? ''}
                onChange={(e) => update('birthdate', e.target.value)}
                onBlur={() => markTouched('birthdate')}
                aria-invalid={!!(touched.birthdate && errors.birthdate)}
                className={cn(inputClass(!!(touched.birthdate && errors.birthdate)), 'pr-10')}
                max="2026-04-26"
              />
              <CalendarDays
                size={16}
                aria-hidden="true"
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[color:var(--color-text-muted)]"
              />
            </div>
          </Field>

          <Field
            label={t.perfil.field_country_label}
            error={touched.country ? errors.country : undefined}
            required
          >
            <select
              value={form.country ?? 'ES'}
              onChange={(e) => update('country', e.target.value)}
              onBlur={() => markTouched('country')}
              className={inputClass(!!(touched.country && errors.country))}
            >
              {COUNTRIES_TOP.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field
          label={t.perfil.field_gender_label}
          error={touched.gender ? errors.gender : undefined}
          required
        >
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup">
            {(
              Object.keys(t.perfil.field_gender_options) as Array<
                keyof typeof t.perfil.field_gender_options
              >
            ).map((g) => {
              const active = form.gender === g;
              return (
                <button
                  key={g}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => {
                    update('gender', g as PerfilStep['gender']);
                    markTouched('gender');
                  }}
                  className={cn(
                    'rounded-[var(--radius-md)] border px-3 py-2 text-[12.5px] font-semibold transition',
                    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]',
                    active
                      ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)] text-[color:var(--color-primary)]'
                      : 'border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text)] hover:border-[color:var(--color-primary)]/55 hover:bg-[color:var(--color-primary-soft)]/45',
                  )}
                >
                  {t.perfil.field_gender_options[g]}
                </button>
              );
            })}
          </div>
        </Field>

        <Field label={t.perfil.field_bio_label} helper={t.perfil.field_bio_helper}>
          <div className="relative">
            <textarea
              rows={3}
              value={form.bio ?? ''}
              onChange={(e) => update('bio', e.target.value.slice(0, 280))}
              placeholder={t.perfil.field_bio_placeholder}
              className={cn(inputClass(false), 'min-h-[88px] resize-y pr-14')}
            />
            <span className="pointer-events-none absolute bottom-2 right-3 font-mono text-[10.5px] text-[color:var(--color-text-faint)]">
              {form.bio?.length ?? 0}/280
            </span>
          </div>
        </Field>

        <Field label={t.perfil.field_phone_label} helper={t.perfil.field_phone_helper}>
          <div className="relative">
            <Phone
              size={15}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[color:var(--color-text-muted)]"
            />
            <input
              type="tel"
              value={form.phone ?? ''}
              onChange={(e) => update('phone', e.target.value)}
              placeholder={t.perfil.field_phone_placeholder}
              className={cn(inputClass(false), 'pl-9')}
              autoComplete="tel"
            />
          </div>
        </Field>

        {validating && (
          <p
            className="flex items-center gap-2 text-[12.5px] text-[color:var(--color-text-muted)]"
            data-component-id="CMP-R004.C011-OBR-Validating"
            data-figma-frame="R004.C011"
            role="status"
            aria-live="polite"
          >
            <Loader2
              size={14}
              className="animate-spin text-[color:var(--color-primary)]"
              aria-hidden="true"
            />
            Validando datos…
          </p>
        )}
      </div>
    </WizardShell>
  );
}

interface FieldProps {
  label: string;
  helper?: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
}

function Field({ label, helper, error, required, children }: FieldProps) {
  return (
    <label className="flex flex-col gap-1.5 text-[12.5px]">
      <span className="font-semibold text-[color:var(--color-text-strong)]">
        {label}
        {required && <span className="ml-0.5 text-[color:var(--color-primary)]">*</span>}
      </span>
      {children}
      {(helper || error) && (
        <span
          role={error ? 'alert' : undefined}
          className={cn(
            'text-[11.5px]',
            error ? 'text-[color:var(--color-danger)]' : 'text-[color:var(--color-text-muted)]',
          )}
        >
          {error ?? helper}
        </span>
      )}
    </label>
  );
}

function inputClass(invalid: boolean) {
  return cn(
    'h-11 w-full rounded-[var(--radius-md)] border bg-[color:var(--color-surface)] px-3 text-[14px] text-[color:var(--color-text-strong)] transition outline-none',
    'placeholder:text-[color:var(--color-text-faint)]',
    'focus-visible:border-[color:var(--color-primary)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]/25',
    invalid
      ? 'border-[color:var(--color-danger)] focus-visible:border-[color:var(--color-danger)] focus-visible:ring-[color:var(--color-danger)]/25'
      : 'border-[color:var(--color-border)]',
  );
}
