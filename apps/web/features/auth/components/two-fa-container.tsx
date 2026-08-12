'use client';

import { ROUTES } from '@/lib/routes/gen';
// TwoFaContainer — wiring de /login/2fa (TOTP).
//
// Lee `challenge` desde query string (lo deja el login cuando requires_2fa).
// En éxito: login store + push /inicio. En error: mensaje + decrementa intentos.
//
// TV-170 — Fase 2A migración UI auth.

import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';

import { useAuthStore } from '@/lib/auth/store';
import { useTrack } from '@/shared/analytics';

import { useTwoFaVerifyMutation } from '../api/queries';
import { TwoFaView } from './two-fa-view';

interface ErrorState {
  title: string;
  body: string;
}

const CHALLENGE_EXPIRED: ErrorState = {
  title: 'Sesión caducada',
  body: 'Tu intento de login ha caducado. Vuelve a iniciar sesión.',
};

const CODE_INVALID: ErrorState = {
  title: 'Verificación fallida',
  body: 'Código incorrecto. Revisa tu app de autenticación.',
};

export function TwoFaContainer() {
  const router = useLocalizedRouter();
  const searchParams = useSearchParams();
  const track = useTrack();
  const login = useAuthStore((s) => s.login);
  const challenge = searchParams.get('challenge') ?? '';
  const recoveryHref = challenge
    ? ROUTES.auth.login.twoFa.recovery() + `?challenge=${encodeURIComponent(challenge)}`
    : ROUTES.auth.login.twoFa.recovery();

  const [code, setCode] = useState('');
  const [errorState, setErrorState] = useState<ErrorState | undefined>();
  const [attemptsLeft, setAttemptsLeft] = useState<number | null>(null);
  // Validez del código TOTP (30s típico). Countdown decorativo "Código válido MM:SS".
  const [secondsLeft, setSecondsLeft] = useState(30);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const id = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [secondsLeft]);

  // Pegar código desde el portapapeles → rellena el OTP (solo dígitos, máx 6).
  async function handlePaste() {
    try {
      const text = await navigator.clipboard.readText();
      const digits = text.replace(/\D/g, '').slice(0, 6);
      if (digits) setCode(digits);
    } catch {
      // Sin permiso de portapapeles: no-op silencioso (no es un error de usuario).
    }
  }

  const mutation = useTwoFaVerifyMutation({
    onSuccess: (response) => {
      const accessToken = response.access_token ?? response.accessToken ?? response.token.access;
      const sessionId = response.session_id ?? response.sessionId ?? null;
      login(response.user.email, accessToken, sessionId);
      track('auth.2fa.verify', {});
      router.push(ROUTES.app.home());
      router.refresh();
    },
    onError: () => {
      setErrorState(CODE_INVALID);
      setAttemptsLeft((prev) => (prev === null ? 4 : prev - 1));
      setCode('');
    },
  });

  function submit(value: string) {
    if (!challenge) {
      setErrorState(CHALLENGE_EXPIRED);
      return;
    }
    setErrorState(undefined);
    mutation.mutate({ challenge_token: challenge, code: value });
  }

  return (
    <TwoFaView
      code={code}
      errorTitle={errorState?.title}
      errorBody={errorState?.body}
      attemptsLeft={attemptsLeft}
      loading={mutation.isPending}
      recoveryHref={recoveryHref}
      secondsLeft={secondsLeft}
      onCodeChange={setCode}
      onSubmit={() => submit(code)}
      onComplete={submit}
      onPaste={handlePaste}
    />
  );
}
