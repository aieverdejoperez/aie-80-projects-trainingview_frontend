'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { OtpInput } from '@/components/ui/otp-input';
import {
  resendVerificationRequest,
  verifyEmailRequest,
} from '@/lib/api/contracts/auth.contract';
import { useAuthStore } from '@/lib/auth/store';
import { useRegisterStore } from '@/lib/auth/register-store';

// CMP-R01.C08-AUTH-VerifyEmailForm — enter 6-digit code + resend with cooldown.

export function VerifyEmailForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const login = useAuthStore((s) => s.login);
  const { email: storeEmail, reset, setAfterRegister } = useRegisterStore();
  // §2.1 SÍNTESIS — si llegamos via reentry temporal con ?email=, hidratar store
  const queryEmail = searchParams.get('email');
  const email = storeEmail ?? queryEmail;
  useEffect(() => {
    if (!storeEmail && queryEmail) {
      setAfterRegister({
        email: queryEmail,
        user_id: 'reentry-temp',
        verification_expires_at: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
        full_name: null,
        initial_intent: null,
        applied_promo: null,
      });
    }
  }, [storeEmail, queryEmail, setAfterRegister]);

  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorKind, setErrorKind] = useState<'invalid' | 'expired' | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (!email) router.replace('/register');
  }, [email, router]);

  async function submit(value: string) {
    if (!email) return;
    setSubmitting(true);
    setErrorKind(null);
    try {
      const response = await verifyEmailRequest({ email, code: value });
      login(response.user.email);
      reset();
      router.push('/inicio');
      router.refresh();
    } catch (e) {
      const msg = (e as { message?: string })?.message ?? '';
      setErrorKind(msg.includes('410') ? 'expired' : 'invalid');
      setCode('');
    } finally {
      setSubmitting(false);
    }
  }

  async function resend() {
    if (!email || cooldown > 0) return;
    setResending(true);
    try {
      const response = await resendVerificationRequest({ email });
      setCooldown(response.cooldown_seconds);
      const tick = setInterval(() => {
        setCooldown((prev) => {
          if (prev <= 1) {
            clearInterval(tick);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } finally {
      setResending(false);
    }
  }

  if (!email) return null;

  return (
    <div className="flex flex-col gap-5" data-component-id="CMP-R01.C08-AUTH-VerifyEmailForm">
      <p className="text-center text-[13.5px] text-[color:var(--color-text-muted)]">
        Te hemos enviado un código de 6 dígitos a{' '}
        <span className="font-semibold text-[color:var(--color-text-strong)]">{email}</span>.
      </p>

      {errorKind === 'expired' && (
        <Alert tone="warn" title="Código caducado">
          Este código ya no es válido. Solicita uno nuevo con el botón "Reenviar código".
        </Alert>
      )}
      {errorKind === 'invalid' && (
        <Alert tone="danger" title="Código incorrecto">
          Revisa los 6 dígitos enviados a tu email e introdúcelos de nuevo.
        </Alert>
      )}

      <div className="flex justify-center">
        <OtpInput
          value={code}
          onChange={setCode}
          onComplete={submit}
          autoFocus
          invalid={!!errorKind}
          disabled={submitting}
        />
      </div>

      <Button
        type="button"
        full
        disabled={code.length !== 6 || submitting}
        onClick={() => submit(code)}
      >
        {submitting ? 'Verificando…' : 'Verificar email'}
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
