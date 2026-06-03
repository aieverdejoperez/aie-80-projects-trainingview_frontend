'use client';

import { Alert } from '@/components/ui/alert';
import { Checkbox } from '@/components/ui/checkbox';
import { Logo } from '@/components/ui/logo';
import { PasswordField } from '@/components/ui/password-field';
import { SocialButton, type SocialProvider } from '@/components/ui/social-button';
import {
  type AuthInitialIntent,
  type AuthLoginRequest,
  AuthLoginRequestSchema,
  loginRequest,
  ssoStartRequest,
} from '@/features/auth/api/contracts';
import { normalizeApiError } from '@/lib/api/api-error';
import { useAuthStore } from '@/lib/auth/store';
import { AUTH_DICTIONARIES } from '@/lib/i18n/dictionaries/auth';
import { Link } from '@/lib/i18n/link';
import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { useDict } from '@/lib/i18n/provider';
import { ROUTES } from '@/lib/routes/gen';
import { cn } from '@/lib/utils/cn';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check, Lock, Mail } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { LocaleSwitcher } from './locale-switcher';

// CMP-R002.C001-AUTH-LoginSplit — réplica fiel del Figma del usuario (split-screen)
// + skills /ui-ux-pro-max + /impeccable + /frontend-design.
// Cubre estados R002.C001 default, R002.C002 error, R002.C003 SSO trio.

type LoginErrorKind = 'invalid_credentials' | 'account_blocked' | 'generic';

const INTENTS: ReadonlyArray<{
  value: AuthInitialIntent;
  key: 'intent_athlete' | 'intent_pro' | 'intent_business';
}> = [
  { value: 'athlete', key: 'intent_athlete' },
  { value: 'pro', key: 'intent_pro' },
  { value: 'business', key: 'intent_business' },
];

export function LoginSplit() {
  const t = useDict(AUTH_DICTIONARIES);
  const router = useLocalizedRouter();
  const searchParams = useSearchParams();
  const login = useAuthStore((s) => s.login);

  const [intent, setIntent] = useState<AuthInitialIntent>('athlete');
  const [submitting, setSubmitting] = useState(false);
  const [ssoLoading, setSsoLoading] = useState<SocialProvider | null>(null);
  const [errorKind, setErrorKind] = useState<LoginErrorKind | null>(null);

  // Dev-only prefill controlado por env (no leak en prod).
  // SECURITY (TV-541/C1): gate detrás de NODE_ENV !== 'production' para que tree-shaker
  // elimine los literales en build de prod. Sin fallback hardcoded (audit 2026-05-21).
  const isDev = process.env.NODE_ENV !== 'production';
  const devPrefill = isDev && process.env.NEXT_PUBLIC_DEV_PREFILL_LOGIN !== 'false';
  const devEmail = devPrefill ? (process.env.NEXT_PUBLIC_DEV_PREFILL_EMAIL ?? '') : '';
  const devPassword = devPrefill ? (process.env.NEXT_PUBLIC_DEV_PREFILL_PASSWORD ?? '') : '';

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AuthLoginRequest>({
    resolver: zodResolver(AuthLoginRequestSchema),
    defaultValues: {
      email: devPrefill ? devEmail : '',
      password: devPrefill ? devPassword : '',
      remember: false,
      initial_intent: 'athlete',
    },
  });

  useEffect(() => {
    const queryIntent = searchParams.get('intent');
    if (queryIntent === 'athlete' || queryIntent === 'pro' || queryIntent === 'business') {
      setIntent(queryIntent);
    }
  }, [searchParams]);

  async function onSubmit(values: AuthLoginRequest) {
    setSubmitting(true);
    setErrorKind(null);
    try {
      const response = await loginRequest({ ...values, initial_intent: intent });
      if (response.requires_2fa) {
        const challenge = response.challenge_token;
        if (!challenge) {
          setErrorKind('generic');
          return;
        }
        const params = new URLSearchParams({ challenge });
        router.push(`${ROUTES.auth.login.twoFa()}?${params.toString()}`);
        return;
      }
      login(values.email, response.access_token, response.session_id);
      const from = searchParams.get('from') ?? ROUTES.app.home();
      router.push(from);
      router.refresh();
    } catch (error) {
      const apiError = await normalizeApiError(error);
      if (
        apiError.status === 401 ||
        apiError.code === 'invalid_credentials' ||
        apiError.code === 'invalid_token'
      ) {
        setErrorKind('invalid_credentials');
      } else if (
        apiError.status === 429 ||
        apiError.code === 'account_blocked' ||
        apiError.code === 'too_many_attempts' ||
        apiError.code === 'rate_limited'
      ) {
        setErrorKind('account_blocked');
      } else {
        setErrorKind('generic');
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSso(provider: SocialProvider) {
    setSsoLoading(provider);
    try {
      const { redirect_url } = await ssoStartRequest({
        provider,
        intent: 'login',
        initial_intent: intent,
      });
      window.location.href = redirect_url;
    } catch (error) {
      const apiError = await normalizeApiError(error);
      if (
        apiError.status === 429 ||
        apiError.code === 'account_blocked' ||
        apiError.code === 'too_many_attempts' ||
        apiError.code === 'rate_limited'
      ) {
        setErrorKind('account_blocked');
      } else {
        setErrorKind('generic');
      }
      setSsoLoading(null);
    }
  }

  const errorContent =
    errorKind &&
    (errorKind === 'invalid_credentials'
      ? { title: t.errors.invalid_credentials_title, body: t.errors.invalid_credentials_body }
      : errorKind === 'account_blocked'
        ? { title: t.errors.blocked_title, body: t.errors.blocked_body }
        : { title: t.errors.generic_title, body: t.errors.generic_body });

  return (
    <div data-page-id="PAGE-R002.C001-login-default" className="min-h-screen">
      {/* ─── TOPBAR — FLW-R002.C001-to-register, locale switch ─── */}
      <header
        className="flex h-[72px] items-center justify-between border-b border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-6 lg:px-20"
        data-component-id="CMP-R002.C001-AUTH-TopBar"
      >
        <Link
          href="/"
          aria-label="TrainingView"
          className="rounded-[var(--radius-sm)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
        >
          <Logo variant="horizontal" tone="brand" size={28} />
        </Link>

        <div className="flex items-center gap-4">
          <LocaleSwitcher />
          <span className="hidden text-[13px] text-[color:var(--color-text-muted)] sm:inline">
            {t.topbar.no_account}
          </span>
          <Link
            href={ROUTES.auth.signUp()}
            className="text-[14px] font-semibold text-[color:var(--color-primary)] underline-offset-4 hover:underline"
            data-component-id="CMP-R002.C001-AUTH-RegisterLink-top"
          >
            {t.topbar.register_cta}
          </Link>
        </div>
      </header>

      {/* ─── SPLIT BODY — 2 columns lg+ · stack mobile ─── */}
      <div className="grid min-h-[calc(100vh-72px)] grid-cols-1 lg:grid-cols-2">
        {/* LEFT: Brand panel — gradient navy + value props */}
        <aside
          className="relative hidden overflow-hidden px-[72px] py-[60px] lg:flex lg:flex-col lg:justify-between"
          style={{
            background:
              'linear-gradient(135deg, var(--color-primary-deep) 0%, var(--color-primary) 60%, var(--color-primary-light) 100%)',
          }}
          data-component-id="CMP-R002.C001-AUTH-BrandPanel"
        >
          {/* Backdrop ornamental */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-60"
            style={{
              backgroundImage:
                'radial-gradient(circle at 80% 0%, color-mix(in oklch, var(--color-accent) 24%, transparent), transparent 55%), radial-gradient(circle at 0% 100%, color-mix(in oklch, var(--color-primary-light) 30%, transparent), transparent 50%)',
            }}
          />

          <div className="relative tv-hero-entrance">
            <Logo variant="horizontal" tone="inverse" size={48} className="mb-4" />
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-white/65">
              {t.brand_panel.eyebrow}
            </p>
          </div>

          <div className="relative max-w-[576px] tv-fade-up tv-stagger-2">
            <h2 className="font-[family-name:var(--font-display)] text-[40px] font-bold leading-[1.05] tracking-[-0.02em] text-white">
              {t.brand_panel.headline_a}
              <br />
              {t.brand_panel.headline_b}
              <br />
              {t.brand_panel.headline_c}
            </h2>
            <p className="mt-5 max-w-[520px] text-[16px] leading-relaxed text-white/85">
              {t.brand_panel.subhead}
            </p>

            <ul className="mt-8 space-y-3">
              {[
                t.brand_panel.bullet_siku,
                t.brand_panel.bullet_scope,
                t.brand_panel.bullet_trainlink,
              ].map((label, i) => (
                <li
                  key={label}
                  className={cn('flex items-center gap-3 tv-fade-up', `tv-stagger-${i + 3}`)}
                >
                  <span
                    className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full"
                    style={{ background: 'var(--color-accent)' }}
                    aria-hidden="true"
                  >
                    <Check size={12} strokeWidth={3} className="text-white" />
                  </span>
                  <span className="text-[14px] font-medium text-white/90">{label}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        {/* RIGHT: Login card — 480×680 white card with full form */}
        <section
          className="flex items-center justify-center px-4 py-10 lg:px-20"
          style={{ background: 'var(--color-surface-muted)' }}
        >
          <div
            className="tv-fade-up w-full max-w-[480px] rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-8 shadow-[var(--shadow-lg)] sm:p-9"
            data-component-id="CMP-R002.C001-AUTH-LoginCard"
            data-figma-frame="R002.C001"
          >
            <div className="mb-6 flex flex-col gap-1">
              <h1 className="font-[family-name:var(--font-display)] text-[26px] font-bold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
                {t.card.title}
              </h1>
              <p className="text-[14px] text-[color:var(--color-text-muted)]">{t.card.subtitle}</p>
            </div>

            {/* INTENT TABS — RN-A-000: NO cambia flujo, persiste users.initial_intent.
                Container h-11 (44px) inmutable; padding 2px → buttons h-10 (40px) interior. */}
            <div
              role="tablist"
              aria-label="Initial intent"
              className="mb-5 flex h-11 items-center gap-1 rounded-[var(--radius-md)] bg-[color:var(--color-surface-muted)] p-0.5"
              data-component-id="CMP-R002.C001-AUTH-IntentTabs"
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
                    data-component-id={`CMP-R002.C001-AUTH-IntentTab-${value}`}
                  >
                    {t.card[key]}
                  </button>
                );
              })}
            </div>

            {errorContent && (
              <Alert tone="danger" title={errorContent.title} className="mb-4">
                {errorContent.body}
              </Alert>
            )}

            {/* SSO trio — Google / Apple / Microsoft */}
            <div className="flex flex-col gap-2.5">
              <SocialButton
                provider="google"
                onClick={() => handleSso('google')}
                disabled={ssoLoading !== null}
                data-component-id="CMP-R002.C001-AUTH-SsoGoogle"
              >
                {t.card.sso_google}
              </SocialButton>
              <SocialButton
                provider="apple"
                onClick={() => handleSso('apple')}
                disabled={ssoLoading !== null}
                data-component-id="CMP-R002.C001-AUTH-SsoApple"
              >
                {t.card.sso_apple}
              </SocialButton>
              <SocialButton
                provider="microsoft"
                onClick={() => handleSso('microsoft')}
                disabled={ssoLoading !== null}
                data-component-id="CMP-R002.C001-AUTH-SsoMicrosoft"
              >
                {t.card.sso_microsoft}
              </SocialButton>
            </div>

            {/* DIVIDER */}
            <div className="my-5 flex items-center gap-3">
              <span className="h-px flex-1 bg-[color:var(--color-border)]" aria-hidden="true" />
              <span className="text-[12px] font-medium uppercase tracking-[0.06em] text-[color:var(--color-text-muted)]">
                {t.card.divider}
              </span>
              <span className="h-px flex-1 bg-[color:var(--color-border)]" aria-hidden="true" />
            </div>

            <form
              onSubmit={handleSubmit(onSubmit)}
              noValidate
              className="flex flex-col gap-4"
              data-component-id="CMP-R002.C001-AUTH-LoginForm"
            >
              {/* EMAIL */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="email"
                  className="text-[12px] font-semibold text-[color:var(--color-text)]"
                >
                  {t.card.email_label}
                </label>
                <div className="relative">
                  <Mail
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[color:var(--color-text-muted)]"
                    aria-hidden="true"
                  />
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder={t.card.email_placeholder}
                    aria-invalid={!!errors.email || undefined}
                    aria-describedby={errors.email ? 'email-error' : undefined}
                    className={cn(
                      'h-12 w-full rounded-[var(--radius-md)] border bg-[color:var(--color-surface)] pl-10 pr-3.5 text-[15px] outline-none transition',
                      'border-[color:var(--color-border)] focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]',
                      errors.email &&
                        'border-[color:var(--color-danger)] focus:border-[color:var(--color-danger)] focus:ring-[color-mix(in_oklch,var(--color-danger)_20%,transparent)]',
                    )}
                    data-component-id="CMP-R002.C001-AUTH-EmailField"
                    {...register('email')}
                  />
                </div>
                {errors.email && (
                  <span
                    id="email-error"
                    role="alert"
                    className="text-[11px] font-medium text-[color:var(--color-danger)]"
                  >
                    {t.card.email_invalid}
                  </span>
                )}
              </div>

              {/* PASSWORD */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="password"
                  className="text-[12px] font-semibold text-[color:var(--color-text)]"
                >
                  {t.card.password_label}
                </label>
                <PasswordField
                  id="password"
                  autoComplete="current-password"
                  placeholder={t.card.password_placeholder}
                  invalid={!!errors.password}
                  showLabel={t.card.show_password}
                  hideLabel={t.card.hide_password}
                  leadingIcon={<Lock size={16} aria-hidden="true" />}
                  data-component-id="CMP-R002.C001-AUTH-PasswordField"
                  {...register('password')}
                />
                {errors.password && (
                  <span
                    id="password-error"
                    role="alert"
                    className="text-[11px] font-medium text-[color:var(--color-danger)]"
                  >
                    {t.card.password_required}
                  </span>
                )}
              </div>

              {/* REMEMBER + FORGOT */}
              <div className="flex items-center justify-between">
                <Checkbox label={t.card.remember} {...register('remember')} />
                <Link
                  href={ROUTES.auth.recovery()}
                  className="text-[13px] font-semibold text-[color:var(--color-primary)] underline-offset-4 hover:underline"
                  data-component-id="CMP-R002.C001-AUTH-ForgotLink"
                >
                  {t.card.forgot}
                </Link>
              </div>

              {/* SUBMIT */}
              <button
                type="submit"
                disabled={submitting}
                className={cn(
                  'mt-2 inline-flex h-12 w-full items-center justify-center rounded-[var(--radius-md)] bg-[color:var(--color-primary)] text-[15px] font-semibold text-white transition',
                  'shadow-[var(--shadow-cta)] hover:bg-[color:var(--color-primary-deep)] hover:-translate-y-px active:translate-y-0',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]',
                  'disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:translate-y-0',
                )}
                data-component-id="CMP-R002.C001-AUTH-SubmitButton"
              >
                {submitting ? t.card.submit_loading : t.card.submit}
              </button>

              {/* FOOTER LINKS */}
              <p className="mt-1 text-center text-[13px] text-[color:var(--color-text-muted)]">
                {t.card.no_account_q}{' '}
                <Link
                  href={ROUTES.auth.signUp()}
                  className="font-semibold text-[color:var(--color-primary)] underline-offset-4 hover:underline"
                  data-component-id="CMP-R002.C001-AUTH-RegisterLink-bottom"
                >
                  {t.card.register_link}
                </Link>
              </p>
              <p className="text-center text-[12px] text-[color:var(--color-text-faint)]">
                {t.card.magic_link_q}{' '}
                <Link
                  href={ROUTES.auth.login.magicLink()}
                  className="underline underline-offset-4 hover:text-[color:var(--color-text-muted)]"
                  data-component-id="CMP-R002.C001-AUTH-MagicLink"
                >
                  {t.card.magic_link_cta}
                </Link>
              </p>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
