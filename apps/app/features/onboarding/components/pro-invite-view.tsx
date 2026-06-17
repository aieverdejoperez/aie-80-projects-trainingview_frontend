'use client';
// figma-frame: R005.C009

// ProInviteView — R005.C009 Invitar al primer deportista. Split: tarjeta de
// enlace (URL + WhatsApp/Email/Copiar + validez) y tarjeta de QR. Debajo: invitar
// por email directo + cómo funciona (3 pasos) + nota "invitar luego". Footer:
// "Saltar invitación" / "Finalizar onboarding". Visual puro: tokens + primitivas,
// copy del diccionario i18n (pro.invite). NO api/ (B8).

import { LAURENT_PENDING_DICTIONARIES } from '@/lib/i18n/dictionaries/laurent-pending';
import { ONBOARDING_DICTIONARIES } from '@/lib/i18n/dictionaries/onboarding';
import { useDict } from '@/lib/i18n/provider';
import { Alert, Button, Input, Spinner } from '@/shared/ui';
import { ArrowRight, Check, ChevronRight, Copy, Link2, Mail, QrCode, Send } from 'lucide-react';
import type { ReactNode } from 'react';

import type { ProInviteViewProps } from './pro-invite-view-props';
import { ProWizardShell } from './pro-wizard-shell';

export type { ProInviteViewProps } from './pro-invite-view-props';

export function ProInviteView(props: ProInviteViewProps) {
  const {
    inviteUrl,
    acceptedCount,
    email,
    copied,
    emailStatus,
    loadingLink,
    finishing,
    errorMessage,
    onEmailChange,
    onCopyLink,
    onSendEmail,
    onSkip,
    onFinish,
  } = props;

  const t = useDict(ONBOARDING_DICTIONARIES).pro.invite;
  const tp = useDict(LAURENT_PENDING_DICTIONARIES);

  return (
    <ProWizardShell
      pageId="PAGE-R005.C009-onboarding-pro-invite-athlete"
      figmaFrame="R005.C009"
      progressStep={8}
      onSkip={onSkip}
      secondaryLabel={t.skip_invite}
      onSecondary={onSkip}
      nextLabel={t.finish}
      onNext={onFinish}
      saving={finishing}
      contentClassName="flex flex-col items-center gap-6 max-w-[1120px]"
    >
      <header className="flex flex-col items-center gap-1.5 text-center">
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-[number:var(--text-display-hero-weight)] leading-[1.14] text-[var(--color-text-strong)]">
          {t.title}
        </h1>
        <p className="text-[15px] text-[var(--color-text-muted)]">{t.subtitle}</p>
      </header>

      {errorMessage && (
        <Alert tone="danger" className="w-full">
          {errorMessage}
        </Alert>
      )}

      {/* Split: enlace + QR */}
      <div className="grid w-full grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Enlace */}
        <div className="flex flex-col gap-4 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
          <div className="flex items-center gap-3.5">
            <span
              className="flex size-12 shrink-0 items-center justify-center rounded-[var(--radius-lg)] bg-[var(--color-surface-muted)] text-[var(--color-text-strong)]"
              aria-hidden="true"
            >
              <Link2 size={24} />
            </span>
            <div className="flex flex-col gap-0.5">
              <p className="font-[family-name:var(--font-display)] text-base font-[number:var(--text-title-h1-weight)] text-[var(--color-text-strong)]">
                {t.link_title}
              </p>
              <p className="text-[13px] text-[var(--color-text-muted)]">{t.link_subtitle}</p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-[var(--radius-md)] bg-[var(--color-surface-muted)] px-3.5 py-3">
            <span className="truncate text-[13px] text-[var(--color-text-muted)]">
              {loadingLink ? '…' : (inviteUrl ?? '—')}
            </span>
            <button
              type="button"
              onClick={onCopyLink}
              aria-label={t.share_copy}
              disabled={!inviteUrl}
              className="shrink-0 rounded-full text-[var(--color-text-muted)] transition hover:text-[var(--color-text-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] disabled:opacity-50"
            >
              <Copy size={17} aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <ShareButton
              icon={<Mail size={16} aria-hidden="true" />}
              label={t.share_whatsapp}
              disabled={!inviteUrl}
            />
            <ShareButton
              icon={<Mail size={16} aria-hidden="true" />}
              label={t.share_email}
              disabled={!inviteUrl}
            />
            <Button
              type="button"
              variant="primary"
              onClick={onCopyLink}
              eventId="onboarding.pro.invite.copy"
              className="rounded-[var(--radius-pill)]"
              iconLeft={
                copied ? (
                  <Check size={16} aria-hidden="true" />
                ) : (
                  <Copy size={16} aria-hidden="true" />
                )
              }
              disabled={!inviteUrl}
            >
              {copied ? t.copied : t.share_copy}
            </Button>
          </div>

          <p className="text-[12px] text-[var(--color-text-muted)]">
            {t.link_validity.replace('{count}', String(acceptedCount))}
          </p>

          <button
            type="button"
            className="flex w-fit items-center gap-1.5 text-[13px] font-semibold text-[var(--color-text-strong)] transition hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
          >
            {t.manage_link}
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>

        {/* QR */}
        <div className="flex flex-col items-start gap-4 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
          <div className="flex items-center gap-3.5">
            <span
              className="flex size-12 shrink-0 items-center justify-center rounded-[var(--radius-lg)] bg-[var(--color-surface-muted)] text-[var(--color-text-strong)]"
              aria-hidden="true"
            >
              <QrCode size={26} />
            </span>
            <div className="flex flex-col gap-0.5">
              <p className="font-[family-name:var(--font-display)] text-base font-[number:var(--text-title-h1-weight)] text-[var(--color-text-strong)]">
                {t.qr_title}
              </p>
              <p className="text-[13px] text-[var(--color-text-muted)]">{t.qr_subtitle}</p>
            </div>
          </div>
          <div className="flex w-full flex-1 items-center justify-center">
            <div className="flex size-[150px] items-center justify-center rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-faint)]">
              {loadingLink ? (
                <Spinner size="md" aria-label={tp.pro_generating} />
              ) : (
                <QrCode size={120} aria-hidden="true" />
              )}
            </div>
          </div>
          <button
            type="button"
            className="flex items-center gap-1.5 text-[13px] font-semibold text-[var(--color-text-strong)] transition hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
          >
            {t.qr_download}
          </button>
        </div>
      </div>

      {/* Email directo */}
      <div className="flex w-full flex-col gap-2.5">
        <p className="text-sm font-semibold text-[var(--color-text-strong)]">{t.email_label}</p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Input
            type="email"
            value={email}
            onChange={(e) => onEmailChange(e.target.value)}
            placeholder={t.email_placeholder}
            className="flex-1 rounded-[var(--radius-lg)] bg-[var(--color-surface)]"
            disabled={emailStatus === 'sending'}
          />
          <Button
            type="button"
            variant="primary"
            onClick={onSendEmail}
            loading={emailStatus === 'sending'}
            disabled={!email.trim()}
            eventId="onboarding.pro.invite.send"
            className="rounded-[var(--radius-lg)]"
            iconRight={
              emailStatus === 'sent' ? (
                <Check size={16} aria-hidden="true" />
              ) : (
                <Send size={16} aria-hidden="true" />
              )
            }
          >
            {emailStatus === 'sent' ? t.email_sent : t.email_send}
          </Button>
        </div>
      </div>

      {/* Cómo funciona */}
      <div className="flex w-full items-center gap-3.5 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] px-6 py-5">
        {t.how_steps.map((step, i) => (
          <div key={step.title} className="flex flex-1 items-center gap-3">
            <span
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)] font-[family-name:var(--font-display)] text-sm font-[number:var(--text-title-h1-weight)] text-[var(--color-on-primary)]"
              aria-hidden="true"
            >
              {i + 1}
            </span>
            <div className="flex flex-col gap-px">
              <p className="font-[family-name:var(--font-display)] text-[13.5px] font-[number:var(--text-title-h1-weight)] text-[var(--color-text-strong)]">
                {step.title}
              </p>
              <p className="text-[12px] text-[var(--color-text-muted)]">{step.body}</p>
            </div>
            {i < t.how_steps.length - 1 && (
              <ArrowRight
                size={20}
                className="ml-auto hidden shrink-0 text-[var(--color-text-faint)] lg:block"
                aria-hidden="true"
              />
            )}
          </div>
        ))}
      </div>

      {/* Invitar luego */}
      <div className="flex w-full items-center justify-between gap-3 rounded-[var(--radius-lg)] bg-[var(--color-surface-muted)] px-5 py-4">
        <div className="flex flex-col gap-0.5">
          <p className="font-[family-name:var(--font-display)] text-sm font-[number:var(--text-title-h1-weight)] text-[var(--color-text-strong)]">
            {t.later_title}
          </p>
          <p className="text-[13px] text-[var(--color-text-muted)]">{t.later_body}</p>
        </div>
        <span className="hidden shrink-0 text-[13px] font-semibold text-[var(--color-text-strong)] sm:block">
          {t.later_remind}
        </span>
      </div>
    </ProWizardShell>
  );
}

function ShareButton({
  icon,
  label,
  disabled,
}: {
  icon: ReactNode;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      className="inline-flex items-center justify-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--color-border)] bg-[var(--color-surface)] py-2.5 text-[13px] font-semibold text-[var(--color-text-strong)] transition hover:bg-[var(--color-surface-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] disabled:opacity-50"
    >
      {icon}
      {label}
    </button>
  );
}
