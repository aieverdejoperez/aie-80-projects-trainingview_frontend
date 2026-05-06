'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Divider } from '@/components/ui/divider';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { PasswordField } from '@/components/ui/password-field';
import { SocialButton } from '@/components/ui/social-button';
import {
  AuthLoginRequestSchema,
  type AuthLoginRequest,
  loginRequest,
  ssoStartRequest,
} from '@/lib/api/contracts/auth.contract';
import { useAuthStore } from '@/lib/auth/store';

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
        body: 'Redirigiendo a la pantalla de 2FA…',
      };
    default:
      return {
        title: 'No hemos podido iniciar sesión',
        body: 'Algo ha fallado. Prueba de nuevo en unos segundos.',
      };
  }
}

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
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
  const devPrefill = process.env.NEXT_PUBLIC_DEV_PREFILL_LOGIN !== 'false';
  const devEmail = process.env.NEXT_PUBLIC_DEV_PREFILL_EMAIL ?? 'marti.verdejo@trainingview.es';
  const devPassword = process.env.NEXT_PUBLIC_DEV_PREFILL_PASSWORD ?? '123456789';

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
    try {
      const response = await loginRequest(values);
      if (response.requires_2fa) {
        // R002.C007 transition state · auto-redirect 1500ms
        setErrorState({ kind: '2fa_redirect' });
        const params = new URLSearchParams({ challenge: response.token.access });
        setTimeout(() => router.push(`/login/2fa?${params.toString()}`), 1500);
        return;
      }
      login(response.user.email);
      const from = searchParams.get('from') ?? '/inicio';
      router.push(from);
      router.refresh();
    } catch (error) {
      const err = error as { message?: string; response?: { status?: number; json?: () => Promise<unknown> } };
      const message = err?.message ?? '';
      let payload: { attempts?: number; max_attempts?: number; retry_after_seconds?: number; error?: string } = {};
      try {
        if (err?.response?.json) payload = (await err.response.json()) as typeof payload;
      } catch {
        /* ignore */
      }
      if (message.includes('429')) {
        const retry = payload.retry_after_seconds ?? 60;
        setErrorState({ kind: 'too_many_attempts', retry_after_seconds: retry });
        setRetryCountdown(retry);
      } else if (message.includes('423')) {
        setErrorState({ kind: 'account_blocked' });
      } else if (message.includes('401')) {
        setErrorState({
          kind: 'invalid_credentials',
          attempts: payload.attempts,
          max_attempts: payload.max_attempts,
        });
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
      const { recoveryRequestRequest } = await import('@/lib/api/contracts/auth.contract');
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
    } catch {
      setErrorState({ kind: 'generic' });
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
          data-component-id="CMP-R01.C01-AUTH-EmailField"
          {...register('email')}
        />
      </FormField>

      <FormField
        label="Contraseña"
        htmlFor="password"
        required
        error={errors.password && 'La contraseña no puede estar vacía.'}
      >
        <PasswordField
          id="password"
          autoComplete="current-password"
          invalid={!!errors.password}
          data-component-id="CMP-R01.C01-AUTH-PasswordField"
          {...register('password')}
        />
      </FormField>

      <div className="flex items-center justify-between">
        <Checkbox label="Recuérdame" {...register('remember')} />
        <Link
          href="/recovery"
          className="text-[12px] font-medium text-[color:var(--color-primary)] hover:underline"
        >
          ¿Olvidaste la contraseña?
        </Link>
      </div>

      <Button
        type="submit"
        full
        disabled={ctaDisabled}
        data-component-id="CMP-R01.C01-AUTH-SubmitButton"
      >
        {submitting
          ? 'Entrando…'
          : retryCountdown > 0
            ? `Reintenta en ${retryCountdown}s`
            : 'Iniciar sesión'}
      </Button>

      <p className="text-center text-[13px] text-[color:var(--color-text-muted)]">
        ¿No tienes cuenta?{' '}
        <Link href="/register" className="font-semibold text-[color:var(--color-primary)]">
          Regístrate
        </Link>
      </p>

      <p className="text-center text-[12px] text-[color:var(--color-text-faint)]">
        ¿Prefieres entrar sin contraseña?{' '}
        <Link href="/login/magic-link" className="underline">
          Recibe un enlace por email
        </Link>
      </p>
    </form>
  );
}
