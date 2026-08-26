'use client';

import { ROUTES } from '@/lib/routes/gen';
// RegisterContainer — wiring de /register (paso 1 wizard registro).
//
// useTypedForm + mutation register + handlers SSO + email status onBlur.
// View incluye su propio shell v2 (rebrandeo 2026-06-01) — sin AuthSplitShell wrap.
//
// TV-176 (split inicial) + branding v2 (2026-06-01).

import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { useEffect, useRef, useState } from 'react';

import { normalizeApiError } from '@/lib/api/api-error';
import { useRegisterStore } from '@/lib/auth/register-store';
import { REGISTER_DICTIONARIES } from '@/lib/i18n/dictionaries/register';
import { useDict, useLocale } from '@/lib/i18n/provider';
import { useTypedForm } from '@/shared/forms';

import {
  type AuthEmailStatus,
  type AuthInitialIntent,
  type AuthSsoProvider,
  authEmailStatusRequest,
  ssoStartRequest,
} from '../api/contracts';
import { useRegisterMutation } from '../api/queries';
import { RegisterFormSchema, type RegisterFormValues } from './register-schema';
import {
  type RegisterEmailStatusState,
  type RegisterErrorKind,
  RegisterView,
} from './register-view';
import { SsoRedirectView } from './sso-redirect-view';

export function RegisterContainer() {
  const router = useLocalizedRouter();
  const t = useDict(REGISTER_DICTIONARIES);
  const { locale } = useLocale();
  const { setAfterRegister } = useRegisterStore();

  // El intent (Deportista/Pro/Empresa) se elige en el Paso 2 ("¿Cuál es tu
  // enfoque?"), NO aquí. Todos nacen athlete (RN-A-000); el query ?intent= sólo
  // preselecciona el Paso 2 más adelante.
  const initialIntent: AuthInitialIntent = 'athlete';
  const [ssoLoading, setSsoLoading] = useState<AuthSsoProvider | null>(null);
  const [errorKind, setErrorKind] = useState<RegisterErrorKind>(null);
  const [errorMessage, setErrorMessage] = useState<string | undefined>();
  const [emailStatus, setEmailStatus] = useState<RegisterEmailStatusState>(null);
  const emailCheckSeq = useRef(0);

  const registerMutation = useRegisterMutation({
    onSuccess: (response, vars) => {
      setAfterRegister({
        email: response.email,
        user_id: response.user_id,
        username: vars.username ?? '',
        initial_intent: initialIntent,
        verification_code: response.verification_code,
      });
      // Flujo: registro (1) → bienvenida/intent (2) → verificación email (3) → dashboard.
      router.push(ROUTES.auth.signUp.welcome());
    },
  });

  const formApi = useTypedForm({
    schema: RegisterFormSchema,
    eventId: 'auth.register.submit',
    mode: 'onTouched',
    defaultValues: {
      full_name: '',
      email: '',
      password: '',
      confirm_password: '',
      birth_date: '',
      guardian_email: '',
    },
    onSubmit: async (values) => {
      setErrorKind(null);
      setErrorMessage(undefined);
      try {
        await registerMutation.mutateAsync({
          email: values.email,
          password: values.password,
          password_confirm: values.password,
          full_name: values.full_name,
          username: values.full_name,
          birth_date: values.birth_date,
          guardian_email: values.guardian_email ? values.guardian_email : undefined,
          accepted_terms: true,
          accepted_privacy: true,
          marketing_opt_in: false,
          initial_intent: initialIntent,
          locale,
        });
      } catch (err) {
        const apiError = await normalizeApiError(err);
        if (apiError.fieldErrors) {
          for (const [field, messages] of Object.entries(apiError.fieldErrors)) {
            const message = messages[0];
            if (!message) continue;
            if (field === 'email' || field === 'password') {
              formApi.setError(field as keyof RegisterFormValues, {
                type: 'server',
                message,
              });
            } else if (field === 'username' || field === 'full_name') {
              formApi.setError('full_name', { type: 'server', message });
            }
          }
        }
        if (
          apiError.code === 'duplicate_email' ||
          apiError.status === 409 ||
          apiError.code === 'email_already_registered'
        ) {
          if (emailStatus?.status === 'pending_verification') {
            router.push(`${ROUTES.auth.signUp.verify()}?email=${encodeURIComponent(values.email)}`);
            return;
          }
          setErrorKind('email_exists');
          return;
        }
        setErrorKind('generic');
        setErrorMessage(apiError.message || t.step1.error_generic_body);
      }
    },
  });

  // Re-valida confirm_password cuando password cambia y el campo ya fue tocado.
  useEffect(() => {
    const { unsubscribe } = formApi.watch((_, { name }) => {
      if (name === 'password' && formApi.getFieldState('confirm_password').isTouched) {
        void formApi.trigger('confirm_password');
      }
    });
    return unsubscribe;
  }, [formApi]);

  async function handleEmailBlur(value: string) {
    const trimmed = value.trim().toLowerCase();
    if (!trimmed || !/^\S+@\S+\.\S+$/.test(trimmed)) {
      setEmailStatus(null);
      return;
    }
    const seq = ++emailCheckSeq.current;
    setEmailStatus({ status: null, checking: true });
    try {
      const res: AuthEmailStatus = await authEmailStatusRequest(trimmed);
      if (seq !== emailCheckSeq.current) return;
      setEmailStatus({ status: res.status, checking: false });
    } catch {
      if (seq !== emailCheckSeq.current) return;
      setEmailStatus(null);
    }
  }

  function handleEmailChangeReset() {
    if (emailStatus) setEmailStatus(null);
  }

  function handleEmailPendingContinue(email: string) {
    router.push(`${ROUTES.auth.signUp.verify()}?email=${encodeURIComponent(email)}`);
  }

  const ssoCancelledRef = useRef(false);

  async function handleSso(provider: AuthSsoProvider) {
    setSsoLoading(provider);
    ssoCancelledRef.current = false;
    try {
      const { redirectUrl } = await ssoStartRequest({
        provider,
        intent: 'register',
        returnTo: buildSsoCallbackUrl(ROUTES.auth.signUp.sso()),
      });
      if (ssoCancelledRef.current) return; // el usuario pulsó Cancelar mientras tanto
      window.location.href = redirectUrl;
    } catch (error) {
      const apiError = await normalizeApiError(error);
      setErrorKind('generic');
      setErrorMessage(apiError.message || t.step1.error_generic_body);
      setSsoLoading(null);
    }
  }

  function handleSsoCancel() {
    ssoCancelledRef.current = true;
    setSsoLoading(null);
  }

  // Mientras sale hacia el proveedor OAuth se muestra el interstitial
  // "Conectando con {provider}" (Figma 9397:42); si el start falla, handleSso
  // resetea ssoLoading y se vuelve al form con el error visible.
  if (ssoLoading) {
    return <SsoRedirectView provider={ssoLoading} onCancel={handleSsoCancel} />;
  }

  return (
    <RegisterView
      formApi={formApi}
      emailStatus={emailStatus}
      ssoLoading={ssoLoading}
      submitting={registerMutation.isPending || formApi.formState.isSubmitting}
      errorKind={errorKind}
      errorMessage={errorMessage}
      onEmailBlur={handleEmailBlur}
      onEmailChangeReset={handleEmailChangeReset}
      onEmailPendingContinue={handleEmailPendingContinue}
      onSsoClick={handleSso}
      onSubmit={formApi.submit}
    />
  );
}

function buildSsoCallbackUrl(callbackPath: string): string {
  if (typeof window === 'undefined') {
    return callbackPath;
  }

  return new URL(callbackPath, window.location.origin).toString();
}
