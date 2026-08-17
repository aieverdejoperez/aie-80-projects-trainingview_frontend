// Emisor fire-and-forget de eventos de feedback sobre turnos de SIKU
// (SIKU_LEARNING_SPEC.md §2.1/§2.2 — F1). POST /api/siku/feedback del siku-service
// (misma base URL cross-origin + Bearer que use-siku-stream.ts).
//
// Contrato de uso: NUNCA se espera (`await`) ni bloquea UX — quien llama dispara y
// sigue; cualquier fallo (red, 4xx/5xx, sin token) se loggea en consola y se ignora.
// No pasa por apiClient (ky): es cross-origin al siku-service, igual que el stream.

import { getAccessToken } from '@/lib/auth/session';
import { env } from '@/lib/env';
import { type FeedbackEvent, FeedbackEventSchema } from '@tv/siku-contracts';

// Mismo fallback que use-siku-stream.ts / stream.handlers.ts (puerto dev del servicio).
const SIKU_SERVICE_URL = env.NEXT_PUBLIC_SIKU_SERVICE_URL || 'http://localhost:3300';

export type SikuFeedbackDraft = Omit<FeedbackEvent, 'client_ts'>;

/**
 * Envía un evento de feedback al siku-service sin bloquear jamás al caller.
 * Valida contra FeedbackEventSchema ANTES de emitir: un evento malformado se descarta
 * con warning en dev en lugar de generar 400s silenciosos en el servicio.
 */
export function sendSikuFeedback(draft: SikuFeedbackDraft): void {
  const event = FeedbackEventSchema.safeParse({
    ...draft,
    client_ts: new Date().toISOString(),
  });
  if (!event.success) {
    console.warn('[siku] feedback descartado — evento inválido:', event.error.issues);
    return;
  }

  const token = getAccessToken();

  void fetch(`${SIKU_SERVICE_URL}/api/siku/feedback`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(event.data),
    // El evento debe sobrevivir a una navegación inmediata (p. ej. rechazo + salir de
    // la página) — mismo efecto que navigator.sendBeacon pero con header Authorization.
    keepalive: true,
  }).catch((err) => {
    console.warn('[siku] feedback no enviado (ignorado):', err);
  });
}
