'use client';

// MagicLinkVerifyContainer — wiring del callback del magic-link de LOGIN
// (TV-131/TV-512). Recibe el token (segmento dinámico de la ruta), lo canjea al
// montar contra el backend. En éxito: setea la sesión (igual que login) →
// invalida la cache de sesión → push a /home + refresh. En error (token
// inválido/caducado) muestra la fase de error con CTA para pedir otro enlace.
// Si el backend responde que requiere 2FA, redirige a /auth/login/2fa con el
// challenge token y deja el resto del flujo en la pantalla dedicada.
//
// Cuando el diseño se rediseña en Figma, este archivo NO se toca — solo
// `magic-link-verify-view.tsx`.

import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { ROUTES } from '@/lib/routes/gen';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { getAccessTokenEmail } from '@/lib/auth/session';
import { useTrack } from '@/shared/analytics';

import { AUTH_ME_QUERY_KEY, useMagicVerifyMutation } from '../api/queries';
import { setAccessToken, setSessionFlag, useAuthStore } from '../store';

import { MagicLinkVerifyView } from './magic-link-verify-view';
import type { MagicLinkVerifyPhase } from './magic-link-verify-view-props';

export interface MagicLinkVerifyContainerProps {
  token: string;
}

export function MagicLinkVerifyContainer({ token }: MagicLinkVerifyContainerProps) {
  const router = useLocalizedRouter();
  const queryClient = useQueryClient();
  const track = useTrack();
  const login = useAuthStore((s) => s.login);

  const mutation = useMagicVerifyMutation({
    onSuccess: async (response) => {
      if (response.requires_2fa) {
        router.push(
          `${ROUTES.auth.login.twoFa()}?challenge=${encodeURIComponent(response.challenge_token ?? '')}`,
        );
        router.refresh();
        return;
      }

      if (response.access_token) {
        setAccessToken(response.access_token);
      }
      const email = response.access_token ? getAccessTokenEmail(response.access_token) : null;
      login(email ?? '', response.access_token, response.session_id);
      // Marca de sesión que lee el middleware (`tv_session`). Sin esto el
      // magic-link verifica pero el guard rebota /home → /auth/login (mismo
      // agujero que tenía el login del split TV-531).
      setSessionFlag(true);
      track('auth.magic_link.verify', {});
      await queryClient.invalidateQueries({ queryKey: AUTH_ME_QUERY_KEY });
      router.push(ROUTES.app.home());
      router.refresh();
    },
  });

  // Canje del token al montar. useRef evita doble disparo en StrictMode (dev).
  const firedRef = useRef(false);
  const { mutate } = mutation;
  useEffect(() => {
    if (firedRef.current || token.length === 0) return;
    firedRef.current = true;
    mutate({ token });
  }, [mutate, token]);

  // Fases: error si el canje falla (token inválido/caducado o sin token);
  // verifying mientras se canjea o en el éxito (antes del redirect).
  const phase: MagicLinkVerifyPhase =
    mutation.isError || token.length === 0 ? 'error' : 'verifying';

  return (
    <MagicLinkVerifyView
      phase={phase}
      onResendClick={() => router.push(ROUTES.auth.login.magicLink())}
    />
  );
}
