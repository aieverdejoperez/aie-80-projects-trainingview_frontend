// HTTP client wrapper. When NEXT_PUBLIC_MOCK_API=true, MSW intercepts at the
// browser network layer and the requests resolve against local JSON mocks.

import { refreshSession } from '@/lib/auth/refresh-session';
import { getAccessToken } from '@/lib/auth/session';
import { LOCALE_COOKIE, isLocale } from '@/lib/i18n/locales';
import { isAdminPathname, isRealModule } from '@/shared/auth/real-backoffice-modules';
import { reportApiFailure } from '@/shared/observability';
import ky from 'ky';
import { getApiBaseUrl } from './base-url';

// MSW en el navegador sólo corre con mocks activos y transporte directo (en modo
// proxy MSW vive en Node, dentro de Next, y no hay Service Worker que se muera).
// Mismo criterio que components/providers.tsx.
const BROWSER_MSW_ENABLED =
  process.env.NEXT_PUBLIC_MOCK_API === 'true' && process.env.NEXT_PUBLIC_API_TRANSPORT !== 'proxy';

/**
 * Garantiza que el Service Worker de MSW tiene registrado a este cliente ANTES
 * de enviar la petición.
 *
 * El navegador mata el worker por inactividad y, al reiniciarse, su registro de
 * clientes activos queda vacío: sin este gate la petición se escapa al backend
 * real y falla con un 404 que nada reintenta (no es 401 → no refresca token; es
 * <500 → react-query no reintenta). Detalle en lib/api/mocks/browser.ts.
 *
 * El import es dinámico para que MSW no entre en el bundle cuando los mocks
 * están apagados.
 */
async function ensureMockTransport(): Promise<void> {
  if (!BROWSER_MSW_ENABLED || typeof window === 'undefined') return;
  try {
    const { ensureWorkerReady } = await import('./mocks/browser');
    await ensureWorkerReady();
  } catch {
    // Nunca bloquear la petición por un fallo del transporte mock: que siga su
    // curso y falle (o no) con su propio error, que es más diagnosticable.
  }
}

function shouldSkipRefresh(request: Request): boolean {
  const url = new URL(request.url);
  // endsWith (no ===) para tolerar ambos transportes: en modo proxy el pathname
  // es /bff/api/v1/auth/login; en modo direct es /api/v1/auth/login. Ver base-url.ts.
  return [
    '/api/v1/auth/login',
    '/api/v1/auth/register',
    '/api/v1/auth/refresh',
    '/api/v1/auth/verify-email',
    '/api/v1/auth/resend-verification',
    '/api/v1/auth/forgot-password',
    '/api/v1/backoffice/auth/login',
    '/api/v1/backoffice/auth/refresh',
    '/api/v1/backoffice/auth/logout',
    '/api/v1/backoffice/auth/2fa/verify',
    '/api/v1/backoffice/auth/recovery',
    '/api/v1/backoffice/me',
  ].some((path) => url.pathname.endsWith(path));
}

/**
 * Idioma con el que el backend debe responder, o `undefined` si no lo sabemos.
 *
 * POR QUÉ EXISTE: el backend sirve el catálogo de deportes con los nombres traducidos, y
 * elige el idioma leyendo la cabecera `X-TV-Locale` (con la cookie `tv_locale` de
 * respaldo). El `middleware.ts` ya planta ambas, PERO solo en la petición que Next se hace
 * a sí mismo para renderizar: estas llamadas salen del NAVEGADOR a otro origen
 * (`beta-api.trainingview.es`), así que no heredan nada de aquello. Sin esta cabecera, un
 * usuario en inglés recibía los deportes en español y nada fallaba de forma visible.
 *
 * La fuente es el prefijo de la URL, que es lo que el usuario está viendo de verdad; la
 * cookie queda como respaldo por si la ruta no lleva prefijo. Un valor fuera de
 * SUPPORTED_LOCALES no se envía: mejor que el backend caiga a su locale fuente que
 * mandarle basura que tenga que normalizar.
 */
export function resolveRequestLocale(): string | undefined {
  if (typeof window === 'undefined') return undefined;

  const fromPath = window.location.pathname.split('/')[1];
  if (isLocale(fromPath)) return fromPath;

  const fromCookie = document.cookie
    .split('; ')
    .find((entry) => entry.startsWith(`${LOCALE_COOKIE}=`))
    ?.split('=')[1];

  return isLocale(fromCookie) ? fromCookie : undefined;
}

export const apiClient = ky.create({
  prefixUrl: getApiBaseUrl(),
  retry: 0,
  timeout: 10_000,
  credentials: 'include',
  hooks: {
    beforeRequest: [
      async (request) => {
        request.headers.set('X-TV-Client', 'frontend-web');

        const locale = resolveRequestLocale();
        if (locale) {
          request.headers.set('X-TV-Locale', locale);
        }

        // Rehace el handshake con el Service Worker de MSW si el navegador lo
        // mató por inactividad. Va lo primero: si el transporte mock no está
        // vivo, la petición se escapa al backend real y falla en silencio.
        await ensureMockTransport();

        // Mock SELECTIVO · auth real del back-office: el access token vive SOLO
        // en memoria (@shared/auth) y se pierde al refrescar la página. Si
        // estamos en una ruta admin LOCALE-PREFIXED (`/{locale}/admin`), 'auth'
        // es un módulo real y no hay token → intentamos `refreshSession()`
        // (cookie httpOnly de refresh del back-office) ANTES de enviar, para no
        // disparar un 401 evitable. Se excluyen las rutas auth (login/refresh):
        // shouldSkipRefresh ya las protege en afterResponse y aquí no deben
        // recursar el refresh.
        if (
          typeof window !== 'undefined' &&
          isRealModule('auth') &&
          isAdminPathname(window.location.pathname) &&
          !getAccessToken() &&
          !shouldSkipRefresh(request)
        ) {
          await refreshSession();
        }

        const accessToken = getAccessToken();
        if (accessToken) {
          request.headers.set('Authorization', `Bearer ${accessToken}`);
        }
      },
    ],
    afterResponse: [
      async (request, options, response) => {
        if (
          response.status !== 401 ||
          request.headers.get('X-TV-Auth-Retry') === '1' ||
          shouldSkipRefresh(request)
        ) {
          return response;
        }

        const refreshed = await refreshSession();
        if (!refreshed) {
          return response;
        }

        const retryHeaders = new Headers(request.headers);
        retryHeaders.set('X-TV-Auth-Retry', '1');
        const retryRequest = new Request(request, { headers: retryHeaders });
        return apiClient(retryRequest, options);
      },
    ],
    beforeError: [
      async (error) => {
        // Deja rastro de TODA respuesta no-2xx en el log del servidor, la consuma
        // quien la consuma. Va lo primero del hook: si el enriquecimiento del
        // traceId de abajo fallara, el fallo original ya está reportado. El
        // reportero dedupe y sanea por su cuenta (shared/observability).
        reportApiFailure(error);

        const { response } = error;
        if (
          response?.headers.get('content-type')?.includes('application/problem+json') ||
          response?.headers.get('content-type')?.includes('application/json')
        ) {
          try {
            // Clonamos la respuesta para no consumir el body de la original
            const clonedResponse = response.clone();
            const json = await clonedResponse.json();
            const traceId = json.traceId || json.extensions?.traceId;
            const baseMsg = json.detail || json.title || json.message;

            if (baseMsg) {
              error.message = traceId ? `${baseMsg} (Ref: ${traceId})` : baseMsg;
            }
          } catch {
            // Ignorar fallos al parsear json
          }
        }
        return error;
      },
    ],
  },
});
