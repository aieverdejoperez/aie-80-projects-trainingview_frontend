// Session helpers — client-side.
// Writes the session-marker cookie (`tv_session`) consumido por middleware.ts.
// El marker SOLO gobierna el routing (deja pasar a rutas protegidas); la
// autorización real ocurre en cada llamada API con el Bearer token. Antes se
// llamaba `tv_mock_auth`/`*MockAuth` (era el gate de la época mock); renombrado
// al conectar el login real para que el nombre no mienta.
//
// SECURITY (TV-542/C2): el access token vive SOLO en memoria del módulo (este
// archivo), NO en sessionStorage ni localStorage. Sobrevive HMR del lado del
// cliente porque el módulo solo se reinicia en hard refresh. En hard refresh el
// callsite debe llamar a `/auth/refresh` (cookie HttpOnly) para obtener uno nuevo.
// Audit doc 2026-05-21 finding C2.

const AUTH_COOKIE = 'tv_session';
const AUTH_SESSION_UPDATED_EVENT = 'tv-auth-session-updated';

// In-memory storage (NO sessionStorage / localStorage para evitar XSS exfiltration).
let accessTokenInMemory: string | null = null;
let accessTokenExpiresAtInMemory: string | null = null;

function notifyAuthSessionUpdated(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(AUTH_SESSION_UPDATED_EVENT));
}

/**
 * Decodifica el payload de un JWT en cliente SIN verificar la firma.
 *
 * ⚠️ SEGURIDAD (M3, TV-676, audit 2026-05-21): el resultado es **solo informativo**
 * (se usa para mostrar el countdown de expiración en UI). NUNCA tomes una decisión
 * de autorización ni leas claims sensibles (`role`, `permissions`) de aquí: un cliente
 * puede falsificar el payload trivialmente porque la firma no se valida. Cualquier dato
 * de autorización debe venir del endpoint de sesión del backend (validado en servidor),
 * nunca de este decode local.
 */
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

function getJwtClaim(token: string, claimNames: readonly string[]): string | null {
  const payload = decodeJwtPayload(token);
  if (!payload) return null;

  for (const claimName of claimNames) {
    const value = payload[claimName];
    if (typeof value === 'string' && value.trim().length > 0) {
      return value;
    }
  }

  return null;
}

/**
 * Same informational-only caveat as `decodeJwtPayload`: NOT signature-verified.
 * Used to populate `SikuContext.userId` client-side (apps/siku-service re-derives it
 * from the same token and rejects a mismatch — see
 * apps/siku-service/app/api/siku/_lib/auth.ts).
 */
export function getAccessTokenUserId(token: string): string | null {
  return getJwtClaim(token, [
    'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier',
  ]);
}

export function getAccessTokenEmail(token: string): string | null {
  return getJwtClaim(token, [
    'email',
    'mail',
    'preferred_username',
    'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress',
  ]);
}

function getCookieSecurityFlags(): string {
  if (typeof window === 'undefined') return '';
  const isSecure = window.location.protocol === 'https:' || process.env.NODE_ENV === 'production';
  return isSecure ? '; Secure' : '';
}

export function setSessionFlag(value: boolean): void {
  if (typeof document === 'undefined') return;
  const secure = getCookieSecurityFlags();
  document.cookie = `${AUTH_COOKIE}=${String(value)}; path=/; SameSite=Lax; max-age=${60 * 60 * 24 * 30}${secure}`;
}

export function getSessionFlag(): boolean {
  if (typeof document === 'undefined') return false;
  const match = document.cookie.match(new RegExp(`(^| )${AUTH_COOKIE}=([^;]+)`));
  return match?.[2] === 'true';
}

export function clearSessionFlag(): void {
  if (typeof document === 'undefined') return;
  const secure = getCookieSecurityFlags();
  document.cookie = `${AUTH_COOKIE}=false; path=/; SameSite=Lax; max-age=0${secure}`;
}

export function setAccessToken(token: string | null): string | null {
  if (typeof window === 'undefined') return null;
  if (!token) {
    accessTokenInMemory = null;
    accessTokenExpiresAtInMemory = null;
    notifyAuthSessionUpdated();
    return null;
  }

  accessTokenInMemory = token;
  const expiresAt = getJwtExpiresAt(token);
  accessTokenExpiresAtInMemory = expiresAt;
  notifyAuthSessionUpdated();
  return expiresAt;
}

export function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  return accessTokenInMemory;
}

export function getAccessTokenExpiresAt(): string | null {
  if (typeof window === 'undefined') return null;
  return accessTokenExpiresAtInMemory;
}

export function clearAccessToken(): void {
  if (typeof window === 'undefined') return;
  accessTokenInMemory = null;
  accessTokenExpiresAtInMemory = null;
  notifyAuthSessionUpdated();
}

export function purgeTvLocalStorage(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const keysToRemove: string[] = [];
    const preservedKeys = new Set([
      'tv_device_id',
      'tv_first_seen_at',
      'tv_installed_at',
      'tv_installation_source',
    ]);
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (
        key &&
        (key.startsWith('tv_') || key.startsWith('tv:')) &&
        !preservedKeys.has(key) &&
        !key.startsWith('tv_device_')
      ) {
        keysToRemove.push(key);
      }
    }
    for (const key of keysToRemove) {
      localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage quota/security errors
  }
}

export function clearAuthSession(): void {
  clearAccessToken();
  clearSessionFlag();
  purgeTvLocalStorage();
}
