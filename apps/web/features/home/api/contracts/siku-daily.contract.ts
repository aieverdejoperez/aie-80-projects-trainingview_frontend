// API contract — GET /api/siku/daily (S2 Daily Recommender, SIKU_SPEC.md §4.2).
//
// Vive en features/home (no en features/siku) porque el CONSUMIDOR es el dashboard
// (regla B1: features/home no puede importar de features/siku). El schema Zod es el
// compartido @tv/siku/schemas (SikuDailyResponseSchema) — una sola verdad para
// servicio, cliente y mock MSW (el handler sí vive en features/siku/api/mocks/
// daily.handlers.ts como dicta SIKU_SPEC.md §15; los handlers se registran globalmente
// en el worker, sin import cross-feature).
//
// A diferencia del resto de contratos de home, NO pasa por apiClient (ky): el
// siku-service es OTRO ORIGEN (NEXT_PUBLIC_SIKU_SERVICE_URL) y el Bearer se adjunta a
// mano — mismo patrón que features/siku/api/memory.ts.

import { getAccessToken } from '@/lib/auth/session';
import { env } from '@/lib/env';
import { type SikuDailyResponse, SikuDailyResponseSchema } from '@tv/siku-contracts';

// Mismo fallback que los clientes de features/siku (puerto dev 3300 del servicio).
const SIKU_SERVICE_URL = env.NEXT_PUBLIC_SIKU_SERVICE_URL || 'http://localhost:3300';

export type { SikuDailyResponse };

/** Recomendación diaria del atleta autenticado (cacheada por día en el servicio). */
export async function fetchSikuDaily(): Promise<SikuDailyResponse> {
  const token = getAccessToken();
  const response = await fetch(`${SIKU_SERVICE_URL}/api/siku/daily`, {
    method: 'GET',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!response.ok) {
    throw new Error(`No se pudo obtener la recomendación diaria de SIKU (HTTP ${response.status})`);
  }
  return SikuDailyResponseSchema.parse(await response.json());
}
