'use client';

import { Alert } from '@/components/ui/alert';
import { Checkbox } from '@/components/ui/checkbox';
import { PasswordField } from '@/components/ui/password-field';
import { SocialButton, type SocialProvider } from '@/components/ui/social-button';
import { type EmailStatus, checkEmailStatus } from '@/features/account/api/contracts';
import {
  type AuthInitialIntent,
  type AuthValidatePromoResponse,
  registerRequest,
  ssoStartRequest,
} from '@/features/auth/api/contracts';
import { normalizeApiError } from '@/lib/api/api-error';
import { useRegisterStore } from '@/lib/auth/register-store';
import { REGISTER_DICTIONARIES } from '@/lib/i18n/dictionaries/register';
import { useLocale } from '@/lib/i18n/provider';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check, Lock, Mail, User } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { AuthSplitShell } from './auth-split-shell';
import { PasswordStrengthMeter } from './password-strength';
import { PromoToggle } from './promo-toggle';

// CMP-R002.C006-AUTH-RegisterStep1 — Account creation. Reemplaza R01.C06 (role select) + R01.C07 (form).
// Skills: /ui-ux-pro-max + /ui-ux-designer + /frontend-ui-ux + /frontend-design + /impeccable.
// Cubre estados R002.C006 default, R002.C006-error (form validation), R002.C006-sso, R002.C006-promo.
//
// RN-A-000: TODOS los usuarios nacen athlete. `initial_intent` solo guía onboarding.

type AppliedPromo = Extract<AuthValidatePromoResponse, { valid: true }>;

const INTENTS: ReadonlyArray<{
  value: AuthInitialIntent;
  key: 'intent_athlete' | 'intent_pro' | 'intent_business';
}> = [
  { value: 'athlete', key: 'intent_athlete' },
  { value: 'pro', key: 'intent_pro' },
  { value: 'business', key: 'intent_business' },
];

// Schema cliente — RHF only. El submit final usa AuthRegisterRequestSchema del contrato.
const FormSchema = z
  .object({
    username: z.string().trim().min(3).max(40),
    email: z.string().email(),
    password: z.string().min(8).max(128),
    password_confirm: z.string().min(8).max(128),
    accepted_terms: z.boolean().refine((v) => v === true, { message: 'required' }),
    accepted_privacy: z.boolean().refine((v) => v === true, { message: 'required' }),
    marketing_opt_in: z.boolean().default(false),
  })
  .refine((d) => d.password === d.password_confirm, {
    message: 'mismatch',
    path: ['password_confirm'],
  });
type FormValues = z.infer<typeof FormSchema>;

export function RegisterStep1() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const t = useDict(REGISTER_DICTIONARIES);
  const { locale } = useLocale();
  const { setAfterRegister, setInitialIntent, setAppliedPromo } = useRegisterStore();

  const [intent, setIntent] = useState<AuthInitialIntent>('athlete');
  const [appliedPromo, setLocalPromo] = useState<AppliedPromo | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [ssoLoading, setSsoLoading] = useState<SocialProvider | null>(null);
  const [errorKind, setErrorKind] = useState<'email_exists' | 'generic' | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // Estado del email onBlur (3 colores · §2.2 SÍNTESIS)
  const [emailStatus, setEmailStatus] = useState<
    null | { status: EmailStatus['status']; checking: false } | { status: null; checking: true }
  >(null);
  const emailCheckSeq = useRef(0);

  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors, isSubmitted },
  } = useForm<FormValues>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      username: '',
      email: '',
      password: '',
      password_confirm: '',
      accepted_terms: false,
      accepted_privacy: false,
      marketing_opt_in: false,
    },
  });

  useEffect(() => {
    const queryIntent = searchParams.get('intent');
    if (queryIntent === 'athlete' || queryIntent === 'pro' || queryIntent === 'business') {
      setIntent(queryIntent);
    }
  }, [searchParams]);

  const passwordValue = watch('password');

  async function handleEmailBlur(value: string) {
    const trimmed = value.trim().toLowerCase();
    if (!trimmed || !/^\S+@\S+\.\S+$/.test(trimmed)) {
      setEmailStatus(null);
      return;
    }
    const seq = ++emailCheckSeq.current;
    setEmailStatus({ status: null, checking: true });
    try {
      const res = await checkEmailStatus(trimmed);
      if (seq !== emailCheckSeq.current) return; // descarta respuestas obsoletas
      setEmailStatus({ status: res.status, checking: false });
    } catch {
      if (seq !== emailCheckSeq.current) return;
      setEmailStatus(null);
    }
  }

  async function onSubmit(values: FormValues) {
    setSubmitting(true);
    setErrorKind(null);
    setErrorMessage(null);
    try {
      const response = await registerRequest({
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
      setInitialIntent(intent);
      setAppliedPromo(appliedPromo);
      setAfterRegister({
        email: response.email,
        user_id: response.user_id,
        username: values.username,
        initial_intent: intent,
        applied_promo: appliedPromo,
        verification_code: response.verification_code,
      });
      router.push('/register/verify');
    } catch (error) {
      const apiError = await normalizeApiError(error);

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
            setError(field as keyof FormValues, { type: 'server', message });
          }
        }
      }

      if (
        apiError.code === 'duplicate_email' ||
        apiError.status === 409 ||
        apiError.code === 'email_already_registered'
      ) {
        if (emailStatus?.status === 'pending_verification') {
          router.push(`/register/verify?email=${encodeURIComponent(values.email)}`);
          return;
        }
        setErrorKind('email_exists');
        return;
      }

      setErrorKind('generic');
      setErrorMessage(apiError.message || t.step1.error_generic_body);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSso(provider: SocialProvider) {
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

  const requiredAlert = isSubmitted && (errors.accepted_terms || errors.accepted_privacy);

  return (
    <AuthSplitShell
      pageId="PAGE-R002.C006-register-account"
      figmaFrame="R002.C006"
      variant="register"
      step={1}
      cardComponentId="CMP-R002.C006-AUTH-RegisterCard"
      topBarRight={
        <>
          <span className="hidden text-[13px] text-[color:var(--color-text-muted)] sm:inline">
            {t.step1.have_account_q}
          </span>
          <Link
            href="/login"
            className="text-[14px] font-semibold text-[color:var(--color-primary)] underline-offset-4 hover:underline"
            data-component-id="CMP-R002.C006-AUTH-LoginLink-top"
          >
            {t.step1.login_link}
          </Link>
        </>
      }
    >
      <h1 className="mb-4 font-[family-name:var(--font-display)] text-[24px] font-bold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
        {t.step1.title}
      </h1>

      {/* INTENT TABS */}
      <div
        role="tablist"
        aria-label="Initial intent"
        className="mb-4 flex h-11 items-center gap-1 rounded-[var(--radius-md)] bg-[color:var(--color-surface-muted)] p-0.5"
        data-component-id="CMP-R002.C006-AUTH-IntentTabs"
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
              data-component-id={`CMP-R002.C006-AUTH-IntentTab-${value}`}
            >
              {t.step1[key]}
            </button>
          );
        })}
      </div>

      {/* SSO */}
      <div className="flex flex-col gap-2.5">
        <SocialButton
          provider="google"
          onClick={() => handleSso('google')}
          disabled={ssoLoading !== null || submitting}
          data-component-id="CMP-R002.C006-AUTH-SsoGoogle"
        >
          {t.step1.sso_google}
        </SocialButton>
        <SocialButton
          provider="apple"
          onClick={() => handleSso('apple')}
          disabled={ssoLoading !== null || submitting}
          data-component-id="CMP-R002.C006-AUTH-SsoApple"
        >
          {t.step1.sso_apple}
        </SocialButton>
        <SocialButton
          provider="microsoft"
          onClick={() => handleSso('microsoft')}
          disabled={ssoLoading !== null || submitting}
          data-component-id="CMP-R002.C006-AUTH-SsoMicrosoft"
        >
          {t.step1.sso_microsoft}
        </SocialButton>
      </div>

      <div className="my-4 flex items-center gap-3">
        <span className="h-px flex-1 bg-[color:var(--color-border)]" aria-hidden="true" />
        <span className="text-[12px] font-medium uppercase tracking-[0.06em] text-[color:var(--color-text-muted)]">
          {t.step1.divider}
        </span>
        <span className="h-px flex-1 bg-[color:var(--color-border)]" aria-hidden="true" />
      </div>

      {errorKind === 'email_exists' && (
        <Alert tone="warn" title={t.step1.email_exists} className="mb-4">
          <Link href="/login" className="font-semibold underline">
            {t.step1.login_link}
          </Link>
        </Alert>
      )}
      {errorKind === 'generic' && (
        <Alert tone="danger" title={t.step1.error_generic_title} className="mb-4">
          {errorMessage ?? t.step1.error_generic_body}
        </Alert>
      )}

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="flex flex-col gap-3.5"
        data-component-id="CMP-R002.C006-AUTH-RegisterForm"
      >
        {/* NAME */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="reg-name"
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
              id="reg-name"
              type="text"
              autoComplete="username"
              placeholder="Tu username"
              aria-invalid={!!errors.username || undefined}
              aria-describedby={errors.username ? 'reg-name-error' : undefined}
              className={cn(
                'h-12 w-full rounded-[var(--radius-md)] border bg-[color:var(--color-surface)] pl-10 pr-3.5 text-[15px] outline-none transition',
                'border-[color:var(--color-border)] focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]',
                errors.username &&
                  'border-[color:var(--color-danger)] focus:border-[color:var(--color-danger)] focus:ring-[color-mix(in_oklch,var(--color-danger)_20%,transparent)]',
              )}
              data-component-id="CMP-R002.C006-AUTH-NameField"
              {...register('username')}
            />
          </div>
          {errors.username && (
            <span
              id="reg-name-error"
              role="alert"
              className="text-[11px] font-medium text-[color:var(--color-danger)]"
            >
              Introduce un username válido.
            </span>
          )}
        </div>

        {/* EMAIL — onBlur 3 estados · §2.2 SÍNTESIS */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="reg-email"
            className="text-[12px] font-semibold text-[color:var(--color-text)]"
          >
            {t.step1.email_label}
          </label>
          <div className="relative">
            <Mail
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[color:var(--color-text-muted)]"
              aria-hidden="true"
            />
            {emailStatus && !emailStatus.checking && emailStatus.status === 'available' && (
              <Check
                size={16}
                className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--color-success)]"
                aria-hidden="true"
              />
            )}
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              placeholder={t.step1.email_placeholder}
              aria-invalid={!!errors.email || undefined}
              aria-describedby={
                errors.email ? 'reg-email-error' : emailStatus ? 'reg-email-status' : undefined
              }
              className={cn(
                'h-12 w-full rounded-[var(--radius-md)] border bg-[color:var(--color-surface)] pl-10 pr-10 text-[15px] outline-none transition',
                'border-[color:var(--color-border)] focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]',
                emailStatus?.status === 'available' &&
                  'border-[var(--color-success)] focus:border-[var(--color-success)] focus:ring-[rgb(220,252,231)]',
                emailStatus?.status === 'pending_verification' &&
                  'border-[var(--color-warn)] focus:border-[var(--color-warn)] focus:ring-[rgb(254,243,199)]',
                emailStatus?.status === 'registered' &&
                  'border-[color:var(--color-danger)] focus:border-[color:var(--color-danger)] focus:ring-[color-mix(in_oklch,var(--color-danger)_20%,transparent)]',
                errors.email &&
                  'border-[color:var(--color-danger)] focus:border-[color:var(--color-danger)] focus:ring-[color-mix(in_oklch,var(--color-danger)_20%,transparent)]',
              )}
              data-component-id="CMP-R002.C006-AUTH-EmailField"
              data-email-status={emailStatus?.status ?? undefined}
              {...register('email', {
                onBlur: (e) => handleEmailBlur(e.target.value),
                onChange: () => {
                  if (emailStatus) setEmailStatus(null);
                },
              })}
            />
          </div>
          {errors.email && (
            <span
              id="reg-email-error"
              role="alert"
              className="text-[11px] font-medium text-[color:var(--color-danger)]"
            >
              {t.step1.email_invalid}
            </span>
          )}
          {!errors.email && emailStatus?.status === 'available' && (
            <span
              id="reg-email-status"
              className="text-[11px] font-medium text-[var(--color-success)]"
            >
              Email disponible · puedes continuar.
            </span>
          )}
          {!errors.email && emailStatus?.status === 'pending_verification' && (
            <div
              id="reg-email-status"
              className="flex items-center gap-2 text-[11px] font-medium text-[var(--color-warn)]"
            >
              <span>Ya empezaste el registro pero falta validar el email.</span>
              <button
                type="button"
                onClick={() => {
                  const v = (document.getElementById('reg-email') as HTMLInputElement)?.value;
                  if (v) router.push(`/register/verify?email=${encodeURIComponent(v)}`);
                }}
                className="font-semibold text-[var(--color-warn)] underline-offset-4 hover:underline"
              >
                Completar validación →
              </button>
            </div>
          )}
          {!errors.email && emailStatus?.status === 'registered' && (
            <span
              id="reg-email-status"
              className="text-[11px] font-medium text-[color:var(--color-danger)]"
            >
              Este email ya tiene cuenta.{' '}
              <Link href="/login" className="font-semibold underline-offset-4 hover:underline">
                Inicia sesión →
              </Link>
            </span>
          )}
          {emailStatus?.checking && (
            <span
              id="reg-email-status"
              className="text-[11px] text-[color:var(--color-text-muted)]"
            >
              Comprobando…
            </span>
          )}
        </div>

        {/* PASSWORD + STRENGTH METER */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="reg-password"
            className="text-[12px] font-semibold text-[color:var(--color-text)]"
          >
            {t.step1.password_label}
          </label>
          <PasswordField
            id="reg-password"
            autoComplete="new-password"
            placeholder={t.step1.password_placeholder}
            invalid={!!errors.password}
            showLabel={t.step1.show_password}
            hideLabel={t.step1.hide_password}
            leadingIcon={<Lock size={16} aria-hidden="true" />}
            data-component-id="CMP-R002.C006-AUTH-PasswordField"
            {...register('password')}
          />
          {errors.password && (
            <span
              id="reg-password-error"
              role="alert"
              className="text-[11px] font-medium text-[color:var(--color-danger)]"
            >
              {t.step1.password_min}
            </span>
          )}
          <PasswordStrengthMeter password={passwordValue} />
        </div>

        {/* PASSWORD CONFIRM */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="reg-password-confirm"
            className="text-[12px] font-semibold text-[color:var(--color-text)]"
          >
            {t.step1.password_confirm_label}
          </label>
          <PasswordField
            id="reg-password-confirm"
            autoComplete="new-password"
            placeholder={t.step1.password_confirm_placeholder}
            invalid={!!errors.password_confirm}
            showLabel={t.step1.show_password}
            hideLabel={t.step1.hide_password}
            leadingIcon={<Lock size={16} aria-hidden="true" />}
            data-component-id="CMP-R002.C006-AUTH-PasswordConfirmField"
            {...register('password_confirm')}
          />
          {errors.password_confirm && (
            <span
              id="reg-password-confirm-error"
              role="alert"
              className="text-[11px] font-medium text-[color:var(--color-danger)]"
            >
              {t.step1.password_confirm_mismatch}
            </span>
          )}
        </div>

        {/* PROMO TOGGLE — cupón / licencia */}
        <PromoToggle
          onApply={(promo) => {
            setLocalPromo(promo);
          }}
        />

        {/* ACCEPTANCE — T&C + Privacy + Marketing */}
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
            data-component-id="CMP-R002.C006-AUTH-AcceptTerms"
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
            data-component-id="CMP-R002.C006-AUTH-AcceptPrivacy"
            {...register('accepted_privacy')}
          />
          <Checkbox
            label={t.step1.accept_marketing}
            data-component-id="CMP-R002.C006-AUTH-AcceptMarketing"
            {...register('marketing_opt_in')}
          />
        </div>

        {requiredAlert && (
          <p role="alert" className="text-[12px] font-medium text-[color:var(--color-danger)]">
            {t.step1.accept_required_alert}
          </p>
        )}

        {/* SUBMIT */}
        <button
          type="submit"
          disabled={submitting}
          className={cn(
            'mt-1 inline-flex h-12 w-full items-center justify-center rounded-[var(--radius-md)] bg-[color:var(--color-primary)] text-[15px] font-semibold text-white transition',
            'shadow-[var(--shadow-cta)] hover:bg-[color:var(--color-primary-deep)] hover:-translate-y-px active:translate-y-0',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]',
            'disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:translate-y-0',
          )}
          data-component-id="CMP-R002.C006-AUTH-SubmitButton"
        >
          {submitting ? t.step1.submit_loading : t.step1.submit}
        </button>

        <p className="text-center text-[13px] text-[color:var(--color-text-muted)]">
          {t.step1.have_account_q}{' '}
          <Link
            href="/login"
            className="font-semibold text-[color:var(--color-primary)] underline-offset-4 hover:underline"
            data-component-id="CMP-R002.C006-AUTH-LoginLink-bottom"
          >
            {t.step1.login_link}
          </Link>
        </p>
      </form>
    </AuthSplitShell>
  );
}
