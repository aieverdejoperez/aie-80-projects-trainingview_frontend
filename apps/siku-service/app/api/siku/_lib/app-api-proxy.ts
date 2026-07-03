// [§9, SIKU_LEARNING_SPEC.md] Construcción del contexto de ejecución de los tools de
// lectura de datos reales (el `app-api-proxy.ts` que el spec preveía). El fetch real
// vive en @tv/siku (tools/athlete-data.ts) para que el motor sea testeable sin Next;
// este módulo solo resuelve la CONFIG del servicio: base URL por env + Bearer del
// request entrante (SikuAuthContext.bearerToken, guardado exactamente para esto).
//
// Mismo patrón lazy/no-op que open-model.ts y anthropic-client.ts: sin
// SIKU_APPAPI_BASE_URL devuelve null → runSikuLoop no registra los tools de datos y
// el comportamiento actual queda intacto. Regla dura §9: SIKU proxya el AppAPI de
// Pedro con el token del usuario — JAMÁS lee su BD.

import type { AppApiToolContext } from '@tv/siku/tools';
import type { SikuAuthContext } from './auth';

/**
 * Contexto AppApi para los tools de datos del turno actual, o null si la env no está.
 * `SIKU_APPAPI_BASE_URL` debe incluir el prefijo /api/v1 (misma convención que
 * NEXT_PUBLIC_API_BASE_URL en apps/web), p. ej. https://<app-api>/api/v1.
 */
export function getAppApiToolContext(auth: SikuAuthContext): AppApiToolContext | null {
  const baseUrl = process.env.SIKU_APPAPI_BASE_URL;
  if (!baseUrl) return null;
  // El Bearer se reenvía VERBATIM: el trust boundary de autorización es el AppApi.
  return { baseUrl, bearerToken: auth.bearerToken };
}
