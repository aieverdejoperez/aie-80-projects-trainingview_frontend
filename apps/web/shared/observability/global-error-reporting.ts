// Captura global de errores de runtime — el resto de vías por las que un fallo
// llegaba al usuario sin dejar ni una línea consultable.
//
// POR QUÉ EXISTE (beta, 2026-07-31). Un usuario reportó dos síntomas: la biblioteca
// del modal "Nueva sesión" decía "no se han podido cargar las sesiones" y una sesión
// creada no aparecía en el calendario. Al ir a los logs a ver qué había pasado, no
// había NADA: el pipeline de `report-client-error.ts` solo lo alimentaban los error
// boundaries de React, y ninguno de los dos fallos llega a un boundary —react-query
// captura el error de red y lo convierte en `isError`, que la pantalla pinta como un
// estado más—. Diagnosticar exigió reproducirlo a mano con un navegador. Eso es lo
// que este módulo elimina: lo que el usuario ve como "no se ha podido cargar" tiene
// que existir en el log del servidor con su endpoint, su verbo y su status.
//
// Todo lo que sale de aquí pasa por `reportClientError`, así que hereda el saneado
// RGPD (`redact.ts`), el dedupe por huella y el rate limit del endpoint receptor.
// Nada de esto puede lanzar: un fallo del reportero no puede convertirse en el
// siguiente error de la aplicación.

import { HTTPError, TimeoutError } from 'ky';

import { reportClientError } from './report-client-error';

/**
 * `errorCode` de negocio de un error ya normalizado por `lib/api/api-error.ts`.
 * Se lee de forma defensiva: aquí llega cualquier cosa que se haya lanzado.
 */
function businessCode(error: unknown): string | undefined {
  if (typeof error !== 'object' || error === null) return undefined;
  const code = (error as { code?: unknown }).code;
  return typeof code === 'string' ? code : undefined;
}

/**
 * Contexto HTTP de un error, si lo tiene. Cubre las tres formas en que un fallo de
 * red llega hasta aquí: `HTTPError` de ky (respuesta no-2xx), `TimeoutError` (la
 * petición no llegó a responder) y los errores ya normalizados del contrato.
 */
function httpContextOf(
  error: unknown,
): { status?: number; method?: string; endpoint?: string; code?: string } | undefined {
  if (error instanceof HTTPError) {
    return {
      status: error.response.status,
      method: error.request.method,
      endpoint: error.request.url,
      code: businessCode(error),
    };
  }
  if (error instanceof TimeoutError) {
    // Sin respuesta no hay status; `0` lo distingue de un 5xx de verdad y hace
    // evidente en el log que la petición ni siquiera llegó a contestar.
    return {
      status: 0,
      method: error.request?.method,
      endpoint: error.request?.url,
    };
  }
  const code = businessCode(error);
  if (!code) return undefined;
  const status = (error as { status?: unknown }).status;
  return { status: typeof status === 'number' ? status : undefined, code };
}

/** ¿Es un fallo de red/HTTP (scope `api`) o un error de programa? */
function scopeFor(error: unknown, fallback: 'query' | 'mutation'): 'api' | 'query' | 'mutation' {
  return error instanceof HTTPError || error instanceof TimeoutError ? 'api' : fallback;
}

/**
 * Reporta el fallo de una query de react-query.
 *
 * Es el canal que faltaba: la pantalla ya dibuja su estado de error (y debe seguir
 * haciéndolo — un 500 no tumba la pantalla), pero ahora además queda escrito.
 */
export function reportQueryFailure(
  error: unknown,
  queryKey: readonly unknown[] | undefined,
  kind: 'query' | 'mutation',
): void {
  reportClientError({
    error,
    scope: scopeFor(error, kind),
    http: httpContextOf(error),
    queryKey,
  });
}

/**
 * Reporta una respuesta HTTP no-2xx en cuanto ocurre, la consuma quien la consuma.
 *
 * Se llama desde el hook `beforeError` del apiClient, así que cubre también las
 * peticiones que NO pasan por react-query (contratos llamados a pelo, como el
 * `scheduleActivityRequest` del drag&drop del calendario).
 */
export function reportApiFailure(error: unknown): void {
  const http = httpContextOf(error);
  if (!http) return;
  reportClientError({ error, scope: 'api', http });
}

/**
 * Reporta una respuesta 2xx que no casa con su esquema Zod: drift de contrato
 * FE↔BE. Se ve como pantalla vacía y es de lo más caro de diagnosticar sin log.
 */
export function reportContractMismatch(error: unknown, endpoint: string): void {
  reportClientError({ error, scope: 'contract', http: { endpoint } });
}

let installed = false;

/** Solo para tests: permite reinstalar los listeners. */
export function resetGlobalErrorReporting(): void {
  installed = false;
}

/**
 * Engancha los dos canales del navegador que no pasan por React: excepciones no
 * capturadas y promesas rechazadas sin `catch`. Idempotente: montar los providers
 * dos veces (StrictMode en dev) no duplica listeners ni reportes.
 */
export function installGlobalErrorReporting(): void {
  if (installed || typeof window === 'undefined') return;
  installed = true;

  window.addEventListener('error', (event: ErrorEvent) => {
    // Detectar ChunkLoadError o fallos de Next.js al cargar un chunk.
    // Esto ocurre porque el router-cache en cliente tiene un mapeo viejo y el servidor
    // ya no sirve el archivo tras un despliegue.
    const isChunkLoadError =
      event.error?.name === 'ChunkLoadError' ||
      (typeof event.message === 'string' &&
        (/Loading chunk .* failed/i.test(event.message) ||
          /fetch failed/i.test(event.message) ||
          /not found/i.test(event.message)));

    if (isChunkLoadError) {
      const RECOVERY_KEY = 'tv:chunk-error-recovery';
      const lastRecovery = Number(sessionStorage.getItem(RECOVERY_KEY) || '0');

      // Evitar loop infinito si el F5 no lo arregla (max 1 vez cada 10s)
      if (Date.now() - lastRecovery > 10000) {
        sessionStorage.setItem(RECOVERY_KEY, Date.now().toString());
        // Reload ignorando caché en navegadores que lo soportan
        window.location.reload();
        return;
      }
    }

    // `event.error` es el objeto real cuando existe; si no (errores de carga de
    // recurso de otro origen) sirve el mensaje, que es lo único que el navegador da.
    reportClientError({ error: event.error ?? event.message, scope: 'window' });
  });

  window.addEventListener('unhandledrejection', (event: PromiseRejectionEvent) => {
    reportClientError({ error: event.reason, scope: 'unhandled-rejection' });
  });
}
