'use client';

import { ROUTES } from '@/lib/routes/gen';
// RegisterSsoContainer — wiring de /register/sso (flow SSO completo).
//
// State machine: verifying → completing → success (redirect /register/welcome)
//                                      ↓
//                                    error (back-to-register link)
// View incluye shell v2.

import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { z } from 'zod';

import { useRegisterStore } from '@/lib/auth/register-store';
import { useAuthStore } from '@/lib/auth/store';
import { REGISTER_DICTIONARIES, tInterpolate } from '@/lib/i18n/dictionaries/register';
import { useDict, useLocale } from '@/lib/i18n/provider';
import { useTypedForm } from '@/shared/forms';

import {
  type AuthInitialIntent,
  type AuthSsoCallbackResponse,
  type AuthSsoProvider,
  ssoCallbackRequest,
  ssoCompleteRequest,
} from '../api/contracts';
import type { AppliedPromo } from './promo-toggle';
import {
  type RegisterSsoFormValues,
  type RegisterSsoPhase,
  RegisterSsoView,
} from './register-sso-view';

type CallbackError = Extract<AuthSsoCallbackResponse, { status: 'error' }>;
type CallbackNeedsCompletion = Extract<AuthSsoCallbackResponse, { status: 'needs_completion' }>;

const FormSchema = z.object({
  username: z.string().trim().min(3).max(40),
  accepted_terms: z.boolean().refine((v) => v === true, { message: 'required' }),
  accepted_privacy: z.boolean().refine((v) => v === true, { message: 'required' }),
  marketing_opt_in: z.boolean().default(false),
});

function providerLabel(provider: AuthSsoProvider | null): string {
  if (!provider) return '—';
  return provider === 'google' ? 'Google' : provider === 'apple' ? 'Apple' : 'Microsoft';
}

function toUsername(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
}

export function RegisterSsoContainer() {
  const router = useLocalizedRouter();
  const searchParams = useSearchParams();
  const t = useDict(REGISTER_DICTIONARIES);
  const { locale } = useLocale();
  const login = useAuthStore((s) => s.login);
  const { setAfterRegister, setInitialIntent, setAppliedPromo } = useRegisterStore();

  const provider = (searchParams.get('provider') as AuthSsoProvider | null) ?? null;
  const code = searchParams.get('code');
  const state = searchParams.get('state');
  const initialIntentParam = searchParams.get('initial_intent') as AuthInitialIntent | null;

  const [phase, setPhase] = useState<RegisterSsoPhase>({ kind: 'verifying' });
  const [intent, setIntent] = useState<AuthInitialIntent>(initialIntentParam ?? 'athlete');
  const [appliedPromo, setLocalPromo] = useState<AppliedPromo | null>(null);
  const [submitting, setSubmitting] = useState(false);
  // Apple private relay: el toggle "Ocultar mi email" (ON por defecto = recomendado).
  const [relayHideEmail, setRelayHideEmail] = useState(true);
  // Data de needs_completion pendiente mientras se muestra el paso de Apple relay.
  const pendingCompletionRef = useRef<CallbackNeedsCompletion | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const callbackFiredRef = useRef(false);

  const formApi = useTypedForm({
    schema: FormSchema,
    eventId: 'auth.register.submit',
    defaultValues: {
      username: '',
      accepted_terms: false,
      accepted_privacy: false,
      marketing_opt_in: false,
    },
    onSubmit: handleCompletionSubmit,
  });
  const { setValue, submit } = formApi;

  // ─── Callback exchange (mount once) ─────────────────────────────────
  useEffect(() => {
    if (callbackFiredRef.current) return;
    callbackFiredRef.current = true;

    if (!provider || !code || !state) {
      setPhase({
        kind: 'error',
        reasonText: tInterpolate(t.sso.error_oauth_failed, { provider: providerLabel(provider) }),
      });
      return;
    }

    const minDelay = 1100;
    const startTime = Date.now();

    ssoCallbackRequest({
      provider,
      code,
      state,
      intent: 'register',
      initial_intent: initialIntentParam ?? undefined,
    })
      .then((response) => {
        const elapsed = Date.now() - startTime;
        const remaining = Math.max(0, minDelay - elapsed);
        setTimeout(() => {
          if (response.status === 'needs_completion') {
            const profile = response.provider_profile;
            if (profile.full_name) {
              setValue('username', toUsername(profile.full_name));
            } else {
              setValue('username', toUsername(profile.email.split('@')[0] ?? ''));
            }
            // Apple: paso previo de private relay (Figma 9402:124) antes del form.
            // Para el resto de proveedores se va directo al form de completar.
            if (provider === 'apple') {
              pendingCompletionRef.current = response;
              setPhase({ kind: 'apple_relay', relayEmail: profile.email });
            } else {
              setPhase({ kind: 'completing', data: response });
            }
          } else if (response.status === 'logged_in') {
            const accessToken =
              response.access_token ?? response.accessToken ?? response.token.access;
            const sessionId = response.session_id ?? response.sessionId ?? null;
            login(response.user.email, accessToken, sessionId);
            setPhase({ kind: 'logged_in_redirect' });
            router.push(ROUTES.app.home());
            router.refresh();
          } else if (response.status === 'error') {
            const reasonKeyMap: Record<CallbackError['reason'], keyof typeof t.sso> = {
              oauth_failed: 'error_oauth_failed',
              state_mismatch: 'error_state_mismatch',
              token_expired: 'error_token_expired',
              provider_unavailable: 'error_provider_unavailable',
              // El flujo register-sso (alta vía SSO) muestra un error genérico; las
              // variantes cancelado/denegado solo tienen pantalla propia en el callback
              // de login (Figma 9397:164/209), así que aquí caen al mensaje genérico.
              access_cancelled: 'error_oauth_failed',
              permissions_denied: 'error_oauth_failed',
            };
            const reasonText = tInterpolate(t.sso[reasonKeyMap[response.reason]] as string, {
              provider: providerLabel(provider),
            });
            setPhase({ kind: 'error', reasonText });
          } else {
            setPhase({
              kind: 'error',
              reasonText: tInterpolate(t.sso.error_oauth_failed, {
                provider: providerLabel(provider),
              }),
            });
          }
        }, remaining);
      })
      .catch(() => {
        setPhase({
          kind: 'error',
          reasonText: tInterpolate(t.sso.error_oauth_failed, {
            provider: providerLabel(provider),
          }),
        });
      });
  }, [provider, code, state, initialIntentParam, setValue, login, router, t]);

  // ─── Apple relay: continuar al form de completar registro ─────────────
  function handleRelayContinue() {
    const data = pendingCompletionRef.current;
    if (!data) return;
    // El toggle (relayHideEmail) es informativo: Apple ya decide qué email
    // comparte; el registro continúa con el signup_token del callback.
    setPhase({ kind: 'completing', data });
  }

  // ─── Submit completion form ──────────────────────────────────────────
  async function handleCompletionSubmit(values: RegisterSsoFormValues) {
    if (phase.kind !== 'completing') return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const response = await ssoCompleteRequest({
        signup_token: phase.data.signup_token,
        username: values.username,
        initial_intent: intent,
        accepted_terms: true,
        accepted_privacy: true,
        marketing_opt_in: values.marketing_opt_in,
        coupon_code: appliedPromo?.type === 'coupon' ? appliedPromo.label : undefined,
        license_code: appliedPromo?.type === 'license' ? appliedPromo.label : undefined,
        locale,
      });
      const accessToken = response.access_token ?? response.accessToken ?? response.token.access;
      const sessionId = response.session_id ?? response.sessionId ?? null;
      login(response.user.email, accessToken, sessionId);
      setInitialIntent(intent);
      setAppliedPromo(appliedPromo);
      setAfterRegister({
        email: response.user.email,
        user_id: response.user.id,
        verification_expires_at:
          response.access_token_expires_at ??
          response.accessTokenExpiresAt ??
          response.token.expires_at,
        username: values.username,
        initial_intent: intent,
        applied_promo: appliedPromo,
      });
      router.push(ROUTES.auth.signUp.welcome());
      router.refresh();
    } catch {
      setSubmitError(t.step1.error_generic_body);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <RegisterSsoView
      phase={phase}
      provider={provider}
      intent={intent}
      appliedPromo={appliedPromo}
      formApi={formApi}
      submitting={submitting}
      submitError={submitError}
      texts={{
        verifyingTitle: t.sso.verifying_title,
        verifyingSubtitle: t.sso.verifying_subtitle,
        completingTitle: t.sso.completing_title,
        completingSubtitle: t.sso.completing_subtitle,
        providerChipLabel: t.sso.provider_chip_label,
        intentAthlete: t.step1.intent_athlete,
        intentPro: t.step1.intent_pro,
        intentBusiness: t.step1.intent_business,
        namePrefilledHint: t.sso.name_prefilled_hint,
        usernameLabel: 'Username',
        usernamePlaceholder: 'Tu username',
        usernameInvalid: 'Introduce un username válido.',
        errorGenericTitle: t.step1.error_generic_title,
        errorTitle: t.sso.error_title,
        backToRegister: t.sso.back_to_register,
        cancel: t.sso.cancel,
        submit: t.sso.submit,
        submitLoading: t.sso.submit_loading,
        acceptTermsA: t.step1.accept_terms_a,
        acceptTermsLink: t.step1.accept_terms_link,
        acceptPrivacyA: t.step1.accept_privacy_a,
        acceptPrivacyLink: t.step1.accept_privacy_link,
        acceptMarketing: t.step1.accept_marketing,
        acceptRequiredAlert: t.step1.accept_required_alert,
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
      }}
      onIntentChange={setIntent}
      onPromoApply={setLocalPromo}
      onSubmit={submit}
      relayHideEmail={relayHideEmail}
      relaySubmitting={false}
      onRelayToggle={setRelayHideEmail}
      onRelayContinue={handleRelayContinue}
    />
  );
}
