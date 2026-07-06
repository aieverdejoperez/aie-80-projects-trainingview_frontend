'use client';

import { ROUTES } from '@/lib/routes/gen';
// RegisterSsoContainer — wiring de /register/sso (alta vía redes, wizard 2 pasos).
//
// State machine: verifying → (apple_relay) → completing (Paso 1 social) → Paso 2
//                                      ↓
//                                    error (back-to-register link)
//
// Paso 1 social = espejo del registro normal adaptado a redes: el email lo da el
// proveedor (read-only), el usuario edita NOMBRE COMPLETO + USERNAME y pulsa
// "Siguiente". El ENFOQUE (Deportista/Profesional/Empresa) NO se elige aquí: se
// elige en el Paso 2 ("¿Cuál es tu enfoque?", register-welcome) que ramifica a
// onboarding. Por eso aquí todos nacen athlete (RN-A-000) y el Paso 2 fija el real.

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
  type AuthSsoCallbackResponse,
  type AuthSsoProvider,
  ssoCallbackRequest,
  ssoCompleteRequest,
} from '../api/contracts';
import {
  type RegisterSsoFormValues,
  type RegisterSsoPhase,
  RegisterSsoView,
} from './register-sso-view';
import { getProviderFromSsoState } from './sso-state-utils';

type CallbackError = Extract<AuthSsoCallbackResponse, { status: 'error' }>;
type CallbackNeedsCompletion = Extract<AuthSsoCallbackResponse, { status: 'needs_completion' }>;

const FormSchema = z.object({
  full_name: z.string().trim().min(2).max(80),
  username: z.string().trim().min(3).max(40),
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

// Nombre de display legible desde el prefijo del email (SSO sin nombre del
// provider). marti_verdejo / marti-verdejo / marti.verdejo → "Marti Verdejo".
// Es solo un prefill editable: cuando el usuario escribe su nombre, ese manda.
function toDisplayName(value: string): string {
  return value
    .trim()
    .replace(/[._\-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : w))
    .join(' ');
}

export function RegisterSsoContainer() {
  const router = useLocalizedRouter();
  const searchParams = useSearchParams();
  const t = useDict(REGISTER_DICTIONARIES);
  const { locale } = useLocale();
  const login = useAuthStore((s) => s.login);
  const { setAfterRegister } = useRegisterStore();

  const state = searchParams.get('state');
  const provider =
    (searchParams.get('provider') as AuthSsoProvider | null) ?? getProviderFromSsoState(state);
  const code = searchParams.get('code');
  const signupToken = searchParams.get('signupToken');

  const [phase, setPhase] = useState<RegisterSsoPhase>({ kind: 'verifying' });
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
      full_name: '',
      username: '',
    },
    onSubmit: handleCompletionSubmit,
  });
  const { setValue, submit } = formApi;

  // ─── Callback exchange (mount once) ─────────────────────────────────
  useEffect(() => {
    if (callbackFiredRef.current) return;
    callbackFiredRef.current = true;

    if (signupToken) {
      if (!provider || !searchParams.get('email')) {
        setPhase({
          kind: 'error',
          reasonText: tInterpolate(t.sso.error_oauth_failed, {
            provider: providerLabel(provider),
          }),
        });
        return;
      }

      const email = searchParams.get('email') ?? '';
      const fullName = searchParams.get('fullName');
      const avatarUrl = searchParams.get('avatarUrl');
      const emailPrefix = email.split('@')[0] ?? '';
      const prefillName = fullName || toDisplayName(emailPrefix);
      const prefillUsername = fullName || emailPrefix;
      const profile = {
        provider,
        email,
        emailVerified: true,
        fullName: fullName || null,
        avatarUrl: avatarUrl || null,
      } as const;

      setValue('full_name', prefillName);
      setValue('username', toUsername(prefillUsername));
      setPhase({
        kind: 'completing',
        data: {
          status: 'needs_completion',
          signupToken,
          providerProfile: profile,
        },
      });
      return;
    }

    if (!provider || !code || !state) {
      setPhase({
        kind: 'error',
        reasonText: tInterpolate(t.sso.error_oauth_failed, {
          provider: providerLabel(provider),
        }),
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
    })
      .then((response) => {
        const elapsed = Date.now() - startTime;
        const remaining = Math.max(0, minDelay - elapsed);
        setTimeout(() => {
          if (response.status === 'needs_completion') {
            const profile = response.providerProfile;
            // Prefill editable: nombre completo + username derivado, desde el provider.
            setValue('full_name', profile.fullName ?? '');
            if (profile.fullName) {
              setValue('username', toUsername(profile.fullName));
            } else {
              const emailPrefix = profile.email.split('@')[0] ?? '';
              // Sin nombre del provider: derivamos un nombre legible del email
              // (separadores → espacio) como prefill editable para el saludo.
              setValue('full_name', toDisplayName(emailPrefix));
              setValue('username', toUsername(emailPrefix));
            }
            // Apple: paso previo de private relay (Figma 9402:124) antes del form.
            // Para el resto de proveedores se va directo al Paso 1 social.
            if (provider === 'apple') {
              pendingCompletionRef.current = response;
              setPhase({ kind: 'apple_relay', relayEmail: profile.email });
            } else {
              setPhase({ kind: 'completing', data: response });
            }
          } else if (response.status === 'logged_in') {
            if (response.requires2fa) {
              const challengeToken = response.challengeToken ?? '';
              const params = new URLSearchParams(
                challengeToken ? { challenge: challengeToken } : {},
              );
              router.push(`${ROUTES.auth.login.twoFa()}?${params.toString()}`);
              return;
            }

            if (!response.user || !response.token) {
              setPhase({
                kind: 'error',
                reasonText: tInterpolate(t.sso.error_oauth_failed, {
                  provider: providerLabel(provider),
                }),
              });
              return;
            }

            const accessToken = response.accessToken ?? response.token.access;
            const sessionId = response.sessionId ?? null;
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
  }, [provider, code, state, signupToken, setValue, login, router, t]);

  // ─── Apple relay: continuar al Paso 1 social ─────────────────────────
  function handleRelayContinue() {
    const data = pendingCompletionRef.current;
    if (!data) return;
    // El toggle (relayHideEmail) es informativo: Apple ya decide qué email
    // comparte; el registro continúa con el signupToken del callback.
    setPhase({ kind: 'completing', data });
  }

  // ─── Submit Paso 1 social → crea cuenta y navega al Paso 2 (enfoque) ──
  async function handleCompletionSubmit(values: RegisterSsoFormValues) {
    if (phase.kind !== 'completing') return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const response = await ssoCompleteRequest({
        signupToken: phase.data.signupToken,
        username: values.username,
        fullName: values.full_name,
        // Enfoque por defecto; el real lo fija el Paso 2 (register-welcome).
        acceptedTerms: true,
        acceptedPrivacy: true,
        marketingOptIn: false,
        locale,
      });
      const accessToken = response.accessToken ?? response.token.access;
      const sessionId = response.sessionId ?? null;
      login(response.user.email, accessToken, sessionId);
      setAfterRegister({
        email: response.user.email,
        user_id: response.user.id,
        verification_expires_at:
          response.accessTokenExpiresAt ??
          response.token.expires_at,
        username: values.username,
      });
      // Paso 2: "¿Cuál es tu enfoque?" → ramifica a onboarding R004/R005/R006.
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
      formApi={formApi}
      submitting={submitting}
      submitError={submitError}
      texts={{
        heroNavAria: t.welcome.nav_aria_home,
        heroPill: t.sso.hero_pill,
        heroHeadlineA: t.sso.hero_headline_a,
        heroHeadlineB: t.sso.hero_headline_b,
        heroSubhead: t.sso.hero_subhead,
        verifyingTitle: t.sso.verifying_title,
        verifyingSubtitle: t.sso.verifying_subtitle,
        completingTitle: t.sso.completing_title,
        completingSubtitle: t.sso.completing_subtitle,
        stepLabel: tInterpolate(t.steps.label, { current: '1', total: '2' }),
        providerChipLabel: t.sso.provider_chip_label,
        nameLabel: t.step1.name_label,
        namePlaceholder: t.step1.name_placeholder,
        nameInvalid: t.step1.name_invalid,
        namePrefilledHint: t.sso.name_prefilled_hint,
        usernameLabel: t.sso.username_label,
        usernamePlaceholder: t.sso.username_placeholder,
        usernameInvalid: t.sso.username_invalid,
        errorGenericTitle: t.step1.error_generic_title,
        errorTitle: t.sso.error_title,
        backToRegister: t.sso.back_to_register,
        next: t.sso.next,
        tcLead: t.sso.tc_lead,
        tcTermsLink: t.step1.accept_terms_link,
        tcAnd: t.sso.tc_and,
        tcPrivacyLink: t.step1.accept_privacy_link,
      }}
      onSubmit={submit}
      relayHideEmail={relayHideEmail}
      relaySubmitting={false}
      onRelayToggle={setRelayHideEmail}
      onRelayContinue={handleRelayContinue}
    />
  );
}
