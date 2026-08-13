'use client';
// figma-frame: /onboarding/profile

// StepPerfilView — presentación pura del Step 2 (Perfil) del wizard atleta.
//
// Paso OBLIGATORIO. Recibe form + errores + touched + handlers desde el container.
// NO importa de api/ (regla B8); tipos type-only permitidos. Textos del diccionario
// i18n. Tokens var(--*). El estado del formulario vive en el container.
//
// Rediseño Figma R004.C010: avatar centrado + título centrado + formulario en tarjeta
// blanca. (Altura/Peso del Figma quedan fuera: no existen en el contrato PerfilStep.)

import type { PerfilStep } from '@/features/onboarding/api/contracts';
import { ONBOARDING_DICTIONARIES } from '@/lib/i18n/dictionaries/onboarding';
import { useDict } from '@/lib/i18n/provider';
// AVISO DEL SISTEMA, NO EL LEGACY. `components/ui/alert` pinta sus colores con RGB
// escritos a mano; el de `@/shared/ui` usa los tokens del tema. Mismo API (`tone`,
// `title`), asi que el aviso de error del onboarding pasa a verse igual que los otros 16
// sitios de la app que ya usaban el del sistema.
import { Alert } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import { CalendarDays, Loader2, Phone } from 'lucide-react';

import { AvatarUpload } from './avatar-upload';
import type { StepPerfilViewProps } from './step-perfil-view-props';
import { WizardShell } from './wizard-shell';

export type { StepPerfilViewProps } from './step-perfil-view-props';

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

export function StepPerfilView(props: StepPerfilViewProps) {
  const {
    form,
    errors,
    touched,
    age,
    validating,
    canProceed,
    errorMessage,
    onFieldChange,
    onFieldBlur,
    onNext,
  } = props;

  const t = useDict(ONBOARDING_DICTIONARIES);

  return (
    <WizardShell
      pageId="PAGE-R004.C010-onboarding-perfil"
      figmaFrame="R004.C010"
      step="perfil"
      canProceed={canProceed}
      saving={validating}
      onNext={onNext}
    >
      {errorMessage && (
        <Alert tone="danger" className="mx-auto mb-5 max-w-[640px]">
          {errorMessage}
        </Alert>
      )}

      <header className="mb-7 flex flex-col items-center gap-3 text-center">
        <AvatarUpload
          value={form.avatar_url ?? null}
          onChange={(next) => onFieldChange('avatar_url', next)}
          label={t.perfil.avatar_upload_label}
          hint={t.perfil.avatar_upload_hint}
          changeLabel={t.perfil.avatar_change}
          layout="stacked"
        />
        <div className="flex flex-col gap-1.5">
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold leading-tight tracking-tight text-[color:var(--color-text-strong)]">
            {t.perfil.title}
          </h1>
          <p className="mx-auto max-w-[520px] text-base leading-normal text-[color:var(--color-text-muted)]">
            {t.perfil.subtitle}
          </p>
        </div>
      </header>

      <div
        className="w-full rounded-[var(--radius-xl)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 shadow-[var(--shadow-sm)] sm:p-8"
        data-component-id="CMP-R004.C010-OBR-FormCard"
      >
        <div className="flex flex-col gap-5">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field
              label={t.perfil.field_first_name_label}
              error={touched.first_name ? errors.first_name : undefined}
              required
            >
              <input
                type="text"
                value={form.first_name ?? ''}
                onChange={(e) => onFieldChange('first_name', e.target.value)}
                onBlur={() => onFieldBlur('first_name')}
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
                onChange={(e) => onFieldChange('last_name', e.target.value)}
                onBlur={() => onFieldBlur('last_name')}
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
                  onChange={(e) => onFieldChange('birthdate', e.target.value)}
                  onBlur={() => onFieldBlur('birthdate')}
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
                onChange={(e) => onFieldChange('country', e.target.value)}
                onBlur={() => onFieldBlur('country')}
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
                      onFieldChange('gender', g as PerfilStep['gender']);
                      onFieldBlur('gender');
                    }}
                    className={cn(
                      'rounded-[var(--radius-md)] border px-3 py-2.5 text-xs font-semibold transition',
                      'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]',
                      active
                        ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]'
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
                onChange={(e) => onFieldChange('bio', e.target.value.slice(0, 280))}
                placeholder={t.perfil.field_bio_placeholder}
                className={cn(inputClass(false), 'min-h-[88px] resize-y pr-14')}
              />
              <span className="pointer-events-none absolute bottom-2 right-3 font-mono text-2xs text-[color:var(--color-text-faint)]">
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
                onChange={(e) => onFieldChange('phone', e.target.value)}
                placeholder={t.perfil.field_phone_placeholder}
                className={cn(inputClass(false), 'pl-9')}
                autoComplete="tel"
              />
            </div>
          </Field>

          <p
            className="flex items-center justify-center gap-2 text-center text-xs text-[color:var(--color-text-muted)]"
            data-component-id="CMP-R004.C010-OBR-MandatoryNote"
          >
            <span className="font-mono text-2xs uppercase tracking-widest text-[color:var(--color-primary-deep)]">
              ●
            </span>
            {t.perfil.mandatory_note}
          </p>

          {validating && (
            <p
              className="flex items-center justify-center gap-2 text-xs text-[color:var(--color-text-muted)]"
              data-component-id="CMP-R004.C011-OBR-Validating"
              data-figma-frame="R004.C011"
              role="status"
              aria-live="polite"
            >
              <Loader2
                size={14}
                className="animate-spin text-[color:var(--color-text-strong)]"
                aria-hidden="true"
              />
              Validando datos…
            </p>
          )}
        </div>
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
    <label className="flex flex-col gap-1.5 text-xs">
      <span className="font-semibold text-[color:var(--color-text-strong)]">
        {label}
        {required && <span className="ml-0.5 text-[color:var(--color-text-strong)]">*</span>}
      </span>
      {children}
      {(helper || error) && (
        <span
          role={error ? 'alert' : undefined}
          className={cn(
            'text-xs',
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
    'h-11 w-full rounded-[var(--radius-md)] border bg-[color:var(--color-surface)] px-3 text-base text-[color:var(--color-text-strong)] transition outline-none',
    'placeholder:text-[color:var(--color-text-faint)]',
    'focus-visible:border-[color:var(--color-primary)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]/25',
    invalid
      ? 'border-[color:var(--color-danger)] focus-visible:border-[color:var(--color-danger)] focus-visible:ring-[color:var(--color-danger)]/25'
      : 'border-[color:var(--color-border)]',
  );
}
