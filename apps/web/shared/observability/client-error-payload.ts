// Contrato del reporte de error de cliente: lo que el navegador manda a
// `POST /api/client-error` y lo que el servidor acepta escribir en su log.
//
// El servidor NO confía en este payload: vuelve a parsear con Zod y a sanear
// campo por campo (`sanitizeClientErrorReport`). El esquema vive en shared/
// porque es el mismo contrato en los dos lados del HTTP.

import { z } from 'zod';

import { sanitizeDigest, sanitizeMessage, sanitizeRoute, sanitizeStack } from './redact';

/**
 * De dónde sale el reporte.
 *
 * Los tres primeros son error boundaries de React (`global` = fallo del propio root
 * layout). Los demás son las vías por las que un error NUNCA llega a un boundary y,
 * hasta 2026-07-31, no dejaba rastro ninguno:
 *
 *   · `window` / `unhandled-rejection` — excepciones asíncronas fuera del árbol React.
 *   · `query` / `mutation` — react-query captura el fallo y lo guarda en el estado de
 *     la query. La pantalla pinta su estado de error y ahí muere: sin este canal, un
 *     `isError` que el usuario ve como "no se ha podido cargar" no existe en ningún log.
 *   · `api` — respuesta HTTP no-2xx del apiClient. Es el rastro más útil de todos:
 *     dice endpoint, verbo y status. El 404 de la biblioteca de sesiones en beta llevaba
 *     días ocurriendo en cada apertura del modal sin una sola línea consultable.
 *   · `contract` — la respuesta llegó con 2xx pero no casa con el esquema Zod. Es drift
 *     de contrato FE↔BE, y en silencio se presenta como pantalla vacía.
 */
export const ERROR_SCOPES = [
  'root',
  'global',
  'segment',
  'window',
  'unhandled-rejection',
  'query',
  'mutation',
  'api',
  'contract',
] as const;
export type ErrorScope = (typeof ERROR_SCOPES)[number];

/** Verbos que se aceptan en el reporte; cualquier otro se descarta. */
export const ERROR_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'] as const;
export type ErrorMethod = (typeof ERROR_METHODS)[number];

/** Qué app emitió el reporte (mismo endpoint, dos superficies). */
export const ERROR_APPS = ['web', 'back-office'] as const;
export type ErrorApp = (typeof ERROR_APPS)[number];

export const clientErrorReportSchema = z.object({
  scope: z.enum(ERROR_SCOPES),
  app: z.enum(ERROR_APPS),
  /** `error.name` — `Error`, `TypeError`, `ChunkLoadError`… */
  name: z.string().max(120),
  /** Mensaje ya saneado en cliente; el servidor lo vuelve a sanear igualmente. */
  message: z.string().max(600),
  /** Hash que Next.js genera para el error de servidor; correlaciona con su log. */
  digest: z.string().max(64).optional(),
  /** Pathname SIN query string (el query puede llevar tokens). */
  route: z.string().max(400),
  /** Primeros frames del stack, saneados. Opcional: puede no existir. */
  stack: z.string().max(4000).optional(),
  /** Identificadores pseudonimizados (device_data, retención 90 d). */
  sessionId: z.string().max(64).optional(),
  deviceId: z.string().max(64).optional(),
  // ── Contexto HTTP (solo en los scopes `api`, `query`, `mutation` y `contract`) ──
  // Sin esto un fallo de red se lee como "TypeError: Failed to fetch" y no dice
  // contra QUÉ falló, que es justo el dato que hace falta para arreglarlo.
  /** Código de estado HTTP de la respuesta que falló. */
  status: z.number().int().min(0).max(599).optional(),
  /** Verbo de la petición. */
  method: z.enum(ERROR_METHODS).optional(),
  /** Path del endpoint SIN query string ni origen (p.ej. `/api/v1/planning/library`). */
  endpoint: z.string().max(200).optional(),
  /** `errorCode` de negocio del sobre {errorCode, errorMessage} del backend. */
  code: z.string().max(80).optional(),
  /** Clave de react-query que falló, serializada y acotada. */
  queryKey: z.string().max(200).optional(),
});

export type ClientErrorReport = z.infer<typeof clientErrorReportSchema>;

/** Reaplica el saneado sobre un payload ya validado (defensa server-side). */
export function sanitizeClientErrorReport(report: ClientErrorReport): ClientErrorReport {
  return {
    scope: report.scope,
    app: report.app,
    name: sanitizeMessage(report.name).slice(0, 120),
    message: sanitizeMessage(report.message),
    digest: sanitizeDigest(report.digest),
    route: sanitizeRoute(report.route),
    stack: sanitizeStack(report.stack),
    sessionId: sanitizeDigest(report.sessionId),
    deviceId: sanitizeDigest(report.deviceId),
    status: report.status,
    method: report.method,
    // Mismo saneado que una ruta de pantalla: el endpoint es una URL y su query
    // string puede llevar el token de un magic-link o de un reset.
    endpoint: report.endpoint ? sanitizeRoute(report.endpoint) : undefined,
    code: report.code ? sanitizeMessage(report.code).slice(0, 80) : undefined,
    queryKey: report.queryKey ? sanitizeMessage(report.queryKey).slice(0, 200) : undefined,
  };
}
