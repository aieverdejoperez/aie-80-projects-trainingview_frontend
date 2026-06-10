'use client';

import { ROUTES } from '@/lib/routes/gen';
// RegisterContainer — wiring de /register (paso 1 wizard registro).
//
// useTypedForm + mutation register + handlers SSO + email status onBlur.
// View incluye su propio shell v2 (rebrandeo 2026-06-01) — sin AuthSplitShell wrap.
//
// TV-176 (split inicial) + branding v2 (2026-06-01).

import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { useSearchParams } from 'next/navigation';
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
import type { AppliedPromo } from './promo-toggle';
import { RegisterFormSchema, type RegisterFormValues } from './register-schema';
import {
  type RegisterEmailStatusState,
  type RegisterErrorKind,
  type RegisterTexts,
  RegisterView,
} from './register-view';
import { SsoRedirectView } from './sso-redirect-view';

export function RegisterContainer() {
  const router = useLocalizedRouter();
  const searchParams = useSearchParams();
  const t = useDict(REGISTER_DICTIONARIES);
  const { locale } = useLocale();
  const { setAfterRegister, setInitialIntent, setAppliedPromo } = useRegisterStore();

  const [intent, setIntent] = useState<AuthInitialIntent>('athlete');
  const [appliedPromo, setLocalPromo] = useState<AppliedPromo | null>(null);
  const [ssoLoading, setSsoLoading] = useState<AuthSsoProvider | null>(null);
  const [errorKind, setErrorKind] = useState<RegisterErrorKind>(null);
  const [errorMessage, setErrorMessage] = useState<string | undefined>();
  const [emailStatus, setEmailStatus] = useState<RegisterEmailStatusState>(null);
  const emailCheckSeq = useRef(0);

  useEffect(() => {
    const queryIntent = searchParams.get('intent');
    if (queryIntent === 'athlete' || queryIntent === 'pro' || queryIntent === 'business') {
      setIntent(queryIntent);
    }
  }, [searchParams]);

  const registerMutation = useRegisterMutation({
    onSuccess: (response, vars) => {
      setInitialIntent(intent);
      setAppliedPromo(appliedPromo);
      setAfterRegister({
        email: response.email,
        user_id: response.user_id,
        username: vars.username ?? '',
        initial_intent: intent,
        applied_promo: appliedPromo,
        verification_code: response.verification_code,
      });
      router.push(ROUTES.auth.signUp.verify());
    },
  });

  const formApi = useTypedForm({
    schema: RegisterFormSchema,
    eventId: 'auth.register.submit',
    defaultValues: {
      username: '',
      email: '',
      password: '',
      password_confirm: '',
      accepted_terms: false,
      accepted_privacy: false,
      marketing_opt_in: false,
    },
    onSubmit: async (values) => {
      setErrorKind(null);
      setErrorMessage(undefined);
      try {
        await registerMutation.mutateAsync({
          email: values.email,
          password: values.password,
          password_confirm: values.password_confirm,
          username: values.username,
          accepted_terms: true,
          accepted_privacy: true,
          marketing_opt_in: values.marketing_opt_in,
          initial_intent: intent,
          coupon_code: appliedPromo?.type === 'coupon' ? appliedPromo.label : undefined,
          license_code: appliedPromo?.type === 'license' ? appliedPromo.label : undefined,
          locale,
        });
      } catch (err) {
        const apiError = await normalizeApiError(err);
        if (apiError.fieldErrors) {
          for (const [field, messages] of Object.entries(apiError.fieldErrors)) {
            const message = messages[0];
            if (!message) continue;
            if (
              field === 'username' ||
              field === 'email' ||
              field === 'password' ||
              field === 'password_confirm' ||
              field === 'accepted_terms' ||
              field === 'accepted_privacy'
            ) {
              formApi.setError(field as keyof RegisterFormValues, { type: 'server', message });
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
      const { redirect_url } = await ssoStartRequest({
        provider,
        intent: 'register',
        initial_intent: intent,
      });
      if (ssoCancelledRef.current) return; // el usuario pulsó Cancelar mientras tanto
      window.location.href = redirect_url;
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

  const texts: RegisterTexts = {
    title: t.step1.title,
    intentAthlete: t.step1.intent_athlete,
    intentPro: t.step1.intent_pro,
    intentBusiness: t.step1.intent_business,
    ssoGoogle: t.step1.sso_google,
    ssoApple: t.step1.sso_apple,
    ssoMicrosoft: t.step1.sso_microsoft,
    ssoFacebook: t.step1.sso_facebook,
    divider: t.step1.divider,
    emailExists: t.step1.email_exists,
    errorGenericTitle: t.step1.error_generic_title,
    errorGenericBody: t.step1.error_generic_body,
    usernameLabel: t.step1.name_label,
    usernamePlaceholder: t.step1.name_placeholder,
    usernameInvalid: t.step1.name_invalid,
    emailLabel: t.step1.email_label,
    emailPlaceholder: t.step1.email_placeholder,
    emailInvalid: t.step1.email_invalid,
    emailAvailable: 'Email disponible · puedes continuar.',
    emailPendingBody: 'Ya empezaste el registro pero falta validar el email.',
    emailPendingCta: 'Completar validación →',
    emailRegisteredBody: 'Este email ya tiene cuenta.',
    emailRegisteredCta: 'Inicia sesión →',
    emailChecking: 'Comprobando…',
    passwordLabel: t.step1.password_label,
    passwordPlaceholder: t.step1.password_placeholder,
    passwordMin: t.step1.password_min,
    passwordConfirmLabel: t.step1.password_confirm_label,
    passwordConfirmPlaceholder: t.step1.password_confirm_placeholder,
    passwordConfirmMismatch: t.step1.password_confirm_mismatch,
    showPassword: t.step1.show_password,
    hidePassword: t.step1.hide_password,
    strengthLabels: {
      weak: t.step1.password_strength_weak,
      fair: t.step1.password_strength_fair,
      good: t.step1.password_strength_good,
      strong: t.step1.password_strength_strong,
    },
    promoTexts: {
      toggleCoupon: t.step1.promo_toggle_coupon,
      toggleLicense: t.step1.promo_toggle_license,
      labelCoupon: t.step1.promo_label_coupon,
      labelLicense: t.step1.promo_label_license,
      placeholderCoupon: t.step1.promo_placeholder_coupon,
      placeholderLicense: t.step1.promo_placeholder_license,
      validate: t.step1.promo_validate,
      validating: t.step1.promo_validating,
      remove: t.step1.promo_remove,
      invalid: t.step1.promo_invalid,
      expired: t.step1.promo_expired,
      used: t.step1.promo_used,
    },
    acceptTermsA: t.step1.accept_terms_a,
    acceptTermsLink: t.step1.accept_terms_link,
    acceptPrivacyA: t.step1.accept_privacy_a,
    acceptPrivacyLink: t.step1.accept_privacy_link,
    acceptMarketing: t.step1.accept_marketing,
    acceptRequiredAlert: t.step1.accept_required_alert,
    submit: t.step1.submit,
    submitLoading: t.step1.submit_loading,
    haveAccountQ: t.step1.have_account_q,
    loginLink: t.step1.login_link,
  };

  // Mientras sale hacia el proveedor OAuth se muestra el interstitial
  // "Conectando con {provider}" (Figma 9397:42); si el start falla, handleSso
  // resetea ssoLoading y se vuelve al form con el error visible.
  if (ssoLoading) {
    return <SsoRedirectView provider={ssoLoading} onCancel={handleSsoCancel} />;
  }

  return (
    <RegisterView
      formApi={formApi}
      intent={intent}
      emailStatus={emailStatus}
      ssoLoading={ssoLoading}
      submitting={registerMutation.isPending || formApi.formState.isSubmitting}
      errorKind={errorKind}
      errorMessage={errorMessage}
      texts={texts}
      onIntentChange={setIntent}
      onEmailBlur={handleEmailBlur}
      onEmailChangeReset={handleEmailChangeReset}
      onEmailPendingContinue={handleEmailPendingContinue}
      onSsoClick={handleSso}
      onPromoApply={setLocalPromo}
      onSubmit={formApi.submit}
    />
  );
}
