'use client';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Divider } from '@/components/ui/divider';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { PasswordField } from '@/components/ui/password-field';
import { SocialButton } from '@/components/ui/social-button';
import {
  type AuthLoginRequest,
  AuthLoginRequestSchema,
  loginRequest,
  ssoStartRequest,
} from '@/features/auth/api/contracts';
import { AUTH_ME_QUERY_KEY } from '@/features/auth/api/queries';
import { normalizeApiError } from '@/lib/api/api-error';
import { useAuthStore } from '@/lib/auth/store';
import { Link } from '@/lib/i18n/link';
import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { ROUTES } from '@/lib/routes/gen';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';

// CMP-R01.C01-AUTH-LoginForm — covers R002.C001..C007 redesign:
//   C001 default · C002 filled-pre-submit · C003 submitting · C004 bad-cred (counter)
//   C005 rate-limit-429 (countdown) · C006 account-locked · C007 2fa-required transition.

type LoginErrorKind =
  | 'invalid_credentials'
  | 'account_blocked'
  | 'too_many_attempts'
  | '2fa_redirect'
  | 'generic';

interface LoginErrorState {
  kind: LoginErrorKind;
  attempts?: number;
  max_attempts?: number;
  retry_after_seconds?: number;
}

function getErrorMessage(state: LoginErrorState): { title: string; body: string } {
  switch (state.kind) {
    case 'invalid_credentials': {
      const counter =
        state.attempts && state.max_attempts
          ? ` · Intento ${state.attempts} de ${state.max_attempts}.`
          : '';
      return {
        title: 'Credenciales incorrectas',
        body: `El email o la contraseña no son correctos. Inténtalo de nuevo.${counter}`,
      };
    }
    case 'too_many_attempts':
      return {
        title: 'Demasiados intentos fallidos',
        body: state.retry_after_seconds
          ? `Por seguridad hemos bloqueado el inicio temporalmente. Reintenta en ${state.retry_after_seconds}s.`
          : 'Por seguridad hemos bloqueado el inicio temporalmente. Espera unos segundos e inténtalo de nuevo.',
      };
    case 'account_blocked':
      return {
        title: 'Cuenta bloqueada por seguridad',
        body: 'Hemos detectado actividad inusual. Te hemos enviado un email para desbloquearla.',
      };
    case '2fa_redirect':
      return {
        title: 'Verificación en dos pasos requerida',
        body: 'Redirigiendo a la pantalla de 2FA...',
      };
    default:
      return {
        title: 'No hemos podido iniciar sesión',
        body: 'Algo ha fallado. Prueba de nuevo en unos segundos.',
      };
  }
}

export function LoginForm() {
  const router = useLocalizedRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const login = useAuthStore((s) => s.login);
  const [submitting, setSubmitting] = useState(false);
  const [ssoLoading, setSsoLoading] = useState<'google' | 'apple' | null>(null);
  const [errorState, setErrorState] = useState<LoginErrorState | null>(null);
  const [retryCountdown, setRetryCountdown] = useState(0);

  useEffect(() => {
    if (retryCountdown <= 0) return;
    const t = setInterval(() => setRetryCountdown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [retryCountdown]);

  // Dev-only prefill — flujo circular Landing → /login (campos ya rellenados) → /inicio.
  // Mismo patrón que NEXT_PUBLIC_MOCK_AUTH_DEFAULT: activo salvo opt-out explícito.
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
    },
  });

  async function onSubmit(values: AuthLoginRequest) {
    setSubmitting(true);
    setErrorState(null);
    setRetryCountdown(0);
    try {
      const response = await loginRequest(values);
      if (response.requires_2fa) {
        const challenge = response.challenge_token;
        if (!challenge) {
          setErrorState({ kind: 'generic' });
          return;
        }
        const params = new URLSearchParams({ challenge });
        router.push(`${ROUTES.auth.login.twoFa()}?${params.toString()}`);
        return;
      }
      login(values.email, response.access_token, response.session_id);
      if (response.user) {
        queryClient.setQueryData(AUTH_ME_QUERY_KEY, response.user);
      }
      const from = searchParams.get('from') ?? ROUTES.app.home();
      router.push(from);
    } catch (error) {
      const apiError = await normalizeApiError(error);
      const details = apiError.details as { attempts?: number; max_attempts?: number } | undefined;
      if (
        apiError.status === 401 ||
        apiError.code === 'invalid_credentials' ||
        apiError.code === 'invalid_token'
      ) {
        setErrorState({
          kind: 'invalid_credentials',
          attempts: details?.attempts,
          max_attempts: details?.max_attempts,
        });
      } else if (
        apiError.status === 429 ||
        apiError.code === 'too_many_attempts' ||
        apiError.code === 'rate_limited'
      ) {
        const retry = apiError.retryAfterSeconds ?? 60;
        setErrorState({ kind: 'too_many_attempts', retry_after_seconds: retry });
        setRetryCountdown(retry);
      } else if (apiError.status === 423 || apiError.code === 'account_blocked') {
        setErrorState({ kind: 'account_blocked' });
      } else {
        setErrorState({ kind: 'generic' });
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function resendUnlockEmail() {
    // Mock: usa endpoint existente recovery-request para emular re-envío de email de desbloqueo.
    const email = (document.getElementById('email') as HTMLInputElement)?.value;
    if (!email) return;
    try {
      const { recoveryRequestRequest } = await import('@/features/auth/api/contracts');
      await recoveryRequestRequest({ email });
    } catch {
      /* anti-enum: silent */
    }
  }

  async function handleSso(provider: 'google' | 'apple') {
    setSsoLoading(provider);
    try {
      const { redirect_url } = await ssoStartRequest({ provider, intent: 'login' });
      window.location.href = redirect_url;
    } catch (error) {
      const apiError = await normalizeApiError(error);
      if (
        apiError.status === 429 ||
        apiError.code === 'account_blocked' ||
        apiError.code === 'too_many_attempts' ||
        apiError.code === 'rate_limited'
      ) {
        setErrorState({ kind: 'account_blocked' });
      } else {
        setErrorState({ kind: 'generic' });
      }
      setSsoLoading(null);
    }
  }

  const err = errorState && getErrorMessage(errorState);
  const ctaDisabled = submitting || retryCountdown > 0;

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-4"
      noValidate
      data-component-id="CMP-R01.C01-AUTH-LoginForm"
    >
      {err && errorState && (
        <Alert
          tone={
            errorState.kind === 'too_many_attempts'
              ? 'warn'
              : errorState.kind === '2fa_redirect'
                ? 'info'
                : 'danger'
          }
          title={err.title}
        >
          {err.body}
          {errorState.kind === 'account_blocked' && (
            <>
              <br />
              <button
                type="button"
                onClick={resendUnlockEmail}
                className="mt-1 text-[13px] font-semibold underline-offset-4 hover:underline"
              >
                Reenviar email de desbloqueo
              </button>
            </>
          )}
        </Alert>
      )}

      <div className="flex flex-col gap-2">
        <SocialButton
          provider="google"
          onClick={() => handleSso('google')}
          disabled={ssoLoading !== null}
          data-component-id="CMP-R01.C04-AUTH-SsoGoogle"
        />
        <SocialButton
          provider="apple"
          onClick={() => handleSso('apple')}
          disabled={ssoLoading !== null}
          data-component-id="CMP-R01.C04-AUTH-SsoApple"
        />
      </div>

      <Divider>o con email</Divider>

      <FormField
        label="Email"
        htmlFor="email"
        required
        error={errors.email && 'Introduce un email válido.'}
      >
        <Input
          id="email"
          type="email"
          autoComplete="email"
          invalid={!!errors.email}
          disabled={submitting}
          {...register('email')}
        />
      </FormField>

      <FormField
        label="Contraseña"
        htmlFor="password"
        required
        error={errors.password && 'Introduce tu contraseña.'}
      >
        <PasswordField
          id="password"
          autoComplete="current-password"
          invalid={!!errors.password}
          disabled={submitting}
          {...register('password')}
        />
      </FormField>

      <div className="flex items-center justify-between gap-3">
        <Checkbox
          id="remember"
          label="Recordarme"
          disabled={submitting}
          {...register('remember')}
        />
        <Link
          href={ROUTES.auth.recovery()}
          className="text-[13px] font-medium text-[color:var(--color-primary)] hover:underline"
        >
          ¿Has olvidado tu contraseña?
        </Link>
      </div>

      <Button type="submit" full disabled={ctaDisabled}>
        {submitting ? 'Entrando...' : 'Entrar'}
      </Button>
    </form>
  );
}
