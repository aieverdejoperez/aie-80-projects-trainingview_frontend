// Cliente de la memoria por atleta de SIKU (SIKU_LEARNING_SPEC.md §4.3 — F4):
// GET /api/siku/memory ("lo que SIKU sabe de mí", legible) y DELETE /api/siku/memory
// (borrado total inmediato, RGPD). Misma base URL cross-origin + Bearer que
// use-siku-stream.ts / feedback.ts — no pasa por apiClient (ky).
//
// A diferencia de feedback.ts (fire-and-forget), aquí SÍ se espera la respuesta: la
// futura pantalla de Ajustes (transparencia + consentimiento, pendiente de frame
// Figma + copy DPIA) necesita mostrar los facts y confirmar el borrado. Ambas
// funcionan HOY contra el mock MSW (mocks/memory.handlers.ts) sin backend.

import { getAccessToken } from '@/lib/auth/session';
import { env } from '@/lib/env';
import {
  type SikuMemoryDeleteResponse,
  SikuMemoryDeleteResponseSchema,
  type SikuMemoryResponse,
  SikuMemoryResponseSchema,
} from '@tv/siku-contracts';

// Mismo fallback que use-siku-stream.ts / feedback.ts (puerto dev del servicio).
const SIKU_SERVICE_URL = env.NEXT_PUBLIC_SIKU_SERVICE_URL || 'http://localhost:3300';

function authHeaders(): Record<string, string> {
  const token = getAccessToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

/** Lo que SIKU sabe del usuario autenticado (§4.3 transparencia). */
export async function fetchSikuMemory(): Promise<SikuMemoryResponse> {
  const response = await fetch(`${SIKU_SERVICE_URL}/api/siku/memory`, {
    method: 'GET',
    headers: authHeaders(),
  });
  if (!response.ok) {
    throw new Error(`No se pudo leer la memoria de SIKU (HTTP ${response.status})`);
  }
  return SikuMemoryResponseSchema.parse(await response.json());
}

/** Borrado TOTAL inmediato de la memoria del usuario autenticado (§4.3 RGPD). */
export async function deleteSikuMemory(): Promise<SikuMemoryDeleteResponse> {
  const response = await fetch(`${SIKU_SERVICE_URL}/api/siku/memory`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  if (!response.ok) {
    throw new Error(`No se pudo borrar la memoria de SIKU (HTTP ${response.status})`);
  }
  return SikuMemoryDeleteResponseSchema.parse(await response.json());
}
