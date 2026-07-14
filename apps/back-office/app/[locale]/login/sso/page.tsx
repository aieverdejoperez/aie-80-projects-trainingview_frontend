'use client';

import {
  backofficeMeRequest,
  backofficeSsoCallbackRequest,
} from '@/features/admin/api/contracts/backoffice-auth.contract';
import { mapBackofficeMeToAdminUser } from '@/lib/admin/backoffice-session';
import { useAdminPermissionStore } from '@/lib/admin/permission-store';
import { ADMIN_ROUTES } from '@/lib/admin/routes';
import { useAdminSessionStore } from '@/lib/admin/session-store';
import { setAccessToken } from '@shared/auth';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

export default function BackofficeSsoCallbackPage() {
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
    void backofficeSsoCallbackRequest({ provider: 'google', code, state, intent: 'login' })
      .then(async (response) => {
        if ('status' in response && response.status === 'requires_2fa') {
          router.replace(
            `${ADMIN_ROUTES.login.twoFa()}?challenge=${encodeURIComponent(response.challengeToken)}`,
          );
          return;
        }
        if ('errorCode' in response || !('accessToken' in response)) throw new Error('sso_failed');
        setAccessToken(response.accessToken);
        const me = await backofficeMeRequest();
        const user = mapBackofficeMeToAdminUser(me, response.accessTokenExpiresAt);
        sessionLogin(user, true, 'session');
        setRole(user.role);
        sessionStorage.removeItem('backoffice:sso:continue');
        const requestedDestination = continueTo ?? storedContinueTo;
        const destination =
          requestedDestination?.startsWith('/') && !requestedDestination.startsWith('//')
            ? requestedDestination
            : ADMIN_ROUTES.dashboard();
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
