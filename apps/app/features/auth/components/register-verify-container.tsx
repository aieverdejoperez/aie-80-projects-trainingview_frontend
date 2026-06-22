'use client';

import { ROUTES } from '@/lib/routes/gen';
// RegisterVerifyContainer — wiring de /register/verify (paso 2 wizard registro).
//
// Lee email del register store; valida OTP 6 dígitos; en éxito hace login y
// empuja a /register/welcome. El view (RegisterVerifyView) ya incluye su propio
// shell v2 responsive — sin wrapper AuthSplitShell.
//
// TV-178 (split inicial) + branding v2 (2026-06-02).

import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { useEffect, useRef, useState } from 'react';

import { normalizeApiError } from '@/lib/api/api-error';
import { useRegisterStore } from '@/lib/auth/register-store';
import { useAuthStore } from '@/lib/auth/store';
import { REGISTER_DICTIONARIES, tInterpolate } from '@/lib/i18n/dictionaries/register';
import { useDict } from '@/lib/i18n/provider';

import { useResendVerificationMutation, useVerifyEmailMutation } from '../api/queries';
import { RegisterVerifyView } from './register-verify-view';

export function RegisterVerifyContainer() {
  const router = useLocalizedRouter();
  const t = useDict(REGISTER_DICTIONARIES);
  const { email, verification_code, reset, initial_intent } = useRegisterStore();
  const login = useAuthStore((s) => s.login);

  const [code, setCode] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | undefined>();
  const [successMessage, setSuccessMessage] = useState<string | undefined>();
  const [resendError, setResendError] = useState<string | undefined>();
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const cooldownTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!email) router.replace(ROUTES.auth.signUp());
  }, [email, router]);

  // Limpia el intervalo de cooldown al desmontar (evita setState tras unmount).
  useEffect(() => {
    return () => {
      if (cooldownTimerRef.current) clearInterval(cooldownTimerRef.current);
    };
  }, []);

  function startCooldown(seconds: number) {
    if (cooldownTimerRef.current) clearInterval(cooldownTimerRef.current);
    setCooldownSeconds(seconds);
    cooldownTimerRef.current = setInterval(() => {
      setCooldownSeconds((prev) => {
        if (prev <= 1) {
          if (cooldownTimerRef.current) clearInterval(cooldownTimerRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }

  const verifyMutation = useVerifyEmailMutation({
    onSuccess: (response) => {
      if (!email) return;
      login(email, response.access_token, response.session_id);
      // Tras verificar el email → al wizard de onboarding para configurar la
      // cuenta (no directo al dashboard). Ramifica por el intent elegido en
      // el paso "bienvenida": pro → R005, business → R006, atleta → R004.
      const dest =
        initial_intent === 'pro'
          ? ROUTES.onboarding.pro()
          : initial_intent === 'business'
            ? ROUTES.onboarding.business()
            : ROUTES.onboarding.welcome();
      router.push(dest);
      router.refresh();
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
      setSuccessMessage('Nuevo código enviado');
      startCooldown(response.cooldown_seconds);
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
    // Al reenviar el código se limpia el error del intento anterior (TV-754): el
    // mensaje de error quedaba colgado mientras se espera el nuevo código.
    setErrorMessage(undefined);
    setSuccessMessage(undefined);
    setResendError(undefined);
    resendMutation.mutate({ email });
  }

  if (!email) return null;

  return (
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
  );
}
