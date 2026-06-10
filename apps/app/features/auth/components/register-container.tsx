'use client';

import { ROUTES } from '@/lib/routes/gen';
// RegisterContainer — wiring de /register (paso 1 wizard registro).
//
// useTypedForm + mutation register + handlers SSO.
// View incluye su propio shell v2 (rebrandeo 2026-06-01) — sin AuthSplitShell wrap.
//
// La verificación inline de disponibilidad de email (check-email) se eliminó por
// seguridad (anti-enumeración, RN-01-004): el formulario NO debe revelar si un
// email existe. El email duplicado se maneja server-side en el registro
// (201 idéntico + aviso al dueño), no en el formulario.
//
// TV-176 (split inicial) + branding v2 (2026-06-01).

import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';

import { normalizeApiError } from '@/lib/api/api-error';
import { useRegisterStore } from '@/lib/auth/register-store';
import { REGISTER_DICTIONARIES } from '@/lib/i18n/dictionaries/register';
import { useDict, useLocale } from '@/lib/i18n/provider';
import { useTypedForm } from '@/shared/forms';

import { type AuthInitialIntent, type AuthSsoProvider, ssoStartRequest } from '../api/contracts';
import { useRegisterMutation } from '../api/queries';
import type { AppliedPromo } from './promo-toggle';
import { RegisterFormSchema, type RegisterFormValues } from './register-schema';
import { type RegisterErrorKind, type RegisterTexts, RegisterView } from './register-view';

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
          setErrorKind('email_exists');
          return;
        }
        setErrorKind('generic');
        setErrorMessage(apiError.message || t.step1.error_generic_body);
      }
    },
  });

  async function handleSso(provider: AuthSsoProvider) {
    setSsoLoading(provider);
    try {
      const { redirect_url } = await ssoStartRequest({
        provider,
        intent: 'register',
        initial_intent: intent,
      });
      window.location.href = redirect_url;
    } catch (error) {
      const apiError = await normalizeApiError(error);
      setErrorKind('generic');
      setErrorMessage(apiError.message || t.step1.error_generic_body);
      setSsoLoading(null);
    }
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

  return (
    <RegisterView
      formApi={formApi}
      intent={intent}
      ssoLoading={ssoLoading}
      submitting={registerMutation.isPending || formApi.formState.isSubmitting}
      errorKind={errorKind}
      errorMessage={errorMessage}
      texts={texts}
      onIntentChange={setIntent}
      onSsoClick={handleSso}
      onPromoApply={setLocalPromo}
      onSubmit={formApi.submit}
    />
  );
}
