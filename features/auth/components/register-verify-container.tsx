// RegisterVerifyContainer — wiring de /register/verify (paso 2 wizard registro).
//
// Lee email del register store; valida OTP 6 dígitos; en éxito hace login y empuja
// a /register/welcome. Envuelve el view con AuthSplitShell (legacy, pendiente
// migración en TV-552).
//
// TV-178 — Fase 2A migración UI auth.

'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { AuthSplitShell } from '@/components/auth/auth-split-shell';
import { normalizeApiError } from '@/lib/api/api-error';
import { useRegisterStore } from '@/lib/auth/register-store';
import { useAuthStore } from '@/lib/auth/store';
import { REGISTER_DICTIONARIES, tInterpolate } from '@/lib/i18n/dictionaries/register';
import { useDict } from '@/lib/i18n/provider';

import { useResendVerificationMutation, useVerifyEmailMutation } from '../api/queries';
import { RegisterVerifyView } from './register-verify-view';

export function RegisterVerifyContainer() {
  const router = useRouter();
  const t = useDict(REGISTER_DICTIONARIES);
  const { email, verification_code, reset } = useRegisterStore();
  const login = useAuthStore((s) => s.login);

  const [code, setCode] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | undefined>();
  const [successMessage, setSuccessMessage] = useState<string | undefined>();
  const [resendError, setResendError] = useState<string | undefined>();
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  useEffect(() => {
    if (!email) router.replace('/register');
  }, [email, router]);

  const verifyMutation = useVerifyEmailMutation({
    onSuccess: (response) => {
      if (!email) return;
      login(email, response.access_token, response.session_id);
      router.push('/register/welcome');
    },
    onError: async (err) => {
      const apiError = await normalizeApiError(err);
      const expired =
        apiError.status === 410 ||
        apiError.code === 'code_expired' ||
        apiError.code === 'token_expired';
      setErrorMessage(expired ? t.step2.error_expired : t.step2.error_invalid);
      setCode('');
    },
  });

  const resendMutation = useResendVerificationMutation({
    onSuccess: (response) => {
      setCooldownSeconds(response.cooldown_seconds);
      setSuccessMessage('Nuevo código enviado');
      const tick = setInterval(() => {
        setCooldownSeconds((prev) => {
          if (prev <= 1) {
            clearInterval(tick);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    },
    onError: async (err) => {
      const apiError = await normalizeApiError(err);
      if (apiError.retryAfterSeconds) setCooldownSeconds(apiError.retryAfterSeconds);
      const retryMessage = apiError.retryAfterSeconds
        ? `Espera ${apiError.retryAfterSeconds}s antes de volver a intentarlo.`
        : null;
      setResendError(retryMessage || apiError.message || 'No hemos podido reenviar el código.');
    },
  });

  function submit() {
    if (!email || code.length !== 6) return;
    setErrorMessage(undefined);
    setSuccessMessage(undefined);
    verifyMutation.mutate({ email, code });
  }

  function resend() {
    if (!email || cooldownSeconds > 0) return;
    setSuccessMessage(undefined);
    setResendError(undefined);
    resendMutation.mutate({ email });
  }

  if (!email) return null;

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
          className="text-[14px] font-semibold text-[var(--color-primary)] underline-offset-4 hover:underline"
          data-component-id="CMP-R002.C007-AUTH-ChangeEmail-top"
        >
          {t.step2.change_email}
        </Link>
      }
    >
      <RegisterVerifyView
        email={email}
        code={code}
        errorMessage={errorMessage}
        successMessage={successMessage}
        resendError={resendError}
        hintCode={verification_code ?? undefined}
        cooldownSeconds={cooldownSeconds}
        submitting={verifyMutation.isPending}
        resending={resendMutation.isPending}
        texts={{
          title: t.step2.title,
          subtitleA: t.step2.subtitle_a,
          subtitleB: t.step2.subtitle_b,
          submit: t.step2.submit,
          submitLoading: t.step2.submit_loading,
          resend: t.step2.resend,
          resendCooldown: (seconds) => tInterpolate(t.step2.resend_cooldown, { seconds }),
          changeEmail: t.step2.change_email,
          errorInvalid: t.step2.error_invalid,
          errorExpired: t.step2.error_expired,
        }}
        onCodeChange={setCode}
        onSubmit={submit}
        onResend={resend}
        onChangeEmail={reset}
      />
    </AuthSplitShell>
  );
}
