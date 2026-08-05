// Superficie pública de observabilidad (lado cliente).
//   import { reportClientError } from '@/shared/observability'
//
// El handler de servidor (`client-error-handler.ts`) se importa por su path
// directo desde el route handler, para no arrastrar Zod al bundle de cliente.

export {
  CLIENT_ERROR_ENDPOINT,
  reportClientError,
  resetClientErrorThrottle,
} from './report-client-error';
export type { ReportClientErrorInput } from './report-client-error';
export type {
  ClientErrorReport,
  ErrorApp,
  ErrorScope,
} from './client-error-payload';
export {
  redact,
  sanitizeMessage,
  sanitizeRoute,
  sanitizeStack,
} from './redact';
