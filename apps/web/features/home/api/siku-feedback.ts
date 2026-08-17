// Emisor de feedback del widget SIKU del dashboard (S2 — SIKU_LEARNING_SPEC.md F5).
// POST /api/siku/feedback del siku-service, fire-and-forget.
//
// Es el espejo de features/siku/api/feedback.ts: features/home NO puede importar de
// features/siku (regla B1 de boundaries — la misma razón por la que el contrato de
// /daily vive aquí y no allí), así que el emisor se duplica deliberadamente en este
// bounded context. El shape del evento sigue siendo el compartido @tv/siku/schemas.

import { getAccessToken } from '@/lib/auth/session';
import { env } from '@/lib/env';
import { type FeedbackEvent, FeedbackEventSchema } from '@tv/siku-contracts';

// Mismo fallback que siku-daily.contract.ts (puerto dev 3300 del servicio).
const SIKU_SERVICE_URL = env.NEXT_PUBLIC_SIKU_SERVICE_URL || 'http://localhost:3300';

export type SikuDailyFeedbackDraft = Omit<FeedbackEvent, 'client_ts' | 'surface'>;

/**
 * Emite un evento de feedback sobre el turno diario S2 sin bloquear jamás al caller.
 * La señal 'accepted' (CTA aplicada) o 'rating' +1 alimenta el candidato comunitario
 * del pattern cache (F5); un evento inválido se descarta con warning en dev.
 */
export function sendSikuDailyFeedback(draft: SikuDailyFeedbackDraft): void {
  const event = FeedbackEventSchema.safeParse({
    ...draft,
    surface: 'daily_recommender',
    client_ts: new Date().toISOString(),
  });
  if (!event.success) {
    console.warn('[siku] feedback del widget descartado — evento inválido:', event.error.issues);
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
    // El evento sobrevive a una navegación inmediata (p.ej. aplicar CTA y saltar a
    // planning) — mismo efecto que sendBeacon pero con header Authorization.
    keepalive: true,
  }).catch((err) => {
    console.warn('[siku] feedback del widget no enviado (ignorado):', err);
  });
}
