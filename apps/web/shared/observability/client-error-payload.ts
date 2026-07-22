// Contrato del reporte de error de cliente: lo que el navegador manda a
// `POST /api/client-error` y lo que el servidor acepta escribir en su log.
//
// El servidor NO confía en este payload: vuelve a parsear con Zod y a sanear
// campo por campo (`sanitizeClientErrorReport`). El esquema vive en shared/
// porque es el mismo contrato en los dos lados del HTTP.

import { z } from 'zod';

import { sanitizeDigest, sanitizeMessage, sanitizeRoute, sanitizeStack } from './redact';

/** Dónde saltó el boundary. `global` = fallo del propio root layout. */
export const ERROR_SCOPES = ['root', 'global', 'segment'] as const;
export type ErrorScope = (typeof ERROR_SCOPES)[number];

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
  };
}
