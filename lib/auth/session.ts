// Mock session helpers — client-side.
// Writes cookie consumed by middleware.ts. When real backend lands,
// replace setMockAuth with a real login mutation + token handler.

const AUTH_COOKIE = 'tv_mock_auth';
const ACCESS_TOKEN_KEY = 'tv_access_token';
const ACCESS_TOKEN_EXPIRES_AT_KEY = 'tv_access_token_expires_at';
const AUTH_SESSION_UPDATED_EVENT = 'tv-auth-session-updated';

function notifyAuthSessionUpdated(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(AUTH_SESSION_UPDATED_EVENT));
}

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  const parts = token.split('.');
  if (parts.length < 2 || !parts[1]) return null;

  try {
    const payload = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = payload.padEnd(Math.ceil(payload.length / 4) * 4, '=');
    const json = atob(padded);
    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function getJwtExpiresAt(token: string): string | null {
  const payload = decodeJwtPayload(token);
  const exp = payload?.exp;
  if (typeof exp !== 'number' || !Number.isFinite(exp)) {
    return null;
  }

  const expiresAt = new Date(exp * 1000);
  if (Number.isNaN(expiresAt.getTime())) {
    return null;
  }

  return expiresAt.toISOString();
}

export function setMockAuth(value: boolean): void {
  if (typeof document === 'undefined') return;
  document.cookie = `${AUTH_COOKIE}=${String(value)}; path=/; SameSite=Lax; max-age=${60 * 60 * 24 * 30}`;
}

export function getMockAuth(): boolean {
  if (typeof document === 'undefined') return false;
  const match = document.cookie.match(new RegExp(`(^| )${AUTH_COOKIE}=([^;]+)`));
  return match?.[2] === 'true';
}

export function clearMockAuth(): void {
  if (typeof document === 'undefined') return;
  document.cookie = `${AUTH_COOKIE}=false; path=/; SameSite=Lax; max-age=0`;
}

export function setAccessToken(token: string | null): string | null {
  if (typeof window === 'undefined') return null;
  if (!token) {
    sessionStorage.removeItem(ACCESS_TOKEN_KEY);
    sessionStorage.removeItem(ACCESS_TOKEN_EXPIRES_AT_KEY);
    notifyAuthSessionUpdated();
    return null;
  }

  sessionStorage.setItem(ACCESS_TOKEN_KEY, token);
  const expiresAt = getJwtExpiresAt(token);
  if (expiresAt) {
    sessionStorage.setItem(ACCESS_TOKEN_EXPIRES_AT_KEY, expiresAt);
  } else {
    sessionStorage.removeItem(ACCESS_TOKEN_EXPIRES_AT_KEY);
  }
  notifyAuthSessionUpdated();
  return expiresAt;
}

export function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  return sessionStorage.getItem(ACCESS_TOKEN_KEY);
}

export function getAccessTokenExpiresAt(): string | null {
  if (typeof window === 'undefined') return null;
  return sessionStorage.getItem(ACCESS_TOKEN_EXPIRES_AT_KEY);
}

export function clearAccessToken(): void {
  if (typeof window === 'undefined') return;
  sessionStorage.removeItem(ACCESS_TOKEN_KEY);
  sessionStorage.removeItem(ACCESS_TOKEN_EXPIRES_AT_KEY);
  notifyAuthSessionUpdated();
}

export function clearAuthSession(): void {
  clearAccessToken();
}
