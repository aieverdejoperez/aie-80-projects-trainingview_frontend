import { getApiBaseUrl } from '@/lib/api/base-url';
import { ROUTES } from '@/lib/routes/gen';
import { isAdminPathname } from '@/shared/auth/real-backoffice-modules';
import { setAccessToken } from './session';
import { useAuthStore } from './store';

type RefreshResponse = {
  accessToken?: string;
  access_token?: string;
};

let refreshInFlight: Promise<boolean> | null = null;

/**
 * Detección de panel admin LOCALE-PREFIXED (`/{locale}/admin`). El back-office
 * monta TODAS sus rutas bajo el locale, así que detectar `/admin` a secas (lo
 * que rompió el refresh admin) nunca casa. Helper compartido en @/shared/auth.
 */
function isAdminContext(): boolean {
  if (typeof window === 'undefined') return false;
  return isAdminPathname(window.location.pathname);
}

/**
 * Path de login del back-office derivado del locale ACTUAL de la URL
 * (`/{locale}/admin/...` → `/{locale}/login`). Cero hardcode de `/es`: se extrae
 * el segmento de locale real; `es` solo como último recurso defensivo.
 */
function adminLoginPath(): string {
  if (typeof window === 'undefined') return '/es/auth/login';
  const locale = window.location.pathname.match(/^\/([a-z]{2})\//)?.[1] ?? 'es';
  return `/${locale}/auth/login`;
}

function clearBackofficeSessionCookies(): void {
  if (typeof document === 'undefined' || !isAdminContext()) {
    return;
  }

  for (const name of ['tv_admin_session', 'tv_admin_mock']) {
    document.cookie = `${name}=; path=/; max-age=0; samesite=lax`;
  }
}

async function clearBackofficeServerSession(): Promise<void> {
  if (!isAdminContext()) {
    return;
  }

  await fetch('/api/admin/session', {
    method: 'DELETE',
    credentials: 'include',
  }).catch(() => undefined);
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

  const admin = isAdminContext();
  const baseUrl = getApiBaseUrl().replace(/\/$/, '');
  // En contexto admin el refresh va contra el endpoint del back-office; en el
  // producto, contra el de la app de usuario.
  // Sin slash inicial: son paths de API (no rutas de navegación). El guard B9 exenta
  // los endpoints relativos ('auth/...') y solo flagea literales de página con slash.
  const refreshUrl = admin ? '/api/admin/session/refresh' : `${baseUrl}/auth/refresh`;

  const response = await fetch(refreshUrl, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'X-TV-Client': 'frontend-web',
    },
  });

  if (!response.ok) {
    // Admin: solo destruir la sesión local + redirigir si el refresh dio un 401
    // claro (la cookie de refresh ya no vale). Ante errores transitorios (red,
    // 5xx, CORS) NO borramos cookies ni echamos al usuario: dejamos que el
    // callsite reintente / muestre el 401 original.
    if (admin && response.status !== 401) {
      return false;
    }

    await clearBackofficeServerSession();
    useAuthStore.getState().logout();
    clearBackofficeSessionCookies();
    const loginPath = admin ? adminLoginPath() : ROUTES.auth.login();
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
    await clearBackofficeServerSession();
    useAuthStore.getState().logout();
    clearBackofficeSessionCookies();
    window.location.assign(admin ? adminLoginPath() : ROUTES.auth.login());
    return false;
  }

  setAccessToken(accessToken);
  return true;
}
