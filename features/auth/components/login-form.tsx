// LoginForm — canonical reference implementation of the new auth feature.
//
// Demonstrates the full chain end-to-end:
//   - useTypedForm from @/shared/forms  (single sanctioned react-hook-form entry)
//   - Primitives from @/shared/ui       (token-only styling, no hex/no bg-*)
//   - eventId from @/shared/analytics    (typed registry, mandatory on Button)
//   - Contracts from @/features/auth/api (Zod schemas + typed call functions)
//
// The legacy 301-line login-form.tsx under components/auth/ stays in place
// during the migration so existing routes keep working. New routes import
// this component instead.

'use client';

import { useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { useTrack } from '@/shared/analytics';
import { useTypedForm } from '@/shared/forms';
import {
  Button,
  Card,
  CardDescription,
  CardTitle,
  Checkbox,
  FormField,
  Label,
  Text,
} from '@/shared/ui';

import { AuthLoginRequestSchema, loginRequest, ssoStartRequest } from '../api/contracts';
import { AUTH_ME_QUERY_KEY } from '../api/queries';
import { setAccessToken } from '../store';

interface LoginFormError {
  code:
    | 'invalid_credentials'
    | 'too_many_attempts'
    | 'account_blocked'
    | 'requires_2fa'
    | 'generic';
  message: string;
  retryAfterSeconds?: number;
}

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const queryClient = useQueryClient();
  const track = useTrack();
  const [serverError, setServerError] = useState<LoginFormError | null>(null);

  const form = useTypedForm({
    schema: AuthLoginRequestSchema,
    eventId: 'auth.login.submit',
    eventProps: { method: 'password' },
    defaultValues: { email: '', password: '', remember: false },
    onSubmit: async (values) => {
      setServerError(null);
      try {
        const response = await loginRequest(values);
        if (response.access_token) {
          setAccessToken(response.access_token);
        }
        if (response.requires_2fa) {
          track('auth.login.success', { next: '2fa' });
          router.push(`/login/2fa?challenge=${response.challenge_token ?? ''}`);
          return;
        }
        track('auth.login.success', { next: 'home' });
        await queryClient.invalidateQueries({ queryKey: AUTH_ME_QUERY_KEY });
        router.push(params.get('next') ?? '/inicio');
      } catch (err) {
        const code = mapErrorCode(err);
        track('auth.login.error', { reason: code });
        setServerError({ code, message: humanMessage(code, err) });
      }
    },
  });

  return (
    <Card padding="lg" elevation="md" radius="xl" className="w-full max-w-md">
      <CardTitle>Iniciar sesión</CardTitle>
      <CardDescription>Accede a tu cuenta de TrainingView.</CardDescription>

      <form
        onSubmit={form.submit}
        className="mt-6 flex flex-col gap-4"
        noValidate
        aria-busy={form.formState.isSubmitting || undefined}
      >
        <FormField
          {...form.register('email')}
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          required
          error={form.formState.errors.email?.message}
        />
        <FormField
          {...form.register('password')}
          name="password"
          label="Contraseña"
          type="password"
          autoComplete="current-password"
          required
          error={form.formState.errors.password?.message}
        />

        <div className="flex items-center gap-2">
          <Checkbox id="login-remember" {...form.register('remember')} />
          <Label htmlFor="login-remember" className="cursor-pointer font-normal">
            Recordarme durante 90 días
          </Label>
        </div>

        {serverError && (
          <Text size="sm" tone="danger" role="alert">
            {serverError.message}
          </Text>
        )}

        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          eventId="auth.login.submit"
          eventProps={{ method: 'password' }}
          loading={form.formState.isSubmitting}
        >
          Acceder
        </Button>

        <div className="flex items-center justify-between">
          <Link
            href="/recovery"
            className="text-sm text-[var(--color-primary)] underline-offset-4 hover:underline"
          >
            ¿Olvidaste tu contraseña?
          </Link>
          <Link
            href="/register"
            className="text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
          >
            Crear cuenta
          </Link>
        </div>
      </form>

      <SsoBlock onClick={() => track('auth.login.submit', { method: 'sso' })} />
    </Card>
  );
}

function SsoBlock({ onClick }: { onClick: () => void }) {
  const router = useRouter();
  return (
    <div className="mt-6 flex flex-col gap-2">
      <Text size="xs" tone="faint" align="center">
        o continúa con
      </Text>
      <div className="grid grid-cols-3 gap-2">
        {(['google', 'apple', 'microsoft'] as const).map((provider) => (
          <Button
            key={provider}
            variant="secondary"
            size="md"
            eventId="auth.sso.start"
            eventProps={{ provider }}
            onClick={async () => {
              onClick();
              const { redirect_url } = await ssoStartRequest({
                provider,
                intent: 'login',
              });
              router.push(redirect_url);
            }}
          >
            {provider}
          </Button>
        ))}
      </div>
    </div>
  );
}

function mapErrorCode(err: unknown): LoginFormError['code'] {
  if (!err || typeof err !== 'object') return 'generic';
  const code = (err as { error?: string }).error;
  if (
    code === 'invalid_credentials' ||
    code === 'too_many_attempts' ||
    code === 'account_blocked'
  ) {
    return code;
  }
  if (code === 'captcha_required') return 'too_many_attempts';
  return 'generic';
}

function humanMessage(code: LoginFormError['code'], err: unknown): string {
  switch (code) {
    case 'invalid_credentials':
      return 'Email o contraseña incorrectos.';
    case 'too_many_attempts':
      return 'Demasiados intentos. Espera unos minutos antes de reintentar.';
    case 'account_blocked':
      return 'Cuenta bloqueada. Contacta con soporte.';
    case 'requires_2fa':
      return 'Verificación 2FA requerida.';
    default:
      return (
        (err as { message?: string })?.message ??
        'No hemos podido iniciar sesión. Inténtalo de nuevo.'
      );
  }
}
