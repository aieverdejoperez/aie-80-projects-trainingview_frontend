'use client';
// figma-frame: R005.C003

// ProExpertiseView — R005.C003 Deportes y especialización. Cabecera centrada +
// grid de tarjetas de deporte (seleccionada = lima suave + borde lima + check;
// principal = badge PRINCIPAL) + sección de certificaciones (chips editables).
// Visual puro: tokens + primitivas, copy del diccionario i18n (pro.expertise).
// NO importa api/ (B8). Los slugs se importan type-only (permitido).

import { ONBOARDING_DICTIONARIES } from '@/lib/i18n/dictionaries/onboarding';
import { useDict } from '@/lib/i18n/provider';
import { SPORTS_CATALOG } from '@/lib/onboarding/sports-catalog';
import { Alert, Input } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import { Award, Check, Plus, X } from 'lucide-react';
import { useState } from 'react';

import type { ProExpertiseViewProps } from './pro-expertise-view-props';
import { ProWizardShell } from './pro-wizard-shell';

export type { ProExpertiseViewProps } from './pro-expertise-view-props';

export function ProExpertiseView(props: ProExpertiseViewProps) {
  const {
    selected,
    primary,
    certifications,
    sportLabels,
    saving,
    canProceed,
    errorMessage,
    onToggleSport,
    onMakePrimary,
    onAddCertification,
    onRemoveCertification,
    onBack,
    onSkip,
    onNext,
  } = props;

  const t = useDict(ONBOARDING_DICTIONARIES).pro.expertise;
  const [certDraft, setCertDraft] = useState('');

  function commitCert() {
    const value = certDraft.trim();
    if (value) onAddCertification(value);
    setCertDraft('');
  }

  const footerSummary = t.footer_summary
    .replace('{count}', String(selected.length))
    .replace('{primary}', primary ? sportLabels[primary] : '—');

  return (
    <ProWizardShell
      pageId="PAGE-R005.C003-onboarding-pro-expertise"
      figmaFrame="R005.C003"
      progressStep={3}
      onBack={onBack}
      onSkip={onSkip}
      onNext={onNext}
      saving={saving}
      nextDisabled={!canProceed || saving}
      contentClassName="max-w-[1080px]"
    >
      <header className="mb-6 flex flex-col items-center gap-1.5 text-center">
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-[number:var(--text-display-hero-weight)] leading-[1.14] text-[var(--color-text-strong)]">
          {t.title}
        </h1>
        <p className="text-[15px] text-[var(--color-text-muted)]">{t.subtitle}</p>
      </header>

      {errorMessage && (
        <Alert tone="danger" className="mb-4">
          {errorMessage}
        </Alert>
      )}

      {/* Grid de deportes */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
        {SPORTS_CATALOG.map((sport) => {
          const isSelected = selected.includes(sport.slug);
          const isPrimary = primary === sport.slug;
          const Icon = sport.icon;
          return (
            <button
              key={sport.slug}
              type="button"
              onClick={() => onToggleSport(sport.slug)}
              onDoubleClick={() => isSelected && onMakePrimary(sport.slug)}
              aria-pressed={isSelected}
              className={cn(
                'group relative flex flex-col items-center gap-2.5 rounded-[var(--radius-xl)] border-2 px-4 pb-5 pt-6 shadow-[var(--shadow-sm)] transition',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]',
                isSelected
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)]'
                  : 'border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-primary)]/55',
              )}
              data-component-id="CMP-R005.C003-OBR-SportCard"
            >
              {isSelected && (
                <span
                  className="absolute right-3 top-3 flex size-[22px] items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-primary)] text-[var(--color-on-primary)]"
                  aria-hidden="true"
                >
                  <Check size={13} strokeWidth={3} />
                </span>
              )}
              <span
                className={cn(
                  'flex size-[60px] items-center justify-center rounded-full transition',
                  isSelected
                    ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)]'
                    : 'bg-[var(--color-surface-muted)] text-[var(--color-text-muted)]',
                )}
              >
                <Icon className="size-6" aria-hidden="true" />
              </span>
              <span className="font-[family-name:var(--font-display)] text-[17px] font-[number:var(--text-title-h1-weight)] text-[var(--color-text-strong)]">
                {sportLabels[sport.slug]}
              </span>
              {isPrimary ? (
                <span className="rounded-[var(--radius-pill)] bg-[var(--color-primary)] px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wide text-[var(--color-on-primary)]">
                  {t.primary_badge}
                </span>
              ) : isSelected ? (
                <span
                  role="button"
                  tabIndex={0}
                  onClick={(e) => {
                    e.stopPropagation();
                    onMakePrimary(sport.slug);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      e.stopPropagation();
                      onMakePrimary(sport.slug);
                    }
                  }}
                  className="cursor-pointer rounded-[var(--radius-pill)] px-2 py-0.5 text-[12px] font-semibold text-[var(--color-text-muted)] underline-offset-2 hover:underline"
                >
                  {t.primary_badge.toLowerCase()}
                </span>
              ) : (
                <span className="text-[12.5px] text-[var(--color-text-muted)]">
                  {t.multi_sport}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Certificaciones */}
      <section className="mt-7 flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-[family-name:var(--font-display)] text-base font-[number:var(--text-title-h1-weight)] text-[var(--color-text-strong)]">
            {t.certs_title}
          </h2>
          <span className="text-[13px] text-[var(--color-text-muted)]">{t.certs_optional}</span>
          <span className="ml-auto text-[12.5px] text-[var(--color-text-muted)]">
            {t.certs_kyc_note}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {certifications.map((cert) => (
            <span
              key={cert}
              className="inline-flex items-center gap-2 rounded-[var(--radius-pill)] border border-[var(--color-border)] bg-[var(--color-surface)] py-2 pl-3 pr-3.5 text-[13px] font-semibold text-[var(--color-text-strong)]"
            >
              <Award size={15} className="text-[var(--color-text-muted)]" aria-hidden="true" />
              {cert}
              <button
                type="button"
                onClick={() => onRemoveCertification(cert)}
                aria-label={`Quitar ${cert}`}
                className="rounded-full text-[var(--color-text-muted)] transition hover:text-[var(--color-text-strong)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--color-primary)]"
              >
                <X size={13} aria-hidden="true" />
              </button>
            </span>
          ))}
          <div className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border border-dashed border-[var(--color-border)] bg-[var(--color-surface-muted)] py-1 pl-3 pr-1.5">
            <Plus size={15} className="text-[var(--color-text-muted)]" aria-hidden="true" />
            <Input
              value={certDraft}
              onChange={(e) => setCertDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  commitCert();
                }
              }}
              placeholder={t.certs_add}
              size="sm"
              className="w-auto min-w-[180px] border-0 bg-transparent"
            />
          </div>
        </div>
      </section>

      <p className="mt-5 text-center text-[13px] text-[var(--color-text-muted)]">{footerSummary}</p>
    </ProWizardShell>
  );
}
