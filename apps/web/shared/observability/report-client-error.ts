// Reporte de errores de cliente — el rastro que deja un error boundary.
//
// Antes (bug corregido en esta rama): el boundary raíz emitía `auth.login.error`
// con `reason: 'invalid_credentials'` para CUALQUIER error de la app, y el
// `console.error` estaba apagado en producción. Resultado: la UI prometía
// "hemos registrado lo ocurrido" y no quedaba ni una línea consultable.
//
// Ahora un error deja TRES rastros, todos best-effort e independientes:
//
//   1. `console.error` — SIEMPRE, también en producción. Es lo único que ve
//      quien depura desde el navegador del usuario. En prod se emite saneado
//      (sin volcar el objeto de error, que arrastra payloads del backend);
//      en dev se vuelca el error completo.
//   2. Evento `app.error.boundary` — canal de analítica ya existente, categoría
//      `necessary` (logging operativo, no perfilado).
//   3. `POST /api/client-error` vía `sendBeacon` — llega a los logs del servidor
//      (Railway), que son los únicos consultables a posteriori.
//
// Privacidad: nada sale sin pasar por `redact.ts`. La ruta va sin query string,
// el stack se recorta y se sanea, y los únicos identificadores son el
// `sessionId`/`deviceId` pseudonimizados que ya usa la analítica (device_data,
// retención 90 días — `handbook/specs/03-constraints/rgpd-compliance.md` §5.1).

import { getContext, track } from '@/shared/analytics';

import type { ClientErrorReport, ErrorApp, ErrorMethod, ErrorScope } from './client-error-payload';
import { sanitizeDigest, sanitizeMessage, sanitizeRoute, sanitizeStack } from './redact';

/** Endpoint que recoge el reporte. Mismo path en web y en back-office. */
export const CLIENT_ERROR_ENDPOINT = '/api/client-error';

/**
 * Tope de reportes por carga de página.
 *
 * Era 5 cuando el único emisor era el error boundary raíz (donde el segundo error ya
 * es ruido). Desde que también entran fallos HTTP, de query y rechazos no capturados,
 * 5 se agotaba en el primer arranque —el ciclo 401 → refresh → reintento gasta tres— y
 * enmudecía el resto de la sesión. Quien de verdad contiene la inundación es el dedupe
 * por huella de aquí abajo, no este contador: el tope solo es el cinturón de seguridad.
 */
const MAX_REPORTS_PER_PAGE = 40;

/**
 * Huellas ya reportadas en esta carga de página. Un endpoint que falla en bucle (un
 * refetch cada 30 s contra una ruta que no existe) tiene que dejar UNA línea, no una
 * por intento: si no, el log útil se ahoga en su propia repetición.
 */
const seenFingerprints = new Set<string>();

let reportsSent = 0;

/** Solo para tests: reinicia el contador de anti-flood y el dedupe. */
export function resetClientErrorThrottle(): void {
  reportsSent = 0;
  seenFingerprints.clear();
}

export interface ReportClientErrorInput {
  error: unknown;
  /** De dónde sale el reporte (boundary, fallo HTTP, query, rechazo no capturado…). */
  scope: ErrorScope;
  /** Qué app lo emite. */
  app?: ErrorApp;
  /** Contexto HTTP, cuando el error viene de una petición. */
  http?: {
    status?: number;
    method?: string;
    /** URL o path del endpoint; se guarda sin query string. */
    endpoint?: string;
    /** `errorCode` de negocio del backend. */
    code?: string;
  };
  /** Clave de react-query que falló (se serializa a JSON acotado). */
  queryKey?: readonly unknown[];
}

const KNOWN_METHODS = new Set<string>(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']);

/** Verbo normalizado, o `undefined` si no es uno de los conocidos. */
function toMethod(method: string | undefined): ErrorMethod | undefined {
  const upper = method?.toUpperCase();
  return upper && KNOWN_METHODS.has(upper) ? (upper as ErrorMethod) : undefined;
}

/** Path del endpoint sin origen: el host ya lo sabe quien lee el log. */
function toEndpointPath(endpoint: string | undefined): string | undefined {
  if (!endpoint) return undefined;
  try {
    return new URL(endpoint, 'http://x').pathname;
  } catch {
    return endpoint.split(/[?#]/)[0];
  }
}

function toQueryKeyLabel(queryKey: readonly unknown[] | undefined): string | undefined {
  if (!queryKey || queryKey.length === 0) return undefined;
  try {
    return JSON.stringify(queryKey).slice(0, 200);
  } catch {
    return undefined;
  }
}

/**
 * Identidad del error a efectos de dedupe. Deliberadamente NO incluye el stack ni el
 * mensaje completo: dos fallos del mismo endpoint con el mismo status son el mismo
 * problema aunque el mensaje varíe.
 */
function fingerprint(report: ClientErrorReport): string {
  return [
    report.scope,
    report.name,
    report.status ?? '',
    report.endpoint ?? '',
    report.endpoint ? '' : report.message,
  ].join('|');
}

function toReport({
  error,
  scope,
  app = 'web',
  http,
  queryKey,
}: ReportClientErrorInput): ClientErrorReport {
  const err = error instanceof Error ? error : undefined;
  let digest =
    typeof error === 'object' && error !== null && 'digest' in error
      ? (error as { digest?: unknown }).digest
      : undefined;

  // Si el error no tiene digest (es de cliente), generamos una referencia nica
  // para que el usuario pueda reportarla y podamos buscarla en el log.
  if (!digest) {
    digest = `c-${Math.random().toString(36).substring(2, 9).toUpperCase()}`;
    if (error instanceof Error) {
      (error as any).digest = digest;
    }
  }

  const ctx = getContext();

  return {
    scope,
    app,
    name: err?.name ?? typeof error,
    message: sanitizeMessage(err?.message ?? (typeof error === 'string' ? error : undefined)),
    digest: sanitizeDigest(digest),
    route: sanitizeRoute(ctx.route),
    stack: sanitizeStack(err?.stack),
    sessionId: ctx.sessionId || undefined,
    deviceId: ctx.deviceId || undefined,
    status: typeof http?.status === 'number' ? http.status : undefined,
    method: toMethod(http?.method),
    endpoint: sanitizeRoute(toEndpointPath(http?.endpoint)) || undefined,
    code: http?.code ? sanitizeMessage(http.code).slice(0, 80) : undefined,
    queryKey: toQueryKeyLabel(queryKey),
  };
}

/** Contexto HTTP en una línea, vacío si el error no viene de una petición. */
function httpSuffix(report: ClientErrorReport): string {
  if (!report.endpoint && report.status === undefined) return '';
  const method = report.method ? `${report.method} ` : '';
  const status = report.status === undefined ? '' : ` → ${report.status}`;
  const code = report.code ? ` (${report.code})` : '';
  return ` · ${method}${report.endpoint ?? ''}${status}${code}`;
}

function logToConsole(report: ClientErrorReport, error: unknown): void {
  if (process.env.NODE_ENV !== 'production') {
    console.error('[tv-error]', report.scope, error);
    return;
  }
  // Producción: se imprime el reporte saneado (nunca el objeto crudo).
  const head = `[tv-error] ${report.scope} ${report.name}: ${report.message}`;
  const digest = report.digest ? ` · digest=${report.digest}` : '';
  const key = report.queryKey ? ` · key=${report.queryKey}` : '';
  const stack = report.stack ? `\n${report.stack}` : '';
  console.error(`${head} · route=${report.route}${httpSuffix(report)}${key}${digest}${stack}`);
}

function sendToServer(report: ClientErrorReport): void {
  if (typeof window === 'undefined') return;
  const body = JSON.stringify(report);
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([body], { type: 'application/json' });
      if (navigator.sendBeacon(CLIENT_ERROR_ENDPOINT, blob)) return;
    }
    void fetch(CLIENT_ERROR_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => {
      /* el reporte es best-effort: nunca puede romper la pantalla de error */
    });
  } catch {
    /* idem */
  }
}

/**
 * Deja rastro de un error de cliente en los tres canales. Nunca lanza: se llama
 * desde un error boundary, donde una excepción dejaría la pantalla en blanco.
 */
export function reportClientError(input: ReportClientErrorInput): ClientErrorReport | null {
  try {
    if (reportsSent >= MAX_REPORTS_PER_PAGE) return null;

    const report = toReport(input);

    // El dedupe va DESPUÉS de construir el reporte y ANTES de gastar cuota: un
    // endpoint que falla en bucle no debe consumir el tope y dejar sin sitio al
    // siguiente error distinto, que es el que aporta información nueva.
    const key = fingerprint(report);
    if (seenFingerprints.has(key)) return null;
    seenFingerprints.add(key);
    reportsSent += 1;

    logToConsole(report, input.error);
    track('app.error.boundary', {
      scope: report.scope,
      app: report.app,
      name: report.name,
      message: report.message,
      digest: report.digest,
      route: report.route,
      status: report.status,
      endpoint: report.endpoint,
    });
    sendToServer(report);

    return report;
  } catch {
    return null;
  }
}
