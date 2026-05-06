'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Divider } from '@/components/ui/divider';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { PasswordField } from '@/components/ui/password-field';
import { SocialButton } from '@/components/ui/social-button';
import { normalizeApiError } from '@/lib/api/api-error';
import {
  AuthLoginRequestSchema,
  type AuthLoginRequest,
  loginRequest,
  ssoStartRequest,
} from '@/lib/api/contracts/auth.contract';
import { useAuthStore } from '@/lib/auth/store';

// CMP-R01.C01-AUTH-LoginForm — covers R01.C01 Default, R01.C02 Error state, R01.C04 SSO buttons.

type LoginErrorKind = 'invalid_credentials' | 'account_blocked' | 'generic';

function getErrorMessage(kind: LoginErrorKind): { title: string; body: string } {
  switch (kind) {
    case 'invalid_credentials':
      return {
        title: 'Credenciales incorrectas',
        body: 'El email o la contraseña no son correctos. Inténtalo de nuevo.',
      };
    case 'account_blocked':
      return {
        title: 'Cuenta bloqueada temporalmente',
        body: 'Demasiados intentos. Espera 15 minutos o recupera tu contraseña.',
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
  const [errorKind, setErrorKind] = useState<LoginErrorKind | null>(null);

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
    setErrorKind(null);
    try {
      const response = await loginRequest(values);
      if (response.requires_2fa) {
        const challenge = response.challenge_token;
        if (!challenge) {
          setErrorKind('generic');
          return;
        }
        const params = new URLSearchParams({ challenge });
        router.push(`/login/2fa?${params.toString()}`);
        return;
      }
      login(values.email, response.access_token, response.session_id);
      const from = searchParams.get('from') ?? '/inicio';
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
        setErrorKind('account_blocked');
      } else {
        setErrorKind('generic');
      }
      setSsoLoading(null);
    }
  }

  const err = errorKind && getErrorMessage(errorKind);

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-4"
      noValidate
      data-component-id="CMP-R01.C01-AUTH-LoginForm"
    >
      {err && (
        <Alert tone="danger" title={err.title}>
          {err.body}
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
        disabled={submitting}
        data-component-id="CMP-R01.C01-AUTH-SubmitButton"
      >
        {submitting ? 'Entrando…' : 'Iniciar sesión'}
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
