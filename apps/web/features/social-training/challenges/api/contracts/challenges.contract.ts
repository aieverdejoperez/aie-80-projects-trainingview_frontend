// API contract — SOCIAL TRAINING · RETOS (R024).
//
// ⚠️ FRONTEND-FIRST (social-training) · GAP BACKEND ⚠️
// El AppApi NO expone hoy ningún endpoint del dominio social-training. Este
// contrato es la SPEC EJECUTABLE que el FE espera y que el backend implementará
// después. El mock/fixture (challenges.handlers.ts + fixtures/challenges.json) ES
// la spec; los response schemas hacen strict-match a él. Rutas previstas (prefijo
// /api/v1 lo añade apiClient):
//   GET  social-training/challenges            → listado de retos
//   POST social-training/challenges/{id}/join  → unirse a un reto
//
// Shape preliminar — VALIDAR CON DISEÑO (Laurent). Modelo social endurance lean:
// un reto es una meta medible (distancia/duración/desnivel/sesiones) en una ventana
// temporal; `progress` es el avance del usuario cuando está unido.
//
// ENDURECIDO strict-by-default: response schemas `.strict()`, casing único camelCase
// end-to-end. `progress` es `.optional()` porque sólo existe si el usuario participa.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';
import { respaldoDeDesarrollo } from '../../../api/respaldo-de-desarrollo';

import fixture from '../mocks/fixtures/challenges.json';

// ─── Enums del dominio ──────────────────────────────────────────────
// EL BACKEND MANDA `null` Y `.optional()` LO RECHAZA.
//
// `Program.cs:72-75` configura camelCase pero no `DefaultIgnoreCondition = WhenWritingNull`,
// asi que System.Text.Json escribe los nulls en la respuesta. En Zod `.optional()` acepta
// que la clave FALTE, no que valga `null`: son cosas distintas y aqui se notaba.
//
// Por eso los campos que el backend puede dejar vacios van con `.nullish()`, que es
// `.nullable().optional()`. Cuando el backend deje de mandar nulls esto sigue valiendo; al
// reves no. La cura de verdad es esa linea del backend; esto es el cinturon.
export const ChallengeMetricSchema = z.enum(['distance', 'duration', 'elevation', 'sessions']);
export type ChallengeMetric = z.infer<typeof ChallengeMetricSchema>;

// ─── GET social-training/challenges ─────────────────────────────────
export const TrainingChallengeSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    metric: ChallengeMetricSchema,
    goal: z.number().positive(),
    unit: z.string().min(1),
    participantCount: z.number().int().min(0),
    joined: z.boolean(),
    startAtUtc: z.string().datetime({ offset: true }),
    endAtUtc: z.string().datetime({ offset: true }),
    /** Avance acumulado del usuario (misma unidad que `goal`). Sólo si participa. */
    progress: z.number().min(0).nullish(),
  })
  .strict();
export type TrainingChallenge = z.infer<typeof TrainingChallengeSchema>;

export const TrainingChallengesResponseSchema = z
  .object({
    items: z.array(TrainingChallengeSchema),
    totalCount: z.number().int().min(0),
    hasMore: z.boolean(),
  })
  .strict();
export type TrainingChallengesResponse = z.infer<typeof TrainingChallengesResponseSchema>;

export async function getTrainingChallenges(
  params: { limit?: number; offset?: number } = {},
): Promise<TrainingChallengesResponse> {
  try {
    const searchParams = new URLSearchParams();
    if (params.limit !== undefined) searchParams.set('limit', String(params.limit));
    if (params.offset !== undefined) searchParams.set('offset', String(params.offset));

    const response = await apiClient.get('social-training/challenges', { searchParams }).json();
    return TrainingChallengesResponseSchema.parse(response);
  } catch (error) {
    // Fallback al fixture. El fixture crudo NO es la respuesta: el handler MSW la
    // construye envolviendo el array. Devolverlo tal cual dejaba `items` en undefined
    // y la pantalla vacia sin un solo error en consola.
    const items = fixture.items as TrainingChallengesResponse['items'];
    return respaldoDeDesarrollo(
      error,
      { items, totalCount: items.length, hasMore: false },
      'challenges',
    );
  }
}

// ─── POST social-training/challenges/{id}/join ──────────────────────
// El backend devuelve el reto con `joined=true` y el `progress` inicializado.
export const ChallengeJoinResponseSchema = z
  .object({
    challenge: TrainingChallengeSchema,
  })
  .strict();
export type ChallengeJoinResponse = z.infer<typeof ChallengeJoinResponseSchema>;

export async function joinTrainingChallenge(challengeId: string): Promise<ChallengeJoinResponse> {
  try {
    const response = await apiClient.post(`social-training/challenges/${challengeId}/join`).json();
    return ChallengeJoinResponseSchema.parse(response);
  } catch (error) {
    // Fallback al fixture: se devuelve el reto pedido ya unido, que es lo que
    // responde el backend. Si el id no esta en el fixture, se usa el primero.
    const base = fixture.items.find((c) => c.id === challengeId) ?? fixture.items[0];
    return { challenge: { ...base, joined: true } } as ChallengeJoinResponse;
  }
}
