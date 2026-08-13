'use client';
// figma-frame: R005.C003

// ProExpertiseView — R005.C003 Deportes y especialización. Cabecera centrada +
// grid de tarjetas de deporte (seleccionada = lima suave + borde lima + check;
// principal = badge PRINCIPAL) + sección de certificaciones (chips editables).
// Visual puro: tokens + primitivas, copy del diccionario i18n (pro.expertise).
// NO importa api/ (B8). Los slugs se importan type-only (permitido).

import { SportIcon } from '@/components/ui/sport-icon';
import { ONBOARDING_DICTIONARIES } from '@/lib/i18n/dictionaries/onboarding';
import { useDict } from '@/lib/i18n/provider';
import { Alert, Button, Input, Skeleton } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import { Award, Check, Plus, X } from 'lucide-react';
import { useState } from 'react';

import type { ProExpertiseViewProps } from './pro-expertise-view-props';
import { ProWizardShell } from './pro-wizard-shell';

export type { ProExpertiseViewProps } from './pro-expertise-view-props';

/** Tarjetas fantasma mientras llega el catálogo: la rejilla nunca aparece vacía. */
const SKELETON_CARDS = [0, 1, 2, 3, 4, 5, 6, 7];

export function ProExpertiseView(props: ProExpertiseViewProps) {
  const {
    sports,
    catalogPending,
    catalogError,
    catalogEmpty,
    onRetryCatalog,
    selected,
    primary,
    certifications,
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

  const dict = useDict(ONBOARDING_DICTIONARIES);
  const t = dict.pro.expertise;
  const tc = dict.deportes;
  const [certDraft, setCertDraft] = useState('');
  /** Nombre del catálogo; si no lo resuelve, el propio `code`. Nunca el de otro deporte. */
  const nameOf = (code: string) => sports.find((s) => s.code === code)?.name ?? code;

  function commitCert() {
    const value = certDraft.trim();
    if (value) onAddCertification(value);
    setCertDraft('');
  }

  const footerSummary = t.footer_summary
    .replace('{count}', String(selected.length))
    .replace('{primary}', primary ? nameOf(primary) : '—');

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
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-[number:var(--text-display-hero-weight)] leading-tight text-[var(--color-text-strong)]">
          {t.title}
        </h1>
        <p className="text-md text-[var(--color-text-muted)]">{t.subtitle}</p>
      </header>

      {errorMessage && (
        <Alert tone="danger" className="mb-4">
          {errorMessage}
        </Alert>
      )}

      {/* CATÁLOGO CAÍDO — estado dibujado, nunca una excepción ni una rejilla vacía. */}
      {catalogError && (
        <Alert tone="danger" className="mb-4">
          <span className="flex flex-wrap items-center gap-3">
            {tc.catalog_error}
            <Button
              variant="secondary"
              size="sm"
              eventId="onboarding.catalog.retry"
              onClick={onRetryCatalog}
            >
              {tc.catalog_retry}
            </Button>
          </span>
        </Alert>
      )}

      {catalogEmpty && (
        <Alert tone="warn" className="mb-4">
          {tc.catalog_empty}
        </Alert>
      )}

      {/* Grid de deportes */}
      {catalogPending ? (
        <div
          className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4"
          role="status"
          aria-busy="true"
          aria-label={tc.catalog_loading}
        >
          {SKELETON_CARDS.map((slot) => (
            <Skeleton key={slot} className="h-[184px] rounded-[var(--radius-xl)]" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
          {sports.map((sport) => {
            const isSelected = selected.includes(sport.code);
            const isPrimary = primary === sport.code;
            return (
              <button
                key={sport.code}
                type="button"
                onClick={() => onToggleSport(sport.code)}
                onDoubleClick={() => isSelected && onMakePrimary(sport.code)}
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
                  {/* Pictograma por `code` y color del catálogo; seleccionada, el círculo
                    relleno impone on-primary y el color propio se cede al contraste. */}
                  <SportIcon
                    sport={sport.code}
                    size={24}
                    style={isSelected ? undefined : { color: sport.color }}
                  />
                </span>
                <span className="font-[family-name:var(--font-display)] text-md font-[number:var(--text-title-h1-weight)] text-[var(--color-text-strong)]">
                  {sport.name}
                </span>
                {isPrimary ? (
                  <span className="rounded-[var(--radius-pill)] bg-[var(--color-primary)] px-2.5 py-1 text-2xs font-bold uppercase tracking-wide text-[var(--color-on-primary)]">
                    {t.primary_badge}
                  </span>
                ) : isSelected ? (
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(e) => {
                      e.stopPropagation();
                      onMakePrimary(sport.code);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        e.stopPropagation();
                        onMakePrimary(sport.code);
                      }
                    }}
                    className="cursor-pointer rounded-[var(--radius-pill)] px-2 py-0.5 text-xs font-semibold text-[var(--color-text-muted)] underline-offset-2 hover:underline"
                  >
                    {t.primary_badge.toLowerCase()}
                  </span>
                ) : (
                  <span className="text-xs text-[var(--color-text-muted)]">{t.multi_sport}</span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Certificaciones */}
      <section className="mt-7 flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-[family-name:var(--font-display)] text-base font-[number:var(--text-title-h1-weight)] text-[var(--color-text-strong)]">
            {t.certs_title}
          </h2>
          <span className="text-sm text-[var(--color-text-muted)]">{t.certs_optional}</span>
          <span className="ml-auto text-xs text-[var(--color-text-muted)]">{t.certs_kyc_note}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {certifications.map((cert) => (
            <span
              key={cert}
              className="inline-flex items-center gap-2 rounded-[var(--radius-pill)] border border-[var(--color-border)] bg-[var(--color-surface)] py-2 pl-3 pr-3.5 text-sm font-semibold text-[var(--color-text-strong)]"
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

      <p className="mt-5 text-center text-sm text-[var(--color-text-muted)]">{footerSummary}</p>
    </ProWizardShell>
  );
}
