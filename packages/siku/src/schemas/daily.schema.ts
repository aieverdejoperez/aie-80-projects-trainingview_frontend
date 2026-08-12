// Schemas de S2 — Daily Recommender (SIKU_SPEC.md §4.2 / §10.4).
//
// Dos capas, mismo dominio:
// - `DailyRecommendationLlmSchema`: validación ESTRICTA del input del tool
//   `daily.recommend` que emite el modelo (el JSON Schema del tool solo GUÍA; esto es
//   el gate real — mismo patrón que tool-input.schema.ts). `ctaApply` acepta omitido o
//   null (día de descanso) y el caller normaliza a null.
// - `SikuDailyResponseSchema`: contrato de WIRE de GET /api/siku/daily que parsea el
//   cliente (apps/web) y sirve el mock MSW. Aditivo sobre §10.4: `turn_id` (ancla de
//   feedback F1 — mismo rol que `turnId` en el SSE `metadata` de /stream).

import { z } from 'zod';

/** Recomendación diaria "pura" (lo que decide el modelo, sin metadatos de servicio). */
export const DailyRecommendationSchema = z
  .object({
    /** 1–2 frases de recomendación para hoy. */
    message: z.string().min(1).max(400),
    /** Señal que la sustenta ("TSB -18, fatiga moderada" · "sin datos de carga"). */
    basis: z.string().min(1).max(300),
    /** CTA accionable ("Añadir sesión Z2 de 45min") — null si hoy toca descanso. */
    ctaApply: z.string().min(1).max(160).nullable(),
    /** Justificación corta que se muestra al pulsar "¿Por qué?". */
    ctaWhy: z.string().min(1).max(240),
  })
  .strict();
export type DailyRecommendation = z.infer<typeof DailyRecommendationSchema>;

/**
 * Input del tool `daily.recommend` tal como puede emitirlo el modelo: idéntico a
 * DailyRecommendationSchema pero tolerando `ctaApply` OMITIDO además de null — los
 * modelos tienden a omitir campos nullable. El caller normaliza con `?? null`.
 */
export const DailyRecommendationLlmSchema = DailyRecommendationSchema.extend({
  ctaApply: z.string().min(1).max(160).nullish(),
}).strict();

/** Respuesta de GET /api/siku/daily (SIKU_SPEC.md §4.2 + `turn_id` aditivo). */
export const SikuDailyResponseSchema = DailyRecommendationSchema.extend({
  /** ISO timestamp del momento de generación REAL (se conserva al servir de caché). */
  generated_at: z.string(),
  /** 'T1' = generada fresca en esta request; 'cached' = servida de la caché diaria. */
  model_tier: z.enum(['T1', 'cached']),
  /** UUID del turno en siku_turns — ancla para feedback F1 (aditivo, §10.4). */
  turn_id: z.string(),
}).strict();
export type SikuDailyResponse = z.infer<typeof SikuDailyResponseSchema>;
