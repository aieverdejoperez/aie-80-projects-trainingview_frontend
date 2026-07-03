'use client';

import { ROUTES } from '@/lib/routes/gen';
// TwoFaRecoveryContainer — wiring de /login/2fa/recovery.
//
// Lee `challenge` desde query string. Valida formato local del código.
// En éxito: login store + push /inicio. Mapeo de errores backend a UI.
//
// TV-172 — Fase 2A migración UI auth.

import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { normalizeApiError } from '@/lib/api/api-error';
import { useAuthStore } from '@/lib/auth/store';
import { useTrack } from '@/shared/analytics';

import { Auth2faRecoveryRequestSchema } from '../api/contracts';
import { useTwoFaRecoveryMutation } from '../api/queries';
import { TwoFaRecoveryView } from './two-fa-recovery-view';

interface ServerError {
  title: string;
  body: string;
}

const CHALLENGE_EXPIRED: ServerError = {
  title: 'Sesión caducada',
  body: 'Tu intento de login ha caducado. Vuelve a iniciar sesión.',
};

const CODE_INVALID: ServerError = {
  title: 'Código de respaldo no válido',
  body: 'El código no es correcto o ya ha sido usado. Prueba con otro.',
};

const CODE_RATELIMIT: ServerError = {
  title: 'Demasiados intentos',
  body: 'Has agotado los intentos disponibles. Inténtalo de nuevo en unos minutos.',
};

export function TwoFaRecoveryContainer() {
  const router = useLocalizedRouter();
  const searchParams = useSearchParams();
  const track = useTrack();
  const login = useAuthStore((s) => s.login);
  const challenge = searchParams.get('challenge') ?? '';
  const backToTotpHref = challenge
    ? ROUTES.auth.login.twoFa() + `?challenge=${encodeURIComponent(challenge)}`
    : ROUTES.auth.login.twoFa();

  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string | undefined>();
  const [serverError, setServerError] = useState<ServerError | undefined>();

  const mutation = useTwoFaRecoveryMutation({
    onSuccess: (response) => {
      const accessToken = response.access_token ?? response.accessToken ?? response.token.access;
      const sessionId = response.session_id ?? response.sessionId ?? null;
      login(response.user.email, accessToken, sessionId);
      track('auth.2fa.recovery', {});
      router.push(ROUTES.app.home());
      router.refresh();
    },
    onError: async (err) => {
      const apiError = await normalizeApiError(err);
      if (apiError.code === 'token_expired') {
        setServerError(CHALLENGE_EXPIRED);
      } else if (apiError.status === 429 || apiError.code === 'rate_limited') {
        setServerError(CODE_RATELIMIT);
      } else {
        setServerError(CODE_INVALID);
      }
      setCode('');
    },
  });

  function handleSubmit() {
    setServerError(undefined);
    if (!challenge) {
      setServerError(CHALLENGE_EXPIRED);
      return;
    }
    const parsed = Auth2faRecoveryRequestSchema.safeParse({
      challenge_token: challenge,
      recovery_code: code.trim(),
    });
    if (!parsed.success) {
      const issue = parsed.error.issues.find((i) => i.path[0] === 'recovery_code');
      setCodeError(issue?.message ?? 'Código de respaldo no válido');
      return;
    }
    setCodeError(undefined);
    mutation.mutate(parsed.data);
  }

  return (
    <TwoFaRecoveryView
      backToTotpHref={backToTotpHref}
      code={code}
      codeError={codeError}
      serverError={serverError}
      loading={mutation.isPending}
      onCodeChange={setCode}
      onSubmit={handleSubmit}
    />
  );
}
