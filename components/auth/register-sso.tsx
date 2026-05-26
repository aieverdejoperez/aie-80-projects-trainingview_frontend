'use client';

import { Alert } from '@/components/ui/alert';
import { Checkbox } from '@/components/ui/checkbox';
import { PromoToggle } from '@/features/auth';
import {
  type AuthInitialIntent,
  type AuthSsoCallbackResponse,
  type AuthSsoProvider,
  type AuthValidatePromoResponse,
  ssoCallbackRequest,
  ssoCompleteRequest,
} from '@/features/auth/api/contracts';
import { useRegisterStore } from '@/lib/auth/register-store';
import { useAuthStore } from '@/lib/auth/store';
import { REGISTER_DICTIONARIES, tInterpolate } from '@/lib/i18n/dictionaries/register';
import { useDict, useLocale } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Loader2, ShieldAlert, User } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { AuthSplitShell } from './auth-split-shell';

// CMP-R002.C009-AUTH-RegisterSso — flow SSO completo: callback exchange +
// completion form. Skills: /ui-ux-pro-max + /ui-ux-designer + /frontend-design + /impeccable.
//
// State machine:
//   verifying  →  completing  →  success (redirect /register/welcome)
//                       ↓
//                     error (back-to-register link)

type AppliedPromo = Extract<AuthValidatePromoResponse, { valid: true }>;

type CallbackNeedsCompletion = Extract<AuthSsoCallbackResponse, { status: 'needs_completion' }>;
type CallbackError = Extract<AuthSsoCallbackResponse, { status: 'error' }>;

type SsoPhase =
  | { kind: 'verifying' }
  | { kind: 'completing'; data: CallbackNeedsCompletion }
  | { kind: 'logged_in_redirect' } // existing user — short flash before /inicio
  | { kind: 'error'; reason: CallbackError['reason'] };

const INTENTS: ReadonlyArray<{
  value: AuthInitialIntent;
  key: 'intent_athlete' | 'intent_pro' | 'intent_business';
}> = [
  { value: 'athlete', key: 'intent_athlete' },
  { value: 'pro', key: 'intent_pro' },
  { value: 'business', key: 'intent_business' },
];

const FormSchema = z.object({
  username: z.string().trim().min(3).max(40),
  accepted_terms: z.boolean().refine((v) => v === true, { message: 'required' }),
  accepted_privacy: z.boolean().refine((v) => v === true, { message: 'required' }),
  marketing_opt_in: z.boolean().default(false),
});
type FormValues = z.infer<typeof FormSchema>;

function providerLabel(provider: AuthSsoProvider): string {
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

export function RegisterSsoFlow() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const t = useDict(REGISTER_DICTIONARIES);
  const { locale } = useLocale();
  const login = useAuthStore((s) => s.login);
  const { setAfterRegister, setInitialIntent, setAppliedPromo } = useRegisterStore();

  const provider = (searchParams.get('provider') as AuthSsoProvider | null) ?? null;
  const code = searchParams.get('code');
  const state = searchParams.get('state');
  const initialIntentParam = searchParams.get('initial_intent') as AuthInitialIntent | null;

  const [phase, setPhase] = useState<SsoPhase>({ kind: 'verifying' });
  const [intent, setIntent] = useState<AuthInitialIntent>(initialIntentParam ?? 'athlete');
  const [appliedPromo, setLocalPromo] = useState<AppliedPromo | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const callbackFiredRef = useRef(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitted },
  } = useForm<FormValues>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      username: '',
      accepted_terms: false,
      accepted_privacy: false,
      marketing_opt_in: false,
    },
  });

  // ─── Callback exchange (mount once) ─────────────────────────────────
  useEffect(() => {
    if (callbackFiredRef.current) return;
    callbackFiredRef.current = true;

    if (!provider || !code || !state) {
      setPhase({ kind: 'error', reason: 'oauth_failed' });
      return;
    }

    // Brief artificial delay para que el spinner sea visible (UX feedback).
    // En backend real esta latencia es real (provider exchange ~300-800ms).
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
            setPhase({ kind: 'completing', data: response });
            // Pre-fill username del provider profile.
            if (response.provider_profile.full_name) {
              setValue('username', toUsername(response.provider_profile.full_name));
            } else {
              setValue('username', toUsername(response.provider_profile.email.split('@')[0] ?? ''));
            }
          } else if (response.status === 'logged_in') {
            const accessToken =
              response.access_token ?? response.accessToken ?? response.token.access;
            const sessionId = response.session_id ?? response.sessionId ?? null;
            login(response.user.email, accessToken, sessionId);
            setPhase({ kind: 'logged_in_redirect' });
            router.push('/inicio');
            router.refresh();
          } else if (response.status === 'error') {
            setPhase({ kind: 'error', reason: response.reason });
          } else {
            // status === 'no_account' (defensive: con intent='register' el backend
            // no debería devolverlo, pero el contract lo declara como posibilidad).
            setPhase({ kind: 'error', reason: 'oauth_failed' });
          }
        }, remaining);
      })
      .catch(() => {
        setPhase({ kind: 'error', reason: 'oauth_failed' });
      });
  }, [provider, code, state, initialIntentParam, setValue, login, router]);

  // ─── Submit completion form ──────────────────────────────────────────
  async function onSubmit(values: FormValues) {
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
      // Set auth cookie + register store para Step 3 (welcome).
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
      router.push('/register/welcome');
      router.refresh();
    } catch {
      setSubmitError(t.step1.error_generic_body);
    } finally {
      setSubmitting(false);
    }
  }

  // ─── RENDER POR FASE ─────────────────────────────────────────────────

  // Provider para brand panel & copy (necesario en error/verifying donde no hay completing.data)
  const providerName = provider ? providerLabel(provider) : '—';

  // Phase: VERIFYING (spinner) — Step indicator activo en 1
  if (phase.kind === 'verifying' || phase.kind === 'logged_in_redirect') {
    return (
      <AuthSplitShell
        pageId="PAGE-R002.C009-register-sso"
        figmaFrame="R002.C009"
        variant="register"
        step={1}
        ssoProvider={provider ?? undefined}
        cardComponentId="CMP-R002.C009-AUTH-SsoVerifyCard"
      >
        <div className="flex flex-col items-center gap-5 py-8 text-center">
          <div className="relative">
            <span
              aria-hidden="true"
              className="absolute inset-0 -m-3 rounded-full"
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
              <Loader2 size={26} className="animate-spin text-white" aria-hidden="true" />
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <h1 className="font-[family-name:var(--font-display)] text-[22px] font-bold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
              {tInterpolate(t.sso.verifying_title, { provider: providerName })}
            </h1>
            <p className="text-[13.5px] text-[color:var(--color-text-muted)]">
              {t.sso.verifying_subtitle}
            </p>
          </div>
        </div>
      </AuthSplitShell>
    );
  }

  // Phase: ERROR
  if (phase.kind === 'error') {
    const reasonKeyMap: Record<CallbackError['reason'], keyof typeof t.sso> = {
      oauth_failed: 'error_oauth_failed',
      state_mismatch: 'error_state_mismatch',
      token_expired: 'error_token_expired',
      provider_unavailable: 'error_provider_unavailable',
    };
    const reasonText = tInterpolate(t.sso[reasonKeyMap[phase.reason]] as string, {
      provider: providerName,
    });
    return (
      <AuthSplitShell
        pageId="PAGE-R002.C009-register-sso"
        figmaFrame="R002.C009"
        variant="register"
        step={1}
        ssoProvider={provider ?? undefined}
        cardComponentId="CMP-R002.C009-AUTH-SsoErrorCard"
      >
        <div className="flex flex-col items-center gap-5 py-6 text-center">
          <span
            className="flex h-14 w-14 items-center justify-center rounded-full"
            style={{
              background: 'color-mix(in oklch, var(--color-danger) 14%, var(--color-surface))',
            }}
          >
            <ShieldAlert
              size={26}
              className="text-[color:var(--color-danger)]"
              aria-hidden="true"
            />
          </span>
          <div className="flex flex-col gap-1">
            <h1 className="font-[family-name:var(--font-display)] text-[22px] font-bold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
              {t.sso.error_title}
            </h1>
            <p className="text-[13.5px] text-[color:var(--color-text-muted)]">{reasonText}</p>
          </div>
          <Link
            href="/register"
            className="inline-flex h-11 items-center justify-center rounded-[var(--radius-md)] bg-[color:var(--color-primary)] px-5 text-[14px] font-semibold text-white transition hover:bg-[color:var(--color-primary-deep)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
            data-component-id="CMP-R002.C009-AUTH-SsoErrorBackButton"
          >
            {t.sso.back_to_register}
          </Link>
        </div>
      </AuthSplitShell>
    );
  }

  // Phase: COMPLETING (form)
  const profile = phase.data.provider_profile;
  const requiredAlert = isSubmitted && (errors.accepted_terms || errors.accepted_privacy);

  return (
    <AuthSplitShell
      pageId="PAGE-R002.C009-register-sso"
      figmaFrame="R002.C009"
      variant="register"
      step={1}
      ssoProvider={profile.provider}
      cardComponentId="CMP-R002.C009-AUTH-SsoCompleteCard"
      topBarRight={
        <Link
          href="/register"
          className="text-[14px] font-semibold text-[color:var(--color-primary)] underline-offset-4 hover:underline"
          data-component-id="CMP-R002.C009-AUTH-CancelLink-top"
        >
          {t.sso.cancel}
        </Link>
      }
    >
      <h1 className="mb-1 font-[family-name:var(--font-display)] text-[24px] font-bold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
        {t.sso.completing_title}
      </h1>
      <p className="mb-4 text-[13.5px] text-[color:var(--color-text-muted)]">
        {tInterpolate(t.sso.completing_subtitle, { provider: providerName })}
      </p>

      {/* Provider chip — verified badge con email del provider (read-only) */}
      <div
        className="mb-4 flex items-center gap-3 rounded-[var(--radius-md)] border border-[color:var(--color-success)] bg-[color-mix(in_oklch,var(--color-success)_8%,var(--color-surface))] px-3.5 py-2.5"
        data-component-id="CMP-R002.C009-AUTH-ProviderChip"
      >
        <span
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)]"
          aria-hidden="true"
        >
          <ProviderIcon provider={profile.provider} />
        </span>
        <div className="flex min-w-0 flex-col">
          <span className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.08em] text-[color:var(--color-success)]">
            <CheckCircle2 size={11} aria-hidden="true" />
            {tInterpolate(t.sso.provider_chip_label, { provider: providerName })}
          </span>
          <span className="truncate text-[14px] font-semibold text-[color:var(--color-text-strong)]">
            {profile.email}
          </span>
        </div>
      </div>

      {/* INTENT TABS */}
      <div
        role="tablist"
        aria-label="Initial intent"
        className="mb-4 flex h-11 items-center gap-1 rounded-[var(--radius-md)] bg-[color:var(--color-surface-muted)] p-0.5"
        data-component-id="CMP-R002.C009-AUTH-IntentTabs"
      >
        {INTENTS.map(({ value, key }) => {
          const active = intent === value;
          return (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setIntent(value)}
              className={cn(
                'flex h-10 flex-1 items-center justify-center rounded-[var(--radius-sm)] text-[13px] transition',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]',
                active
                  ? 'bg-[color:var(--color-surface)] font-bold text-[color:var(--color-primary)] shadow-[var(--shadow-sm)]'
                  : 'font-medium text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)]',
              )}
              data-component-id={`CMP-R002.C009-AUTH-IntentTab-${value}`}
            >
              {t.step1[key]}
            </button>
          );
        })}
      </div>

      {submitError && (
        <Alert tone="danger" title={t.step1.error_generic_title} className="mb-4">
          {submitError}
        </Alert>
      )}

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="flex flex-col gap-3.5"
        data-component-id="CMP-R002.C009-AUTH-CompleteForm"
      >
        {/* USERNAME (prefilled, editable) */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="sso-name"
            className="text-[12px] font-semibold text-[color:var(--color-text)]"
          >
            Username
          </label>
          <div className="relative">
            <User
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[color:var(--color-text-muted)]"
              aria-hidden="true"
            />
            <input
              id="sso-name"
              type="text"
              autoComplete="username"
              placeholder="Tu username"
              aria-invalid={!!errors.username || undefined}
              aria-describedby={errors.username ? 'sso-name-error' : 'sso-name-hint'}
              className={cn(
                'h-12 w-full rounded-[var(--radius-md)] border bg-[color:var(--color-surface)] pl-10 pr-3.5 text-[15px] outline-none transition',
                'border-[color:var(--color-border)] focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]',
                errors.username &&
                  'border-[color:var(--color-danger)] focus:border-[color:var(--color-danger)] focus:ring-[color-mix(in_oklch,var(--color-danger)_20%,transparent)]',
              )}
              data-component-id="CMP-R002.C009-AUTH-NameField"
              {...register('username')}
            />
          </div>
          {errors.username ? (
            <span
              id="sso-name-error"
              role="alert"
              className="text-[11px] font-medium text-[color:var(--color-danger)]"
            >
              Introduce un username válido.
            </span>
          ) : (
            <span id="sso-name-hint" className="text-[11px] text-[color:var(--color-text-faint)]">
              {tInterpolate(t.sso.name_prefilled_hint, { provider: providerName })}
            </span>
          )}
        </div>

        {/* PROMO TOGGLE */}
        <PromoToggle
          onApply={setLocalPromo}
          texts={{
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
          }}
        />

        {/* ACCEPTANCE */}
        <div className="flex flex-col gap-2.5 rounded-[var(--radius-md)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-3">
          <Checkbox
            label={
              <span>
                {t.step1.accept_terms_a}{' '}
                <Link
                  href="/legal/terms"
                  className="font-semibold text-[color:var(--color-primary)] underline-offset-4 hover:underline"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {t.step1.accept_terms_link}
                </Link>
              </span>
            }
            data-component-id="CMP-R002.C009-AUTH-AcceptTerms"
            {...register('accepted_terms')}
          />
          <Checkbox
            label={
              <span>
                {t.step1.accept_privacy_a}{' '}
                <Link
                  href="/legal/privacy"
                  className="font-semibold text-[color:var(--color-primary)] underline-offset-4 hover:underline"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {t.step1.accept_privacy_link}
                </Link>
              </span>
            }
            data-component-id="CMP-R002.C009-AUTH-AcceptPrivacy"
            {...register('accepted_privacy')}
          />
          <Checkbox
            label={t.step1.accept_marketing}
            data-component-id="CMP-R002.C009-AUTH-AcceptMarketing"
            {...register('marketing_opt_in')}
          />
        </div>

        {requiredAlert && (
          <p role="alert" className="text-[12px] font-medium text-[color:var(--color-danger)]">
            {t.step1.accept_required_alert}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className={cn(
            'mt-1 inline-flex h-12 w-full items-center justify-center rounded-[var(--radius-md)] bg-[color:var(--color-primary)] text-[15px] font-semibold text-white transition',
            'shadow-[var(--shadow-cta)] hover:bg-[color:var(--color-primary-deep)] hover:-translate-y-px active:translate-y-0',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]',
            'disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:translate-y-0',
          )}
          data-component-id="CMP-R002.C009-AUTH-SubmitButton"
        >
          {submitting ? t.sso.submit_loading : t.sso.submit}
        </button>

        <p className="text-center text-[13px] text-[color:var(--color-text-muted)]">
          <Link
            href="/register"
            className="underline-offset-4 hover:underline hover:text-[color:var(--color-text-strong)]"
            data-component-id="CMP-R002.C009-AUTH-CancelLink-bottom"
          >
            {t.sso.cancel}
          </Link>
        </p>
      </form>
    </AuthSplitShell>
  );
}

// ─── Provider icon (consistente con SocialButton) ─────────────────────
function ProviderIcon({ provider }: { provider: AuthSsoProvider }) {
  if (provider === 'google') {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.76h3.56c2.08-1.92 3.28-4.74 3.28-8.09z"
          fill="#4285F4"
        />
        <path
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.76c-.98.66-2.24 1.06-3.72 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A10.99 10.99 0 0012 23z"
          fill="#34A853"
        />
        <path
          d="M5.84 14.11A6.6 6.6 0 015.5 12c0-.73.13-1.44.34-2.11V7.05H2.18A10.99 10.99 0 001 12c0 1.77.42 3.45 1.18 4.95l3.66-2.84z"
          fill="#FBBC05"
        />
        <path
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.05l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"
          fill="#EA4335"
        />
      </svg>
    );
  }
  if (provider === 'apple') {
    return (
      <svg width="16" height="18" viewBox="0 0 16 20" aria-hidden="true">
        <path
          d="M11.62 10.55c.03 3.14 2.75 4.19 2.78 4.2-.02.07-.43 1.48-1.42 2.93-.85 1.26-1.74 2.51-3.13 2.53-1.37.03-1.8-.81-3.37-.81-1.56 0-2.04.78-3.34.84-1.34.05-2.36-1.36-3.22-2.61C.1 14.79-1.2 9.82 1.16 6.5c1.17-1.67 3.26-2.72 5.5-2.76 1.32-.03 2.56.9 3.37.9.81 0 2.32-1.11 3.91-.95.67.03 2.55.27 3.76 2.05-.1.06-2.24 1.31-2.22 3.9zM9.1 2.35c.73-.88 1.21-2.1 1.08-3.32-1.05.04-2.32.7-3.07 1.58-.67.78-1.26 2.03-1.1 3.22 1.17.09 2.37-.59 3.1-1.48z"
          fill="currentColor"
        />
      </svg>
    );
  }
  // microsoft
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="1" y="1" width="10" height="10" fill="#F25022" />
      <rect x="13" y="1" width="10" height="10" fill="#7FBA00" />
      <rect x="1" y="13" width="10" height="10" fill="#00A4EF" />
      <rect x="13" y="13" width="10" height="10" fill="#FFB900" />
    </svg>
  );
}
