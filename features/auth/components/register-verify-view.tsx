// RegisterVerifyView — presentación pura del paso 2 del wizard registro
// (verificación email con OTP 6 dígitos + resend cooldown).
//
// El contenedor envuelve este view con AuthSplitShell + i18n. El view es solo
// el contenido del card: icon plate + título + OTP + alerts + CTA + secondary.
// NO importa `api/` (regla B8).
//
// Parte de TV-178 — Fase 2A migración UI auth.

'use client';

import { Mail } from 'lucide-react';
import Link from 'next/link';

import { Alert, Button, OtpInput, Text } from '@/shared/ui';

export interface RegisterVerifyViewProps {
  email: string;
  code: string;
  errorMessage?: string;
  successMessage?: string;
  resendError?: string;
  hintCode?: string;
  cooldownSeconds: number;
  submitting: boolean;
  resending: boolean;
  texts: RegisterVerifyTexts;
  onCodeChange: (value: string) => void;
  onSubmit: () => void;
  onResend: () => void;
  onChangeEmail: () => void;
}

export interface RegisterVerifyTexts {
  title: string;
  subtitleA: string;
  subtitleB: string;
  submit: string;
  submitLoading: string;
  resend: string;
  resendCooldown: (seconds: number) => string;
  changeEmail: string;
  errorInvalid: string;
  errorExpired: string;
}

export function RegisterVerifyView(props: RegisterVerifyViewProps) {
  const {
    email,
    code,
    errorMessage,
    successMessage,
    resendError,
    hintCode,
    cooldownSeconds,
    submitting,
    resending,
    texts,
    onCodeChange,
    onSubmit,
    onResend,
    onChangeEmail,
  } = props;

  return (
    <>
      <div className="mb-6 flex flex-col items-center gap-4 text-center">
        <div className="relative">
          <span
            aria-hidden="true"
            className="absolute inset-0 -m-2 rounded-full"
            style={{
              background:
                'radial-gradient(circle, color-mix(in oklch, var(--color-primary) 18%, transparent), transparent 70%)',
            }}
          />
          <span
            className="relative flex h-14 w-14 items-center justify-center rounded-full"
            style={{
              background:
                'linear-gradient(135deg, var(--color-primary), var(--color-primary-deep))',
            }}
          >
            <Mail size={24} className="text-white" aria-hidden="true" />
          </span>
        </div>

        <div className="flex flex-col gap-1">
          <Text as="h1" size="2xl" weight="bold" tone="strong" family="display" align="center">
            {texts.title}
          </Text>
          <Text size="sm" tone="muted" align="center">
            {texts.subtitleA}{' '}
            <span className="font-semibold text-[var(--color-text-strong)]">{email}</span>
            {texts.subtitleB}
          </Text>
        </div>
      </div>

      {errorMessage && (
        <Alert tone="danger" className="mb-4">
          {errorMessage}
        </Alert>
      )}

      {successMessage && (
        <Alert tone="success" className="mb-4" title={successMessage}>
          Revisa tu bandeja de entrada. Podrás volver a solicitarlo cuando termine el tiempo de
          espera.
        </Alert>
      )}

      {resendError && (
        <Alert tone="danger" className="mb-4">
          {resendError}
        </Alert>
      )}

      <div
        className="flex flex-col gap-5"
        data-component-id="CMP-R002.C007-AUTH-VerifyForm"
        aria-busy={submitting || undefined}
      >
        {hintCode && (
          <Alert tone="info" className="mb-1">
            Código de prueba: <span className="font-semibold">{hintCode}</span>
          </Alert>
        )}

        <div className="flex justify-center">
          <OtpInput
            value={code}
            onChange={onCodeChange}
            onComplete={onSubmit}
            autoFocus
            invalid={Boolean(errorMessage)}
            disabled={submitting}
          />
        </div>

        <Button
          type="button"
          variant="primary"
          size="lg"
          fullWidth
          eventId="auth.register.verify_email"
          loading={submitting}
          disabled={code.length !== 6}
          onClick={onSubmit}
        >
          {submitting ? texts.submitLoading : texts.submit}
        </Button>

        <div className="flex flex-col items-center gap-2 text-[13px]">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            eventId="auth.register.resend_code"
            disabled={cooldownSeconds > 0 || resending}
            onClick={onResend}
          >
            {cooldownSeconds > 0 ? texts.resendCooldown(cooldownSeconds) : texts.resend}
          </Button>
          <Link
            href="/register"
            onClick={onChangeEmail}
            className="text-[var(--color-text-muted)] underline-offset-4 hover:text-[var(--color-text-strong)] hover:underline"
            data-component-id="CMP-R002.C007-AUTH-ChangeEmail-bottom"
          >
            {texts.changeEmail}
          </Link>
        </div>
      </div>
    </>
  );
}
