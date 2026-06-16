'use client';
// figma-frame: R005.C002

// ProDetailsView — R005.C002 Datos profesionales. Split body: izquierda el
// formulario (foto + nombre/alias + bio + idiomas + experiencia/ubicación +
// modalidad), derecha la vista previa lima del perfil público en vivo. Visual
// puro: tokens + primitivas, copy del diccionario i18n (pro.details). NO api/ (B8).

import { ONBOARDING_DICTIONARIES } from '@/lib/i18n/dictionaries/onboarding';
import { useDict } from '@/lib/i18n/provider';
import { Alert, Button, Input, Label, Text } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import { Search, X } from 'lucide-react';
import { useState } from 'react';

import type { ProDetailsViewProps } from './pro-details-view-props';
import { ProWizardShell } from './pro-wizard-shell';

export type { ProDetailsViewProps } from './pro-details-view-props';

const MODALITIES = ['remote', 'hybrid', 'in_person'] as const;

const FIELD_BOX = 'rounded-[var(--radius-lg)]';

export function ProDetailsView(props: ProDetailsViewProps) {
  const {
    professionalName,
    publicAlias,
    bio,
    languages,
    yearsExperience,
    baseLocation,
    workModality,
    initials,
    previewSport,
    saving,
    canProceed,
    errorMessage,
    onNameChange,
    onAliasChange,
    onBioChange,
    onAddLanguage,
    onRemoveLanguage,
    onYearsChange,
    onLocationChange,
    onModalityChange,
    onBack,
    onSkip,
    onNext,
  } = props;

  const t = useDict(ONBOARDING_DICTIONARIES).pro.details;
  const [langDraft, setLangDraft] = useState('');

  function commitLanguage() {
    const value = langDraft.trim();
    if (value) onAddLanguage(value);
    setLangDraft('');
  }

  const searchHint = t.preview_search_hint
    .replace('{sport}', previewSport ?? '—')
    .replace('{location}', baseLocation || '—');

  return (
    <ProWizardShell
      pageId="PAGE-R005.C002-onboarding-pro-details"
      figmaFrame="R005.C002"
      progressStep={2}
      onBack={onBack}
      onSkip={onSkip}
      onNext={onNext}
      saving={saving}
      nextDisabled={!canProceed || saving}
      contentClassName="max-w-[1180px]"
    >
      {errorMessage && (
        <Alert tone="danger" className="mb-4">
          {errorMessage}
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_440px]">
        {/* LEFT — formulario */}
        <section className="flex flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <Text
              as="span"
              className="font-[family-name:var(--font-body)] text-[length:var(--text-caption-wide-size)] font-semibold uppercase tracking-[var(--text-caption-wide-letter-spacing)] text-[var(--color-text-muted)]"
            >
              {t.eyebrow}
            </Text>
            <h1 className="font-[family-name:var(--font-display)] text-[2rem] font-[number:var(--text-display-hero-weight)] leading-[1.06] text-[var(--color-text-strong)]">
              {t.title}
            </h1>
            <p className="text-[15px] leading-[1.45] text-[var(--color-text-muted)]">
              {t.subtitle}
            </p>
          </div>

          {/* Avatar uploader */}
          <div className="flex items-center gap-4 rounded-[var(--radius-xl)] bg-[var(--color-surface-muted)] py-3.5 pl-4 pr-[18px]">
            <span
              className="flex size-16 shrink-0 items-center justify-center rounded-full border-[2.5px] border-[var(--color-primary)] bg-[var(--color-text-strong)] font-[family-name:var(--font-display)] text-[22px] font-[number:var(--text-title-h1-weight)] text-[var(--color-primary)]"
              aria-hidden="true"
            >
              {initials}
            </span>
            <div className="flex flex-1 flex-col gap-0.5">
              <p className="font-[family-name:var(--font-display)] text-[15px] font-[number:var(--text-title-h1-weight)] text-[var(--color-text-strong)]">
                {t.avatar_title}
              </p>
              <p className="text-[12.5px] text-[var(--color-text-muted)]">{t.avatar_hint}</p>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              eventId="onboarding.pro.next"
              className="rounded-[var(--radius-pill)]"
            >
              {t.avatar_upload}
            </Button>
          </div>

          {/* Nombre + alias */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pro-name">{t.field_name_label}</Label>
              <Input
                id="pro-name"
                value={professionalName}
                onChange={(e) => onNameChange(e.target.value)}
                placeholder={t.field_name_placeholder}
                className={FIELD_BOX}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pro-alias">{t.field_alias_label}</Label>
              <Input
                id="pro-alias"
                value={publicAlias}
                onChange={(e) => onAliasChange(e.target.value)}
                placeholder={t.field_alias_placeholder}
                className={FIELD_BOX}
              />
            </div>
          </div>

          {/* Bio */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="pro-bio">{t.field_bio_label}</Label>
              <span className="rounded-[var(--radius-pill)] bg-[var(--color-surface-muted)] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-text-muted)]">
                {bio.length} / 500
              </span>
            </div>
            <textarea
              id="pro-bio"
              value={bio}
              onChange={(e) => onBioChange(e.target.value)}
              placeholder={t.field_bio_placeholder}
              maxLength={500}
              rows={3}
              className="w-full rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] px-[15px] py-3.5 font-[family-name:var(--font-body)] text-[14.5px] leading-[1.45] text-[var(--color-text-strong)] placeholder:text-[var(--color-text-faint)] outline-none transition-[border-color] focus-visible:border-[var(--color-primary)]"
            />
          </div>

          {/* Idiomas */}
          <div className="flex flex-col gap-2">
            <Label htmlFor="pro-language">{t.field_languages_label}</Label>
            <div className="flex flex-wrap items-center gap-2">
              {languages.map((lang) => (
                <span
                  key={lang}
                  className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border-[1.5px] border-[var(--color-primary)] bg-[var(--color-primary-soft)] px-3 py-1.5 text-[13px] font-semibold text-[var(--color-text-strong)]"
                >
                  {lang}
                  <button
                    type="button"
                    onClick={() => onRemoveLanguage(lang)}
                    aria-label={`Quitar ${lang}`}
                    className="rounded-full text-[var(--color-text-muted)] transition hover:text-[var(--color-text-strong)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--color-primary)]"
                  >
                    <X size={13} aria-hidden="true" />
                  </button>
                </span>
              ))}
              <Input
                id="pro-language"
                value={langDraft}
                onChange={(e) => setLangDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    commitLanguage();
                  }
                }}
                placeholder={t.field_languages_add}
                size="sm"
                className="w-auto min-w-[120px] rounded-[var(--radius-pill)]"
              />
            </div>
          </div>

          {/* Experiencia + ubicación */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pro-years">{t.field_experience_label}</Label>
              <Input
                id="pro-years"
                value={yearsExperience}
                onChange={(e) => onYearsChange(e.target.value)}
                placeholder={t.field_experience_placeholder}
                inputMode="numeric"
                className={FIELD_BOX}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pro-location">{t.field_location_label}</Label>
              <Input
                id="pro-location"
                value={baseLocation}
                onChange={(e) => onLocationChange(e.target.value)}
                placeholder={t.field_location_placeholder}
                className={FIELD_BOX}
              />
            </div>
          </div>

          {/* Modalidad — segmented */}
          <div className="flex flex-col gap-2">
            <Label htmlFor="pro-modality-remote">{t.field_modality_label}</Label>
            <div
              id="pro-modality-remote"
              className="flex gap-1 rounded-[var(--radius-lg)] bg-[var(--color-surface-muted)] p-1"
              role="group"
              aria-label={t.field_modality_label}
            >
              {MODALITIES.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onModalityChange(m)}
                  aria-pressed={workModality === m}
                  className={cn(
                    'flex flex-1 items-center justify-center rounded-[var(--radius-md)] py-2.5 text-[13.5px] font-semibold transition',
                    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]',
                    workModality === m
                      ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)] shadow-[var(--shadow-sm)]'
                      : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-strong)]',
                  )}
                >
                  {t.modality_options[m]}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* RIGHT — vista previa del perfil público */}
        <aside
          className="relative hidden flex-col items-center gap-[18px] overflow-hidden rounded-[var(--radius-xl)] bg-[var(--color-primary-soft)] p-9 lg:flex"
          data-component-id="CMP-R005.C002-OBR-ProfilePreview"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-[120px] left-[200px] size-[420px] rounded-full bg-[var(--color-primary)] opacity-20 blur-3xl"
          />
          <Text
            as="span"
            className="relative font-[family-name:var(--font-body)] text-[11.5px] font-semibold uppercase tracking-[var(--text-caption-wide-letter-spacing)] text-[var(--color-text-strong)]"
          >
            {t.preview_eyebrow}
          </Text>

          <div className="relative w-full max-w-[360px] overflow-hidden rounded-[var(--radius-xl)] bg-[var(--color-surface)] shadow-[var(--shadow-lg)]">
            <div className="h-[72px] bg-[var(--color-primary)]" />
            <div className="flex flex-col gap-3 px-6 pb-6 pt-4">
              <div className="flex items-center justify-between">
                <span
                  className="-mt-10 flex size-[72px] items-center justify-center rounded-full border-4 border-[var(--color-surface)] bg-[var(--color-text-strong)] font-[family-name:var(--font-display)] text-2xl font-[number:var(--text-title-h1-weight)] text-[var(--color-primary)]"
                  aria-hidden="true"
                >
                  {initials}
                </span>
                <span className="rounded-[var(--radius-pill)] bg-[var(--color-warning-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--color-warn)]">
                  {t.preview_pending_badge}
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <p className="font-[family-name:var(--font-display)] text-[21px] font-[number:var(--text-title-h1-weight)] text-[var(--color-text-strong)]">
                  {professionalName || t.field_name_placeholder}
                </p>
                <p className="text-[13.5px] text-[var(--color-text-muted)]">
                  {publicAlias || t.field_alias_placeholder}
                </p>
              </div>
              {previewSport && (
                <span className="w-fit rounded-[var(--radius-pill)] border-[1.5px] border-[var(--color-primary)] bg-[var(--color-primary-soft)] px-3 py-1.5 text-[12.5px] font-semibold text-[var(--color-text-strong)]">
                  {previewSport}
                </span>
              )}
              {bio && (
                <p className="text-[13.5px] leading-[1.45] text-[var(--color-text-muted)]">{bio}</p>
              )}
              <div className="h-px w-full bg-[var(--color-border-soft)]" />
              <div className="flex items-start justify-between">
                <PreviewStat value={yearsExperience || '—'} label={t.preview_stat_experience} />
                <PreviewStat value={baseLocation || '—'} label={t.preview_stat_location} />
                <PreviewStat
                  value={languages.length > 0 ? String(languages.length) : '—'}
                  label={t.preview_stat_languages}
                />
              </div>
              <div className="flex items-center justify-center rounded-[var(--radius-pill)] bg-[var(--color-primary)] py-3 font-[family-name:var(--font-body)] text-sm font-bold text-[var(--color-on-primary)]">
                {t.preview_cta}
              </div>
            </div>
          </div>

          <div className="relative flex items-center gap-2.5 rounded-[var(--radius-pill)] bg-[var(--color-surface)] py-2.5 pl-3.5 pr-4 shadow-[var(--shadow-md)]">
            <Search size={16} className="text-[var(--color-text-muted)]" aria-hidden="true" />
            <Text
              as="span"
              className="font-[family-name:var(--font-body)] text-[12.5px] font-semibold text-[var(--color-text-strong)]"
            >
              {searchHint}
            </Text>
          </div>
        </aside>
      </div>
    </ProWizardShell>
  );
}

function PreviewStat({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <p className="font-[family-name:var(--font-display)] text-sm font-[number:var(--text-title-h1-weight)] text-[var(--color-text-strong)]">
        {value}
      </p>
      <p className="text-[11.5px] text-[var(--color-text-muted)]">{label}</p>
    </div>
  );
}
