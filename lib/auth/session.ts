// Mock session helpers — client-side.
// Writes cookie consumed by middleware.ts. When real backend lands,
// replace setMockAuth with a real login mutation + token handler.

const AUTH_COOKIE = 'tv_mock_auth';
const ACCESS_TOKEN_KEY = 'tv_access_token';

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

export function setAccessToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  if (!token) {
    sessionStorage.removeItem(ACCESS_TOKEN_KEY);
    return;
  }

  sessionStorage.setItem(ACCESS_TOKEN_KEY, token);
}

export function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  return sessionStorage.getItem(ACCESS_TOKEN_KEY);
}

export function clearAccessToken(): void {
  if (typeof window === 'undefined') return;
  sessionStorage.removeItem(ACCESS_TOKEN_KEY);
}

export function clearAuthSession(): void {
  clearAccessToken();
}
