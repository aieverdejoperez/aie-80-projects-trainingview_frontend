'use client';

import { ROUTES } from '@/lib/routes/gen';
// LoginContainer — capa de wiring para la pantalla de login.
//
// Gestiona estado local, validación Zod, mutación de login (TanStack Query),
// side effects (router push, invalidación cache de sesión, setAccessToken,
// tracking analytics, mapping de errores de servidor a mensajes humanos)
// y delega la presentación a `LoginView`.
//
// Cuando el diseño se rediseña en Figma, este archivo NO se toca — solo
// `login-view.tsx`. Parte del piloto TV-531 del refactor TV-526.

import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { useTrack } from '@/shared/analytics';

import { AuthLoginRequestSchema, ssoStartRequest } from '../api/contracts';
import { AUTH_ME_QUERY_KEY, useLoginMutation } from '../api/queries';
import { setAccessToken } from '../store';

import { LoginView } from './login-view';
import type { SsoProvider } from './login-view-props';

type LoginErrorCode =
  | 'invalid_credentials'
  | 'too_many_attempts'
  | 'account_blocked'
  | 'requires_2fa'
  | 'generic';

interface FieldErrors {
  email?: string;
  password?: string;
}

export function LoginContainer() {
  const router = useLocalizedRouter();
  const params = useSearchParams();
  const queryClient = useQueryClient();
  const track = useTrack();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);

  const mutation = useLoginMutation({
    onSuccess: async (response) => {
      if (response.access_token) {
        setAccessToken(response.access_token);
      }
      if (response.requires_2fa) {
        track('auth.login.success', { next: '2fa' });
        router.push(`${ROUTES.auth.login.twoFa()}?challenge=${response.challenge_token ?? ''}`);
        return;
      }
      track('auth.login.success', { next: 'home' });
      await queryClient.invalidateQueries({ queryKey: AUTH_ME_QUERY_KEY });
      router.push(params.get('next') ?? ROUTES.app.home());
    },
    onError: (err) => {
      const code = mapErrorCode(err);
      track('auth.login.error', { reason: code });
      setServerError(humanMessage(code, err));
    },
  });

  const handleSubmit = () => {
    setServerError(null);
    const parsed = AuthLoginRequestSchema.safeParse({ email, password, remember });
    if (!parsed.success) {
      const next: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (field === 'email' || field === 'password') {
          next[field] = issue.message;
        }
      }
      setFieldErrors(next);
      return;
    }
    setFieldErrors({});
    mutation.mutate(parsed.data);
  };

  const handleSsoClick = async (provider: SsoProvider) => {
    track('auth.login.submit', { method: 'sso' });
    const { redirect_url } = await ssoStartRequest({ provider, intent: 'login' });
    router.push(redirect_url);
  };

  return (
    <LoginView
      email={email}
      password={password}
      remember={remember}
      emailError={fieldErrors.email}
      passwordError={fieldErrors.password}
      serverError={serverError ?? undefined}
      loading={mutation.isPending}
      onEmailChange={setEmail}
      onPasswordChange={setPassword}
      onRememberChange={setRemember}
      onSubmit={handleSubmit}
      onSsoClick={handleSsoClick}
    />
  );
}

function mapErrorCode(err: unknown): LoginErrorCode {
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

function humanMessage(code: LoginErrorCode, err: unknown): string {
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
