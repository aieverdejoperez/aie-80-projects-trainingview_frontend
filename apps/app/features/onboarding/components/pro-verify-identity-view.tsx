'use client';
// figma-frame: R005.C004

// ProVerifyIdentityView — R005.C004 KYC upload. Banner de privacidad + 2 tarjetas
// de subida (identidad + justificante de actividad), lista de requisitos, nota
// legal y trust-strip. CTA "Enviar a verificación". Visual puro: tokens +
// primitivas, copy del diccionario i18n (pro.verify_identity). NO api/ (B8).
//
// Nota: la subida real de binarios a storage es un dominio aparte (TODO(Pedro));
// aquí la selección es un mock que registra la referencia del documento.

import { ONBOARDING_DICTIONARIES } from '@/lib/i18n/dictionaries/onboarding';
import { useDict } from '@/lib/i18n/provider';
import { Alert } from '@/shared/ui';
import {
  BadgeCheck,
  Check,
  CreditCard,
  FileText,
  ScrollText,
  ShieldCheck,
  UploadCloud,
} from 'lucide-react';

import type { ProVerifyIdentityViewProps } from './pro-verify-identity-view-props';
import { ProWizardShell } from './pro-wizard-shell';

export type { ProVerifyIdentityViewProps } from './pro-verify-identity-view-props';

const TRUST_ICONS = [CreditCard, ScrollText, BadgeCheck] as const;

export function ProVerifyIdentityView(props: ProVerifyIdentityViewProps) {
  const {
    identityDoc,
    activityDoc,
    saving,
    canSubmit,
    errorMessage,
    onSelectIdentity,
    onSelectActivity,
    onReplaceIdentity,
    onBack,
    onSkip,
    onSubmit,
  } = props;

  const t = useDict(ONBOARDING_DICTIONARIES).pro.verify_identity;

  return (
    <ProWizardShell
      pageId="PAGE-R005.C004-onboarding-pro-verify-identity"
      figmaFrame="R005.C004"
      progressStep={4}
      onBack={onBack}
      onSkip={onSkip}
      onNext={onSubmit}
      saving={saving}
      nextLabel={t.submit}
      nextDisabled={!canSubmit || saving}
      contentClassName="max-w-[980px]"
    >
      <header className="mb-6 flex flex-col items-center gap-3 text-center">
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-[number:var(--text-display-hero-weight)] leading-[1.14] text-[var(--color-text-strong)]">
          {t.title}
        </h1>
        <p className="max-w-[640px] text-[15px] text-[var(--color-text-muted)]">{t.subtitle}</p>
      </header>

      {errorMessage && (
        <Alert tone="danger" className="mb-4">
          {errorMessage}
        </Alert>
      )}

      {/* Banner de privacidad */}
      <div className="flex items-center gap-3 rounded-[var(--radius-lg)] bg-[var(--color-primary-soft)] py-3.5 pl-4 pr-[18px]">
        <span
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[var(--color-text-strong)] text-[var(--color-primary)]"
          aria-hidden="true"
        >
          <ShieldCheck size={18} />
        </span>
        <div className="flex flex-col gap-0.5">
          <p className="text-sm font-semibold text-[var(--color-text-strong)]">{t.privacy_title}</p>
          <p className="text-[12.5px] text-[var(--color-text-muted)]">{t.privacy_body}</p>
        </div>
      </div>

      {/* Tarjetas de subida */}
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {/* Identidad — subido */}
        <div className="flex min-h-[200px] flex-col justify-center gap-3 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-[22px] shadow-[var(--shadow-md)]">
          <p className="text-[13px] font-semibold text-[var(--color-text-strong)]">
            {t.doc_identity_label}
          </p>
          {identityDoc ? (
            <div className="flex items-center gap-2.5 rounded-[var(--radius-md)] bg-[var(--color-surface-muted)] p-3">
              <span
                className="flex size-[34px] shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-surface)] text-[var(--color-text-muted)]"
                aria-hidden="true"
              >
                <FileText size={17} />
              </span>
              <div className="flex flex-1 flex-col gap-0.5">
                <p className="text-[13.5px] font-semibold text-[var(--color-text-strong)]">
                  {identityDoc.fileName}
                </p>
                <p className="text-[12px] text-[var(--color-primary-deep)]">
                  {identityDoc.sizeLabel} · {t.uploaded}
                </p>
              </div>
              <button
                type="button"
                onClick={onReplaceIdentity}
                className="text-[12.5px] font-semibold text-[var(--color-text-muted)] underline underline-offset-2 transition hover:text-[var(--color-text-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
              >
                {t.replace}
              </button>
            </div>
          ) : (
            <DropZone
              label={t.doc_identity_label}
              hint={t.drop_hint}
              cta={t.select_file}
              onSelect={onSelectIdentity}
            />
          )}
        </div>

        {/* Actividad — dropzone */}
        <div className="flex min-h-[200px] flex-col items-center justify-center gap-3 rounded-[var(--radius-xl)] border-[1.5px] border-dashed border-[var(--color-border)] bg-[var(--color-surface)] p-[22px]">
          {activityDoc ? (
            <div className="flex w-full items-center gap-2.5 rounded-[var(--radius-md)] bg-[var(--color-surface-muted)] p-3">
              <span
                className="flex size-[34px] shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-surface)] text-[var(--color-text-muted)]"
                aria-hidden="true"
              >
                <FileText size={17} />
              </span>
              <div className="flex flex-1 flex-col gap-0.5">
                <p className="text-[13.5px] font-semibold text-[var(--color-text-strong)]">
                  {activityDoc.fileName}
                </p>
                <p className="text-[12px] text-[var(--color-primary-deep)]">
                  {activityDoc.sizeLabel} · {t.uploaded}
                </p>
              </div>
            </div>
          ) : (
            <>
              <span
                className="flex size-12 items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface-muted)] text-[var(--color-text-muted)]"
                aria-hidden="true"
              >
                <UploadCloud size={22} />
              </span>
              <p className="text-center text-[14.5px] font-semibold text-[var(--color-text-strong)]">
                {t.doc_activity_label}
              </p>
              <p className="text-center text-[12.5px] text-[var(--color-text-muted)]">
                {t.drop_hint}
              </p>
              <button
                type="button"
                onClick={onSelectActivity}
                className="rounded-[var(--radius-pill)] bg-[var(--color-text-strong)] px-4 py-2 text-[13px] font-semibold text-[var(--color-surface)] transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
              >
                {t.select_file}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Requisitos */}
      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
        {t.requirements.map((req) => (
          <li key={req} className="flex items-center gap-2">
            <span
              className="flex size-[18px] items-center justify-center rounded-full bg-[var(--color-primary)] text-[var(--color-on-primary)]"
              aria-hidden="true"
            >
              <Check size={11} strokeWidth={3} />
            </span>
            <span className="text-[12.5px] text-[var(--color-text-muted)]">{req}</span>
          </li>
        ))}
      </ul>

      <p className="mt-4 text-center text-[12px] leading-[1.4] text-[var(--color-text-muted)]">
        {t.legal_note}
      </p>

      {/* Trust strip */}
      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {t.trust.map((item, i) => {
          const Icon = TRUST_ICONS[i] ?? CreditCard;
          return (
            <div
              key={item.title}
              className="flex items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] px-[18px] py-4"
            >
              <span
                className="flex size-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-surface-muted)] text-[var(--color-text-strong)]"
                aria-hidden="true"
              >
                <Icon size={20} />
              </span>
              <div className="flex flex-col gap-0.5">
                <p className="font-[family-name:var(--font-display)] text-[13.5px] font-[number:var(--text-title-h1-weight)] text-[var(--color-text-strong)]">
                  {item.title}
                </p>
                <p className="text-[12px] text-[var(--color-text-muted)]">{item.body}</p>
              </div>
            </div>
          );
        })}
      </div>
    </ProWizardShell>
  );
}

function DropZone({
  label,
  hint,
  cta,
  onSelect,
}: {
  label: string;
  hint: string;
  cta: string;
  onSelect: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-2">
      <p className="text-center text-[13px] text-[var(--color-text-muted)]">{hint}</p>
      <button
        type="button"
        onClick={onSelect}
        aria-label={label}
        className="rounded-[var(--radius-pill)] bg-[var(--color-text-strong)] px-4 py-2 text-[13px] font-semibold text-[var(--color-surface)] transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
      >
        {cta}
      </button>
    </div>
  );
}
