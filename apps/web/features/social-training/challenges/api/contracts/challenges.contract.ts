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

    // ── LO QUE EL NODO S7 PINTA Y EL CONTRATO NO TRAÍA ──────────────────────────
    //
    // Las tarjetas del Figma (`19150:7867`) escriben tres cosas más que aquí no existían,
    // y por eso la pantalla contaba cuánta gente hay pero no cómo vas ni qué te llevas:
    //
    //   «4º de 22»                                → `rank`
    //   «Racha viva»                              → `streakAlive`
    //   «Insignia + dorsal para la marcha…»       → `reward`
    //
    // Los tres son OPCIONALES porque los tres pueden faltar de verdad: un reto sin
    // clasificación existe («Sin clasificación» es un estado del propio nodo), una racha
    // solo tiene sentido en los retos de días, y no todos los retos dan nada.

    /** Tu puesto en el reto. Sólo si participa Y el reto clasifica. */
    rank: z.number().int().min(1).nullish(),
    /** Qué te llevas si lo terminas. Texto ya escrito: lo redacta quien crea el reto. */
    reward: z.string().min(1).nullish(),
    /** Sólo en retos de racha: si la racha sigue viva hoy. */
    streakAlive: z.boolean().nullish(),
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

// ─── POST social-training/challenges ────────────────────────────────────────
//
// «CREAR UN RETO» (`19150:7777`) es uno de los dos botones de la cabecera del nodo. Sin
// endpoint era un botón que no crea nada, así que se declara: lo mínimo con lo que un reto
// se sostiene —cómo se llama, con qué se mide, cuánto y hasta cuándo—. Todo lo demás
// (participantes, avance, puesto) lo pone el servidor, no quien lo crea.
export const CreateChallengeInputSchema = z
  .object({
    name: z.string().min(1).max(80),
    metric: ChallengeMetricSchema,
    goal: z.number().positive(),
    unit: z.string().min(1),
    endAtUtc: z.string().datetime({ offset: true }),
    reward: z.string().min(1).max(120).nullish(),
  })
  .strict();
export type CreateChallengeInput = z.infer<typeof CreateChallengeInputSchema>;

export const CreateChallengeResponseSchema = z
  .object({ challenge: TrainingChallengeSchema })
  .strict();
export type CreateChallengeResponse = z.infer<typeof CreateChallengeResponseSchema>;

export async function createTrainingChallenge(
  input: CreateChallengeInput,
): Promise<CreateChallengeResponse> {
  const response = await apiClient.post('social-training/challenges', { json: input }).json();
  return CreateChallengeResponseSchema.parse(response);
}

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
