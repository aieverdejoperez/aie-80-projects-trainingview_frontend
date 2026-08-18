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

import { AUTH_DICTIONARIES, type AuthDict, tInterpolate } from '@/lib/i18n/dictionaries/auth';
import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { useDict } from '@/lib/i18n/provider';
import { useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';

import { safeInternalPath } from '@/shared/utils/safe-path';
import { useRef, useState } from 'react';

import { useTrack } from '@/shared/analytics';

import { AuthLoginRequestSchema, ssoStartRequest } from '../api/contracts';
import { AUTH_ME_QUERY_KEY, useLoginMutation } from '../api/queries';
import { setAccessToken, setSessionFlag } from '../store';

import { LoginView } from './login-view';
import type { SsoProvider } from './login-view-props';
import { SsoRedirectView } from './sso-redirect-view';

const PROVIDER_NAMES: Record<SsoProvider, string> = {
  google: 'Google',
  apple: 'Apple',
  microsoft: 'Microsoft',
  facebook: 'Facebook',
};

/** Mínimo visible del interstitial "Conectando con {provider}" antes de salir
 *  al proveedor — evita un flash ilegible cuando el start responde rápido. */
const MIN_REDIRECT_SPLASH_MS = 900;

type LoginErrorCode =
  | 'invalid_credentials'
  | 'too_many_attempts'
  | 'account_blocked'
  | 'requires_2fa'
  | 'technical'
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
  const t = useDict(AUTH_DICTIONARIES);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  // Provider en redirección SSO: mientras está activo se muestra el interstitial
  // "Accede con {provider}" (Figma 9665:541 / 9681:588) en lugar del form.
  const [ssoProvider, setSsoProvider] = useState<SsoProvider | null>(null);
  const ssoRedirectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ssoCancelledRef = useRef(false);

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
      // Marca de sesión que lee el middleware (`tv_session`). Sin esto, el
      // login real autentica en memoria pero el guard de rutas rebota /home a
      // /auth/login (regresión del split TV-531: el flujo legacy lo hacía vía
      // useAuthStore.login → setSessionFlag(true), y el container nuevo lo perdió).
      setSessionFlag(true);
      track('auth.login.success', { next: 'home' });
      await queryClient.invalidateQueries({ queryKey: AUTH_ME_QUERY_KEY });
      // H-1: `next` viene de la URL → validar que es ruta interna (anti open-redirect).
      router.push(safeInternalPath(params.get('next'), ROUTES.app.home()));
    },
    onError: (err) => {
      const code = mapErrorCode(err);
      track('auth.login.error', { reason: code });
      setServerError(humanMessage(code, t));
    },
  });

  const handleSubmit = () => {
    setServerError(null);
    const parsed = AuthLoginRequestSchema.safeParse({
      email,
      password,
      remember,
    });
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
    setServerError(null);
    setSsoProvider(provider);
    ssoCancelledRef.current = false;
    const startedAt = Date.now();
    try {
      const { redirectUrl } = await ssoStartRequest({
        provider,
        intent: 'login',
        returnTo: buildSsoCallbackUrl(ROUTES.auth.login.sso()),
      });
      if (ssoCancelledRef.current) return; // el usuario pulsó Cancelar mientras tanto
      // Interstitial "Conectando con {provider}" visible un mínimo antes de salir.
      const remaining = Math.max(0, MIN_REDIRECT_SPLASH_MS - (Date.now() - startedAt));
      ssoRedirectTimer.current = setTimeout(() => {
        if (!ssoCancelledRef.current) window.location.href = redirectUrl;
      }, remaining);
    } catch {
      // El botón NUNCA falla en silencio: si el start no responde (backend caído,
      // red), se vuelve al form con un error visible y traducido.
      setSsoProvider(null);
      track('auth.login.error', { reason: 'sso_start_failed', provider });
      setServerError(
        tInterpolate(t.sso.error_provider_unavailable, {
          provider: PROVIDER_NAMES[provider],
        }),
      );
    }
  };

  const handleSsoCancel = () => {
    ssoCancelledRef.current = true;
    if (ssoRedirectTimer.current) clearTimeout(ssoRedirectTimer.current);
    setSsoProvider(null);
  };

  if (ssoProvider) {
    return <SsoRedirectView provider={ssoProvider} onCancel={handleSsoCancel} />;
  }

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

function buildSsoCallbackUrl(callbackPath: string): string {
  if (typeof window === 'undefined') {
    return callbackPath;
  }

  return new URL(callbackPath, window.location.origin).toString();
}

function mapErrorCode(err: unknown): LoginErrorCode {
  if (!err || typeof err !== 'object') return 'technical';
  // normalizeApiError expone `.code` (y `.kind`); algunos errores traen `.error` en el body.
  const e = err as { code?: string; error?: string; kind?: string };
  const code = e.code ?? e.error;
  if (code === 'invalid_credentials') return 'invalid_credentials';
  if (code === 'too_many_attempts' || code === 'captcha_required') return 'too_many_attempts';
  if (code === 'account_blocked') return 'account_blocked';
  if (e.kind === 'network' || String(code).startsWith('http_5')) return 'technical';
  // Desconocido → genérico traducido.
  return 'generic';
}

// Devuelve SIEMPRE un mensaje del diccionario activo (traducido por locale).
// Nunca expone `err.message` crudo (que llega en inglés, p.ej. "Failed to fetch").
function humanMessage(code: LoginErrorCode, t: AuthDict): string {
  switch (code) {
    case 'invalid_credentials':
      return t.errors.invalid_credentials_body;
    case 'too_many_attempts':
    case 'account_blocked':
      return t.errors.blocked_body;
    case 'technical':
      return t.errors.technical_body;
    default:
      return t.errors.generic_body;
  }
}
