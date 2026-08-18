'use client';

import {
  type BackofficeAuthTwoFactorChallenge,
  backofficeMeRequest,
  backofficeSsoCallbackRequest,
} from '@/features/admin/api/contracts/backoffice-auth.contract';
import { mapBackofficeMeToAdminUser } from '@/lib/admin/backoffice-session';
import { useAdminPermissionStore } from '@/lib/admin/permission-store';
import { ADMIN_ROUTES } from '@/lib/admin/routes';
import { useAdminSessionStore } from '@/lib/admin/session-store';
import { setAccessToken } from '@shared/auth';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';

function isTwoFactorChallenge(response: unknown): response is BackofficeAuthTwoFactorChallenge {
  return (
    typeof response === 'object' &&
    response !== null &&
    'requires_2fa' in response &&
    (response as { requires_2fa?: unknown }).requires_2fa === true &&
    'challenge' in response
  );
}

function SsoCallbackContent() {
  const router = useRouter();
  const params = useSearchParams();
  const ran = useRef(false);
  const [error, setError] = useState(false);
  const continueTo = params.get('continue');
  const storedContinueTo =
    typeof window === 'undefined' ? null : sessionStorage.getItem('backoffice:sso:continue');
  const sessionLogin = useAdminSessionStore((s) => s.login);
  const setRole = useAdminPermissionStore((s) => s.setRole);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    const provider = params.get('provider') ?? 'google';
    const code = params.get('code');
    const state = params.get('state');
    if (provider !== 'google' || !code || !state) {
      setError(true);
      return;
    }
    void backofficeSsoCallbackRequest({
      provider: 'google',
      code,
      state,
      intent: 'login',
    })
      .then(async (response) => {
        if ('errorCode' in response) throw new Error('sso_failed');

        const requestedDestination = continueTo ?? storedContinueTo;
        const destination =
          requestedDestination?.startsWith('/') && !requestedDestination.startsWith('//')
            ? requestedDestination
            : ADMIN_ROUTES.dashboard();

        if (isTwoFactorChallenge(response)) {
          const challengeUrl = new URL(ADMIN_ROUTES.login.twoFa(), window.location.origin);
          challengeUrl.searchParams.set('challenge', response.challenge);
          challengeUrl.searchParams.set('continue', destination);
          sessionStorage.removeItem('backoffice:sso:continue');
          router.replace(`${challengeUrl.pathname}${challengeUrl.search}`);
          router.refresh();
          return;
        }

        if (!('accessToken' in response)) throw new Error('sso_failed');
        setAccessToken(response.accessToken);
        const me = await backofficeMeRequest();
        const user = mapBackofficeMeToAdminUser(me, response.accessTokenExpiresAt);
        sessionLogin(user, true, 'session');
        setRole(user.role);
        sessionStorage.removeItem('backoffice:sso:continue');
        router.replace(destination);
        router.refresh();
      })
      .catch(() => setError(true));
  }, [continueTo, params, router, sessionLogin, setRole, storedContinueTo]);

  return (
    <main className="flex min-h-screen items-center justify-center">
      {error ? 'No hemos podido completar el acceso externo.' : 'Verificando acceso…'}
    </main>
  );
}

export default function BackofficeSsoCallbackPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center">Verificando acceso…</main>
      }
    >
      <SsoCallbackContent />
    </Suspense>
  );
}
