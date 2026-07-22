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

import type { ClientErrorReport, ErrorApp, ErrorScope } from './client-error-payload';
import { sanitizeDigest, sanitizeMessage, sanitizeRoute, sanitizeStack } from './redact';

/** Endpoint que recoge el reporte. Mismo path en web y en back-office. */
export const CLIENT_ERROR_ENDPOINT = '/api/client-error';

/** Tope de reportes por carga de página: un boundary en bucle no inunda el log. */
const MAX_REPORTS_PER_PAGE = 5;

let reportsSent = 0;

/** Solo para tests: reinicia el contador de anti-flood. */
export function resetClientErrorThrottle(): void {
  reportsSent = 0;
}

export interface ReportClientErrorInput {
  error: unknown;
  /** Dónde saltó el boundary. */
  scope: ErrorScope;
  /** Qué app lo emite. */
  app?: ErrorApp;
}

function toReport({ error, scope, app = 'web' }: ReportClientErrorInput): ClientErrorReport {
  const err = error instanceof Error ? error : undefined;
  const digest =
    typeof error === 'object' && error !== null && 'digest' in error
      ? (error as { digest?: unknown }).digest
      : undefined;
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
  };
}

function logToConsole(report: ClientErrorReport, error: unknown): void {
  if (process.env.NODE_ENV !== 'production') {
    console.error('[tv-error-boundary]', report.scope, error);
    return;
  }
  // Producción: se imprime el reporte saneado (nunca el objeto crudo).
  const head = `[tv-error-boundary] ${report.scope} ${report.name}: ${report.message}`;
  const digest = report.digest ? ` · digest=${report.digest}` : '';
  const stack = report.stack ? `\n${report.stack}` : '';
  console.error(`${head} · route=${report.route}${digest}${stack}`);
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
    reportsSent += 1;

    const report = toReport(input);

    logToConsole(report, input.error);
    track('app.error.boundary', {
      scope: report.scope,
      app: report.app,
      name: report.name,
      message: report.message,
      digest: report.digest,
      route: report.route,
    });
    sendToServer(report);

    return report;
  } catch {
    return null;
  }
}
