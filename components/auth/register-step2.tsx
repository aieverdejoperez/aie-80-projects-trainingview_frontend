'use client';

import { Alert } from '@/components/ui/alert';
import { OtpInput } from '@/components/ui/otp-input';
import { resendVerificationRequest, verifyEmailRequest } from '@/features/auth/api/contracts';
import { normalizeApiError } from '@/lib/api/api-error';
import { useRegisterStore } from '@/lib/auth/register-store';
import { useAuthStore } from '@/lib/auth/store';
import { REGISTER_DICTIONARIES, tInterpolate } from '@/lib/i18n/dictionaries/register';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import { Mail } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AuthSplitShell } from './auth-split-shell';

// CMP-R002.C007-AUTH-RegisterStep2 — Email verification (6-digit OTP).
// Reemplaza R01.C08 wrapped en AuthCard 480px por el split-screen consistente.
// Mock: cualquier código != "000000" → success.

export function RegisterStep2() {
  const router = useRouter();
  const t = useDict(REGISTER_DICTIONARIES);
  const { email, username, verification_code, reset } = useRegisterStore();
  const login = useAuthStore((s) => s.login);
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<'invalid' | 'expired' | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [resendError, setResendError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (!email) router.replace('/register');
  }, [email, router]);

  async function submit(value: string) {
    if (!email) return;
    setSubmitting(true);
    setError(null);
    setSuccessMessage(null);
    try {
      const response = await verifyEmailRequest({ email, code: value });
      login(email, response.access_token, response.session_id);
      // No reset — Step 3 (welcome) lee `email` y `username` del store.
      router.push('/register/welcome');
    } catch (err) {
      const apiError = await normalizeApiError(err);
      setError(
        apiError.status === 410 ||
          apiError.code === 'code_expired' ||
          apiError.code === 'token_expired'
          ? 'expired'
          : 'invalid',
      );
      setCode('');
    } finally {
      setSubmitting(false);
    }
  }

  async function resend() {
    if (!email || cooldown > 0) return;
    setResending(true);
    setSuccessMessage(null);
    setResendError(null);
    try {
      const response = await resendVerificationRequest({ email });
      setCooldown(response.cooldown_seconds);
      setSuccessMessage('Nuevo código enviado');
      const tick = setInterval(() => {
        setCooldown((prev) => {
          if (prev <= 1) {
            clearInterval(tick);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } catch (err) {
      const apiError = await normalizeApiError(err);
      if (apiError.retryAfterSeconds) {
        setCooldown(apiError.retryAfterSeconds);
      }
      const retryMessage = apiError.retryAfterSeconds
        ? `Espera ${apiError.retryAfterSeconds}s antes de volver a intentarlo.`
        : null;
      setResendError(retryMessage || apiError.message || 'No hemos podido reenviar el código.');
    } finally {
      setResending(false);
    }
  }

  if (!email) return null;

  // Suppress unused warning — username disponible para futura personalización del subtitle
  void username;

  return (
    <AuthSplitShell
      pageId="PAGE-R002.C007-register-verify-email"
      figmaFrame="R002.C007"
      variant="register"
      step={2}
      cardComponentId="CMP-R002.C007-AUTH-VerifyCard"
      topBarRight={
        <Link
          href="/register"
          className="text-[14px] font-semibold text-[color:var(--color-primary)] underline-offset-4 hover:underline"
          data-component-id="CMP-R002.C007-AUTH-ChangeEmail-top"
        >
          {t.step2.change_email}
        </Link>
      }
    >
      <div className="mb-6 flex flex-col items-center gap-4 text-center">
        {/* Icon plate — Mail con accent halo */}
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
          <h1 className="font-[family-name:var(--font-display)] text-[26px] font-bold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
            {t.step2.title}
          </h1>
          <p className="text-[14px] leading-relaxed text-[color:var(--color-text-muted)]">
            {t.step2.subtitle_a}{' '}
            <span className="font-semibold text-[color:var(--color-text-strong)]">{email}</span>
            {t.step2.subtitle_b}
          </p>
        </div>
      </div>

      {error && (
        <Alert tone="danger" className="mb-4">
          {error === 'expired' ? t.step2.error_expired : t.step2.error_invalid}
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

      <div className="flex flex-col gap-5" data-component-id="CMP-R002.C007-AUTH-VerifyForm">
        {verification_code && (
          <Alert tone="info" className="mb-1">
            Código de prueba: <span className="font-semibold">{verification_code}</span>
          </Alert>
        )}

        <div className="flex justify-center">
          <OtpInput
            value={code}
            onChange={setCode}
            onComplete={submit}
            autoFocus
            invalid={!!error}
            disabled={submitting}
          />
        </div>

        <button
          type="button"
          onClick={() => submit(code)}
          disabled={code.length !== 6 || submitting}
          className={cn(
            'inline-flex h-12 w-full items-center justify-center rounded-[var(--radius-md)] bg-[color:var(--color-primary)] text-[15px] font-semibold text-white transition',
            'shadow-[var(--shadow-cta)] hover:bg-[color:var(--color-primary-deep)] hover:-translate-y-px active:translate-y-0',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]',
            'disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:translate-y-0',
          )}
          data-component-id="CMP-R002.C007-AUTH-SubmitButton"
        >
          {submitting ? t.step2.submit_loading : t.step2.submit}
        </button>

        <div className="flex flex-col items-center gap-2 text-[13px]">
          <button
            type="button"
            onClick={resend}
            disabled={cooldown > 0 || resending}
            className="font-semibold text-[color:var(--color-primary)] underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:text-[color:var(--color-text-muted)] disabled:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
            data-component-id="CMP-R002.C007-AUTH-ResendButton"
          >
            {cooldown > 0
              ? tInterpolate(t.step2.resend_cooldown, { seconds: cooldown })
              : t.step2.resend}
          </button>
          <Link
            href="/register"
            onClick={() => reset()}
            className="text-[color:var(--color-text-muted)] underline-offset-4 hover:text-[color:var(--color-text-strong)] hover:underline"
            data-component-id="CMP-R002.C007-AUTH-ChangeEmail-bottom"
          >
            {t.step2.change_email}
          </Link>
        </div>
      </div>
    </AuthSplitShell>
  );
}
