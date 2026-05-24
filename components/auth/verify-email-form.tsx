'use client';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { OtpInput } from '@/components/ui/otp-input';
import { resendVerificationRequest, verifyEmailRequest } from '@/features/auth/api/contracts';
import { normalizeApiError } from '@/lib/api/api-error';
import { useRegisterStore } from '@/lib/auth/register-store';
import { useAuthStore } from '@/lib/auth/store';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

// CMP-R01.C08-AUTH-VerifyEmailForm — enter 6-digit code + resend with cooldown.

export function VerifyEmailForm() {
  const router = useRouter();
  const { email } = useRegisterStore();
  const login = useAuthStore((s) => s.login);
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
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
      router.push('/register/welcome');
      router.refresh();
    } catch (err) {
      const apiError = await normalizeApiError(err);
      setError(
        apiError.status === 410 ||
          apiError.code === 'code_expired' ||
          apiError.code === 'token_expired'
          ? 'Código caducado. Solicita uno nuevo.'
          : apiError.message || 'Código incorrecto o caducado. Revisa tu email.',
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

  return (
    <div className="flex flex-col gap-5" data-component-id="CMP-R01.C08-AUTH-VerifyEmailForm">
      {successMessage && (
        <Alert tone="success" title={successMessage}>
          Revisa tu bandeja de entrada. Puedes solicitar otro código cuando termine el temporizador.
        </Alert>
      )}

      {resendError && <Alert tone="danger">{resendError}</Alert>}

      <p className="text-center text-[13.5px] text-[color:var(--color-text-muted)]">
        Te hemos enviado un código de 6 dígitos a{' '}
        <span className="font-semibold text-[color:var(--color-text-strong)]">{email}</span>.
      </p>

      {error && (
        <Alert
          tone="danger"
          title={error.includes('caducado') ? 'Código caducado' : 'Código incorrecto'}
        >
          {error}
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

      <Button
        type="button"
        full
        disabled={code.length !== 6 || submitting}
        onClick={() => submit(code)}
      >
        {submitting ? 'Verificando...' : 'Verificar email'}
      </Button>

      <div className="flex flex-col items-center gap-1 text-[13px]">
        <button
          type="button"
          onClick={resend}
          disabled={cooldown > 0 || resending}
          className="font-medium text-[color:var(--color-primary)] hover:underline disabled:cursor-not-allowed disabled:text-[color:var(--color-text-muted)] disabled:no-underline"
        >
          {cooldown > 0 ? `Reenviar en ${cooldown}s` : 'Reenviar código'}
        </button>
        <Link href="/register" className="text-[color:var(--color-text-muted)] hover:underline">
          Cambiar email
        </Link>
      </div>
    </div>
  );
}
