import { getApiBaseUrl } from '@/lib/api/base-url';
import { ROUTES } from '@/lib/routes/gen';
import { setAccessToken } from './session';
import { useAuthStore } from './store';

type RefreshResponse = {
  accessToken?: string;
  access_token?: string;
};

let refreshInFlight: Promise<boolean> | null = null;

function clearBackofficeSessionCookies(): void {
  if (typeof document === 'undefined' || !window.location.pathname.startsWith('/admin')) {
    return;
  }

  for (const name of ['tv_admin_session', 'tv_admin_mock']) {
    document.cookie = `${name}=; path=/admin; max-age=0; samesite=lax`;
  }
}

export async function refreshSession(): Promise<boolean> {
  if (refreshInFlight) {
    return refreshInFlight;
  }

  refreshInFlight = refreshSessionInternal().finally(() => {
    refreshInFlight = null;
  });

  return refreshInFlight;
}

async function refreshSessionInternal(): Promise<boolean> {
  if (typeof window === 'undefined') return false;

  const baseUrl = getApiBaseUrl().replace(/\/$/, '');
  const response = await fetch(`${baseUrl}/auth/refresh`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'X-TV-Client': 'frontend-web',
    },
  });

  if (!response.ok) {
    useAuthStore.getState().logout();
    clearBackofficeSessionCookies();
    const loginPath = window.location.pathname.startsWith('/admin')
      ? '/admin/login'
      : ROUTES.auth.login();
    const loginUrl = new URL(loginPath, window.location.origin);
    const from = `${window.location.pathname}${window.location.search}`;
    if (from !== loginPath) {
      loginUrl.searchParams.set('from', from);
    }
    window.location.assign(loginUrl.toString());
    return false;
  }

  const payload = (await response.json().catch(() => null)) as RefreshResponse | null;
  const accessToken = payload?.accessToken ?? payload?.access_token ?? null;
  if (!accessToken) {
    useAuthStore.getState().logout();
    clearBackofficeSessionCookies();
    window.location.assign(
      window.location.pathname.startsWith('/admin') ? '/admin/login' : ROUTES.auth.login(),
    );
    return false;
  }

  setAccessToken(accessToken);
  return true;
}
