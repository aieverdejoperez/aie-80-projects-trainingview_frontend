'use client';

// invitation-landing-container.tsx — wiring de la landing del enlace de invitación.
//
// Aquí vive todo lo que el view no puede tener: la resolución del token, la aceptación, la
// detección de sesión y las tres salidas (registro, login, destino tras aceptar).
//
// POR QUÉ LA SESIÓN SE LEE EN UN EFECTO Y NO EN EL PRIMER RENDER
//
// Esta ruta es PÚBLICA y se renderiza en el servidor, donde no hay `localStorage` ni cookie
// de cliente. Leer la marca de sesión durante el render daría un HTML de servidor que dice
// «sin cuenta» y un primer render de cliente que dice «con cuenta»: el desajuste clásico de
// hidratación de React. Se lee después de montar, y hasta entonces se asume «sin sesión»,
// que es la suposición segura —enseña de más, no concede de más—.

import { getAccessToken, getSessionFlag } from '@/lib/auth/session';
import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { ROUTES } from '@/lib/routes/gen';
import { HTTPError } from 'ky';
import { useEffect, useMemo, useState } from 'react';

import { useAcceptInvitationByTokenMutation, useInvitationByTokenQuery } from '../api/queries';
import { InvitationLandingView } from './invitation-landing-view';
import type { InvitationLandingStatus } from './invitation-landing-view-props';

export interface InvitationLandingContainerProps {
  /** El token del enlace. Viene del segmento dinámico de la URL. */
  token: string;
}

/**
 * 404 y 410 NO son «un error»: son dos respuestas distintas con dos mensajes distintos y
 * dos salidas distintas (pedir otro enlace vs. pedir que te lo reenvíen). Colapsarlas en un
 * genérico deja a quien llega sin saber si el problema es del enlace o del momento.
 */
function statusFromError(error: unknown): InvitationLandingStatus {
  if (error instanceof HTTPError) {
    if (error.response.status === 404) return 'not-found';
    if (error.response.status === 410) return 'expired';
  }
  return 'error';
}

export function InvitationLandingContainer({ token }: InvitationLandingContainerProps) {
  const router = useLocalizedRouter();
  const query = useInvitationByTokenQuery(token);
  const accept = useAcceptInvitationByTokenMutation(token);

  const now = useMemo(() => new Date(), []);

  const [hasSession, setHasSession] = useState(false);
  useEffect(() => {
    setHasSession(getSessionFlag() || Boolean(getAccessToken()));
  }, []);

  /** Adónde llevar tras aceptar. Lo dice el servidor; el cliente sólo navega. */
  const [landingHref, setLandingHref] = useState<string | null>(null);

  const status: InvitationLandingStatus = accept.isSuccess
    ? 'accepted'
    : query.isPending
      ? 'loading'
      : query.isError
        ? statusFromError(query.error)
        : 'ready';

  return (
    <InvitationLandingView
      status={status}
      invitation={query.data ?? null}
      now={now}
      hasSession={hasSession}
      accepting={accept.isPending}
      acceptError={accept.isError}
      onRetry={() => query.refetch()}
      onAccept={() =>
        accept.mutate(undefined, {
          onSuccess: (result) => setLandingHref(result.landingHref),
        })
      }
      // El token viaja en `?from` para que, al terminar el alta o el login, se vuelva a
      // ESTA invitación. Sin eso, crear la cuenta te deja en Inicio y la invitación se
      // queda sin aceptar: exactamente el circuito roto que esta pantalla viene a cerrar.
      onRegister={() =>
        router.push(`${ROUTES.auth.signUp()}?from=${encodeURIComponent(inviteHref(token))}`)
      }
      onLogin={() =>
        router.push(`${ROUTES.auth.login()}?from=${encodeURIComponent(inviteHref(token))}`)
      }
      onContinue={() => router.push(landingHref ?? ROUTES.app.home())}
    />
  );
}

/**
 * La URL de ESTA invitación. El builder devuelve el path con el token literal del segmento
 * dinámico (mismo patrón que `withSeasonSlug` para `[seasonSlug]`), y aquí se interpola.
 * Escribir el path a mano sería un literal de navegación fuera del registro (guard B9).
 */
function inviteHref(token: string): string {
  return ROUTES.landing.invite.byToken().replace('[token]', encodeURIComponent(token));
}
